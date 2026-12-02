#!/usr/bin/env python3
"""
Sha & Harris — premium digital wedding invitation renderer.

One design system, two outputs:
  * 01_Wedding_Invitation_Video.mp4  (1080x1920, 30 fps, ~27.5 s, with audio)
  * 02_Wedding_Invitation_Card.png   (2160x3840 key visual)

All layout is expressed in "design units" on a 1080 x 1920 canvas; R is the
render scale (1 = video, 2 = card).  Floral artwork comes from the client's
master card (4x upscaled and separated into layers by extract.py).

Usage:
  python3 project/src/render.py video   [--audio path.wav] [--frames a:b] [--preview dir]
  python3 project/src/render.py card
  python3 project/src/render.py all     [--audio path.wav]
"""
import json, math, os, sys, subprocess, argparse, calendar
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(ROOT)
CFG = json.load(open(os.path.join(ROOT, 'config.json'), encoding='utf-8'))
FONT_DIR = os.path.join(ROOT, 'assets', 'fonts')
LAYER_DIR = os.path.join(ROOT, 'assets', 'layers')

W_U, H_U = 1080, 1920
FPS = 30
DURATION = 27.5

# ---------------------------------------------------------------- palette
PAPER = (251, 243, 233)
INK = (102, 54, 33)          # couple names
CAPS = (98, 52, 31)          # serif caps
SOFT = (122, 78, 54)         # italic / secondary text
LINE = (163, 116, 80)        # ornament lines
STAR = (158, 108, 70)        # 4-point stars
BLUSH = (224, 176, 158)      # ampersand / accents
ROSE = (201, 146, 126)       # calendar circle
GOLD_LIGHT = (236, 206, 166)

F = {
    'script': 'GreatVibesRegular.ttf',
    'serif': 'CormorantGaramondMedium.ttf',
    'serif_sb': 'CormorantGaramondSemiBold.ttf',
    'serif_reg': 'CormorantGaramondRegular.ttf',
    'italic': 'CormorantGaramondMediumItalic.ttf',
    'arabic': 'AmiriRegular.ttf',
}


# ================================================================ easing
def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x

def prog(t, t0, dur):
    return clamp((t - t0) / dur) if dur > 0 else float(t >= t0)

def ease_out_cubic(p): return 1 - (1 - p) ** 3
def ease_out_quint(p): return 1 - (1 - p) ** 5
def ease_in_out_cubic(p): return 4 * p ** 3 if p < .5 else 1 - (-2 * p + 2) ** 3 / 2
def ease_in_out_sine(p): return -(math.cos(math.pi * p) - 1) / 2
def ease_in_cubic(p): return p ** 3

def bell(t, t0, t1):
    """0 -> 1 -> 0 smooth bump over [t0,t1]."""
    p = prog(t, t0, t1 - t0)
    return math.sin(math.pi * p) ** 2


# ================================================================ sprites
class Sprite:
    """RGBA image with a visual-centre anchor and an optional blurred twin."""
    def __init__(self, img, blur_r=None):
        self.img = img
        self.w, self.h = img.size
        self._blur = None
        self._blur_r = blur_r

    def blurred(self, R):
        if self._blur is None:
            r = (self._blur_r or 7) * R
            self._blur = self.img.filter(ImageFilter.GaussianBlur(r))
        return self._blur


def pad_img(img, p):
    out = Image.new('RGBA', (img.width + 2 * p, img.height + 2 * p), (0, 0, 0, 0))
    out.paste(img, (p, p))
    return out


def crop_alpha(img, pad):
    bb = img.getchannel('A').getbbox()
    if not bb:
        return Image.new('RGBA', (2, 2), (0, 0, 0, 0))
    x0, y0, x1, y1 = bb
    return img.crop((max(0, x0 - pad), max(0, y0 - pad), min(img.width, x1 + pad), min(img.height, y1 + pad)))


_font_cache = {}
def font(key, size_px):
    k = (key, int(round(size_px)))
    if k not in _font_cache:
        _font_cache[k] = ImageFont.truetype(os.path.join(FONT_DIR, F[key]), k[1])
    return _font_cache[k]


def text_img(R, text, fkey, size_u, color, tracking=0.0, rtl=False, keep_v=False):
    """Render text (optionally letter-spaced) to a tight RGBA image."""
    fnt = font(fkey, size_u * R)
    size = fnt.size
    W = int(size * (len(text) + 4) * (1 + tracking) + 200)
    H = int(size * 3)
    img = Image.new('RGBA', (W, H), color + (0,))
    d = ImageDraw.Draw(img)
    x0, y0 = size, size
    feats = ['lnum'] if fkey.startswith(('serif', 'italic')) else None
    if tracking == 0:
        kw = dict(direction='rtl', language='ar') if rtl else {}
        d.text((x0, y0), text, font=fnt, fill=color + (255,), features=feats, **kw)
    else:
        x = x0
        for ch in text:
            d.text((x, y0), ch, font=fnt, fill=color + (255,), features=feats)
            x += fnt.getlength(ch) + tracking * size
    if keep_v:   # keep a common vertical box so glyphs share one baseline
        bb = img.getchannel('A').getbbox() or (0, 0, 2, 2)
        p = int(10 * R) + 2
        asc, desc = fnt.getmetrics()
        return img.crop((max(0, bb[0] - p), y0 - p, min(img.width, bb[2] + p), y0 + asc + desc + p))
    return crop_alpha(img, int(10 * R) + 2)


def text_sprite(R, *a, blur=6, **k):
    return Sprite(text_img(R, *a, **k), blur)


def star_points(cx, cy, r, inner=0.13, n_seg=10):
    """Concave 4-point star (like the master card's ornaments)."""
    tips = [(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)]
    pts = []
    for i in range(4):
        p0 = tips[i]; p2 = tips[(i + 1) % 4]
        ang = math.radians(-45 + 90 * i)
        c = (cx + math.cos(ang) * r * inner, cy + math.sin(ang) * r * inner)
        for s in range(n_seg):
            u = s / n_seg
            x = (1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * c[0] + u * u * p2[0]
            y = (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * c[1] + u * u * p2[1]
            pts.append((x, y))
    return pts


def ornament_line(R, length_u, star_r_u=11, gap_u=0, thick_u=1.5, dots=True, fade=0.28,
                  color=LINE, star_color=STAR, star=True):
    """Horizontal hairline with centre star, end dots and soft fading ends."""
    SS = 4
    L = int(length_u * R * SS); Hh = int((star_r_u * 2 + 10) * R * SS)
    img = Image.new('RGBA', (L, Hh), color + (0,))
    d = ImageDraw.Draw(img)
    cy = Hh / 2; cx = L / 2
    t = thick_u * R * SS
    g = (star_r_u * 1.7 + gap_u) * R * SS if star else 0
    d.rectangle([0, cy - t / 2, cx - g, cy + t / 2], fill=color + (255,))
    d.rectangle([cx + g, cy - t / 2, L, cy + t / 2], fill=color + (255,))
    if star:
        d.polygon(star_points(cx, cy, star_r_u * R * SS), fill=star_color + (255,))
        if dots:
            dr = 1.9 * R * SS
            for sx in (-1, 1):
                x = cx + sx * (star_r_u * 1.25) * R * SS
                d.ellipse([x - dr, cy - dr, x + dr, cy + dr], fill=star_color + (255,))
    img = img.resize((L // SS, Hh // SS), Image.LANCZOS)
    if fade > 0:
        a = np.asarray(img.getchannel('A')).astype(np.float32)
        xs = np.linspace(0, 1, a.shape[1])
        ramp = np.clip(np.minimum(xs, 1 - xs) / fade, 0, 1) ** 1.3
        img.putalpha(Image.fromarray((a * ramp[None, :]).astype(np.uint8)))
    return Sprite(img, 3)


def side_rule(R, length_u, star_r_u=8, toward='right', thick_u=1.5):
    """Short rule ending in a small star (used beside the ampersand and rings)."""
    SS = 4
    L = int(length_u * R * SS); Hh = int((star_r_u * 2 + 8) * R * SS)
    img = Image.new('RGBA', (L, Hh), LINE + (0,))
    d = ImageDraw.Draw(img)
    cy = Hh / 2; t = thick_u * R * SS; sr = star_r_u * R * SS
    if toward == 'right':   # star at the right end
        d.rectangle([0, cy - t / 2, L - sr * 1.6, cy + t / 2], fill=LINE + (255,))
        d.polygon(star_points(L - sr, cy, sr * 0.95), fill=STAR + (255,))
    else:
        d.rectangle([sr * 1.6, cy - t / 2, L, cy + t / 2], fill=LINE + (255,))
        d.polygon(star_points(sr, cy, sr * 0.95), fill=STAR + (255,))
    img = img.resize((L // SS, Hh // SS), Image.LANCZOS)
    a = np.asarray(img.getchannel('A')).astype(np.float32)
    xs = np.linspace(0, 1, a.shape[1])
    ramp = np.clip((xs if toward == 'right' else 1 - xs) / 0.35, 0, 1) ** 1.3
    img.putalpha(Image.fromarray((a * ramp[None, :]).astype(np.uint8)))
    return Sprite(img, 3)


def vertical_rule(R, length_u, stars_at, thick_u=1.8):
    """Vertical frame line with stars at given fractional positions."""
    SS = 4
    Wd = int(30 * R * SS); L = int(length_u * R * SS)
    img = Image.new('RGBA', (Wd, L), LINE + (0,))
    d = ImageDraw.Draw(img)
    cx = Wd / 2; t = thick_u * R * SS
    d.rectangle([cx - t / 2, 0, cx + t / 2, L], fill=LINE + (255,))
    for f in stars_at:
        y = f * L; r = 14 * R * SS
        d.rectangle([cx - t * 2, y - r * 1.6, cx + t * 2, y + r * 1.6], fill=(0, 0, 0, 0))
        d.polygon(star_points(cx, y, r), fill=STAR + (255,))
        dr = 2.4 * R * SS
        for s in (-1, 1):
            yy = y + s * r * 1.3
            d.ellipse([cx - dr, yy - dr, cx + dr, yy + dr], fill=STAR + (255,))
    img = img.resize((Wd // SS, L // SS), Image.LANCZOS)
    a = np.asarray(img.getchannel('A')).astype(np.float32)
    ys = np.linspace(0, 1, a.shape[0])
    ramp = np.clip(np.minimum(ys, 1 - ys) / 0.12, 0, 1)
    img.putalpha(Image.fromarray((a * ramp[:, None]).astype(np.uint8)))
    return Sprite(img, 3)


# ================================================================ compositing
def _apply_opacity(img, op):
    if op >= 0.999:
        return img
    img = img.copy()
    a = img.getchannel('A').point(lambda v: int(v * op + 0.5))
    img.putalpha(a)
    return img


def composite(canvas, img, x, y):
    """alpha_composite with clipping and float position (sub-pixel via affine)."""
    ix, iy = math.floor(x), math.floor(y)
    fx, fy = x - ix, y - iy
    if fx > 0.02 or fy > 0.02:
        img = img.transform((img.width + 1, img.height + 1), Image.AFFINE,
                            (1, 0, -fx, 0, 1, -fy), resample=Image.BICUBIC)
    W, H = canvas.size
    sx0 = max(0, -ix); sy0 = max(0, -iy)
    sx1 = min(img.width, W - ix); sy1 = min(img.height, H - iy)
    if sx1 <= sx0 or sy1 <= sy0:
        return
    if (sx0, sy0, sx1, sy1) != (0, 0, img.width, img.height):
        img = img.crop((sx0, sy0, sx1, sy1))
    canvas.alpha_composite(img, (ix + sx0, iy + sy0))


def place(canvas, R, spr, cx_u, cy_u, op=1.0, focus=1.0, scale=1.0):
    """Draw a sprite centred at (cx,cy) design units."""
    if op <= 0.003:
        return
    img = spr.img
    if focus < 0.999:
        img = Image.blend(spr.blurred(R), img, clamp(focus))
    if abs(scale - 1) > 1e-4:
        img = img.resize((max(1, round(img.width * scale)), max(1, round(img.height * scale))), Image.BICUBIC)
    img = _apply_opacity(img, op)
    composite(canvas, img, cx_u * R - img.width / 2, cy_u * R - img.height / 2)


def reveal(t, t0, dur=1.0, rise=26):
    """Standard text reveal: (opacity, dy, focus)."""
    p = prog(t, t0, dur)
    e = ease_out_cubic(p)
    return clamp(p * 1.4) ** 1.2, rise * (1 - e), ease_out_quint(p)


def place_rev(canvas, R, spr, cx, cy, t, t0, dur=1.0, rise=26, op_mul=1.0):
    if t < t0:
        return
    op, dy, foc = reveal(t, t0, dur, rise)
    place(canvas, R, spr, cx, cy + dy, op * op_mul, foc)


def place_draw_h(canvas, R, spr, cx, cy, t, t0, dur=1.1, op_mul=1.0):
    """Line that draws itself outward from the centre."""
    if t < t0 or op_mul <= 0:
        return
    p = ease_in_out_cubic(prog(t, t0, dur))
    w = int(spr.w * p)
    if w < 2:
        return
    x0 = (spr.w - w) // 2
    img = spr.img.crop((x0, 0, x0 + w, spr.h))
    img = _apply_opacity(img, clamp(p * 3) * op_mul)
    composite(canvas, img, cx * R - spr.w / 2 + x0, cy * R - spr.h / 2)


def place_draw_v(canvas, R, spr, cx, cy, t, t0, dur=1.6, op_mul=1.0):
    if t < t0 or op_mul <= 0:
        return
    p = ease_in_out_cubic(prog(t, t0, dur))
    h = int(spr.h * p)
    if h < 2:
        return
    y0 = (spr.h - h) // 2
    img = spr.img.crop((0, y0, spr.w, y0 + h))
    img = _apply_opacity(img, clamp(p * 3) * op_mul)
    composite(canvas, img, cx * R - spr.w / 2, cy * R - spr.h / 2 + y0)


# ================================================================ scene assets
class Assets:
    def __init__(self, R):
        self.R = R
        meta = json.load(open(os.path.join(LAYER_DIR, 'layers.json')))
        k = R / 2.0   # layers stored at R=2
        self.layers = {}
        for name, v in meta['layers'].items():
            im = Image.open(os.path.join(LAYER_DIR, name + '.png')).convert('RGBA')
            if k != 1:
                im = im.resize((round(v['w'] * k), round(v['h'] * k)), Image.LANCZOS)
            self.layers[name] = dict(img=im, x=v['x'] / 2, y=v['y'] / 2,   # design units
                                     w=im.width / R, h=im.height / R)
        self.paper = make_paper(R)
        self.build_text()

    def compose_names(self, k):
        """'Sha & Harris' on one line, built from the client's lettering."""
        R = self.R
        b = self.layers['name_bride']['img']; g = self.layers['name_groom']['img']
        b = b.resize((round(b.width * k), round(b.height * k)), Image.LANCZOS)
        g = g.resize((round(g.width * k), round(g.height * k)), Image.LANCZOS)
        amp = text_img(R, '&', 'serif_reg', 118 * k * 1.25, BLUSH)
        gap = int(14 * R)
        Wd = b.width + amp.width + g.width + 2 * gap
        H = max(b.height, g.height) + int(40 * R)
        im = Image.new('RGBA', (Wd, H), (0, 0, 0, 0))
        # align baselines approximately: names share the master's baseline offset
        im.alpha_composite(b, (0, (H - b.height) // 2 - int(8 * R)))
        im.alpha_composite(amp, (b.width + gap, (H - amp.height) // 2 - int(2 * R)))
        im.alpha_composite(g, (b.width + amp.width + 2 * gap, (H - g.height) // 2 + int(4 * R)))
        return pad_img(crop_alpha(im, 2), int(10 * R))

    def build_text(self):
        R, C = self.R, CFG
        S = {}
        bis = self.layers['bismillah']['img']
        S['bismillah'] = Sprite(pad_img(bis, int(12 * R)), 5)
        S['rings'] = Sprite(pad_img(self.layers['rings']['img'], int(8 * R)), 4)
        S['header'] = text_sprite(R, C['header'], 'serif_sb', 29.5, CAPS, tracking=0.20)
        S['hline'] = ornament_line(R, 560, star_r_u=12)
        S['sub1'] = text_sprite(R, C['opening_sub'][0], 'italic', 39, SOFT)
        S['sub2'] = text_sprite(R, C['opening_sub'][1], 'italic', 39, SOFT)
        # names
        # couple names: the client's own lettering, lifted from the master card
        global NAMES
        NAMES = {}
        for key in ('bride', 'groom', 'bride_ar', 'groom_ar'):
            Ly = self.layers['name_' + key]
            pad = int(10 * R)
            S[key] = Sprite(pad_img(Ly['img'], pad), 8 if key in ('bride', 'groom') else 5)
            NAMES[key] = (Ly['x'] + Ly['w'] / 2, Ly['y'] + Ly['h'] / 2)
        NAMES['amp'] = (558, 968)   # master card sets the ampersand slightly right of centre
        S['amp'] = text_sprite(R, '&', 'serif_reg', 118, BLUSH)
        S['amp_l'] = side_rule(R, 236, toward='right')
        S['amp_r'] = side_rule(R, 236, toward='left')
        # date scene
        S['date_lead'] = text_sprite(R, C['date_lead'], 'italic', 40, SOFT)
        S['month'] = text_sprite(R, C['month_name'], 'script', 185, INK, blur=8)
        S['year'] = text_sprite(R, str(C['calendar']['year']), 'serif_sb', 34, CAPS, tracking=0.55)
        S['short_line'] = ornament_line(R, 420, star_r_u=9)
        S['cal_head'] = [text_sprite(R, d, 'serif_sb', 29, LINE) for d in C['weekday_initials']]
        S['cal_num'] = {n: text_sprite(R, str(n), 'serif', 38, CAPS, blur=3) for n in range(1, 32)}
        S['cal_num_hi'] = text_sprite(R, str(C['calendar']['day']), 'serif_sb', 39, (255, 250, 244))
        S['date_line_chars'] = [text_sprite(R, ch, 'serif_sb', 38, CAPS, blur=3, keep_v=True) if ch != ' ' else None
                                for ch in C['date_line']]
        f = font('serif_sb', 38 * R)
        S['date_line_adv'] = [f.getlength(ch) / R for ch in C['date_line']]
        # venue scene
        S['venue_label'] = text_sprite(R, C['venue_label'], 'serif_sb', 28, LINE, tracking=0.38)
        S['venue'] = [text_sprite(R, v, 'script', 104, INK, blur=7) for v in C.get('venue_display') or [C['venue']]]
        S['address'] = [text_sprite(R, a, 'serif', 36, SOFT) for a in C.get('address', [])]
        S['date_label'] = text_sprite(R, C['date_label'], 'serif_sb', 28, LINE, tracking=0.38)
        S['date_full'] = text_sprite(R, C['date_full'], 'serif', 50, CAPS)
        S['time_label'] = text_sprite(R, C['time_label'], 'serif_sb', 28, LINE, tracking=0.38)
        S['time'] = text_sprite(R, C['time'], 'serif', 50, CAPS)
        S['rsvp_label'] = text_sprite(R, C['rsvp_label'], 'serif_sb', 25, LINE, tracking=0.38) if C.get('rsvp') else None
        S['rsvp'] = text_sprite(R, C['rsvp'], 'serif', 38, CAPS) if C.get('rsvp') else None
        S['mini_line'] = ornament_line(R, 300, star_r_u=8, dots=False)
        S['ring_l'] = side_rule(R, 170, toward='right')
        S['ring_r'] = side_rule(R, 170, toward='left')
        # closing
        S['close1'] = text_sprite(R, C['closing'][0], 'italic', 52, SOFT)
        S['close2'] = text_sprite(R, C['closing'][1], 'serif_sb', 25, LINE, tracking=0.16)
        S['close3'] = text_sprite(R, C['closing'][2], 'italic', 52, SOFT)
        S['close_names'] = Sprite(self.compose_names(0.58), 7)
        # key visual (card)
        S['date_card'] = text_sprite(R, C['date_card'], 'serif', 41, CAPS, tracking=0.20)
        S['card_info'] = text_sprite(R, C['card_info'], 'italic', 30, SOFT)
        S['verse1'] = text_sprite(R, C['verse'][0], 'script', 50, SOFT)
        S['verse2'] = text_sprite(R, C['verse'][1], 'script', 50, SOFT)
        S['verse_ref'] = text_sprite(R, C['verse_ref'], 'serif', 27, SOFT)
        # frame rules follow the master card's asymmetric geometry (design units)
        self.rules = []
        for x, y0, y1, stars in ((68.9, 608, 1148, (689, 970)), (1013.4, 872, 1377, (970, 1217))):
            spr = vertical_rule(R, y1 - y0, [(s - y0) / (y1 - y0) for s in stars])
            self.rules.append((spr, x, (y0 + y1) / 2))
        self.S = S
        self.particles = make_particles(R)
        self.glow = make_glow(R)


def make_paper(R):
    """Warm cotton paper: base tone, soft mottling, vignette and fine tooth."""
    W, H = W_U * R, H_U * R
    rng = np.random.default_rng(7)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx, ny = xx / W - 0.5, (yy / H - 0.5) * (H / W)
    base = np.array(PAPER, np.float32)
    img = np.ones((H, W, 3), np.float32) * base
    # low-frequency mottling
    lo = rng.normal(0, 1, (H // (40 * R) + 2, W // (40 * R) + 2)).astype(np.float32)
    lo = np.asarray(Image.fromarray(lo, 'F').resize((W, H), Image.BICUBIC))
    img += lo[..., None] * np.array([1.1, 1.0, 0.9]) * 1.2
    # gentle warm vignette
    r2 = (nx ** 2 + (ny * 0.62) ** 2)
    vig = np.clip(r2 / 0.42, 0, 1) ** 1.6
    img -= vig[..., None] * np.array([5, 9, 13], np.float32)
    # fine paper tooth
    g = rng.normal(0, 1, (H, W)).astype(np.float32)
    g = gaussian_filter(g, 0.55 * R)
    img += g[..., None] * 2.6
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')


def make_particles(R, n=11):
    rng = np.random.default_rng(3)
    parts = []
    for i in range(n):
        side = i % 2
        x = rng.uniform(90, 330) if side == 0 else rng.uniform(750, 990)
        parts.append(dict(x=x, y=rng.uniform(200, 1800), r=rng.uniform(3.5, 8.5),
                          v=rng.uniform(7, 16), ph=rng.uniform(0, 6.28), sw=rng.uniform(6, 16),
                          a=rng.uniform(0.18, 0.42), per=rng.uniform(4, 7)))
    sprites = {}
    for p in parts:
        rr = int(p['r'] * R * 3)
        im = Image.new('RGBA', (rr * 2 + 2, rr * 2 + 2), GOLD_LIGHT + (0,))
        a = np.zeros((rr * 2 + 2, rr * 2 + 2), np.float32)
        yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
        d = np.sqrt((xx - rr) ** 2 + (yy - rr) ** 2) / (p['r'] * R)
        a = np.exp(-d ** 2 * 1.6) * 255
        im.putalpha(Image.fromarray(a.astype(np.uint8)))
        p['img'] = im
    return parts


def make_glow(R):
    s = 900 * R
    yy, xx = np.mgrid[0:s, 0:s].astype(np.float32)
    d = np.sqrt((xx - s / 2) ** 2 + (yy - s / 2) ** 2) / (s / 2)
    a = np.clip(1 - d, 0, 1) ** 2.2 * 255
    im = Image.new('RGBA', (s, s), (255, 247, 232, 0))
    im.putalpha(Image.fromarray(a.astype(np.uint8)))
    return im


# ================================================================ florals
FLORAL = {
    #        pivot (design u)   entry offset   start  sway amp(deg) period phase
    'br':   dict(piv=(1080, 1920), off=(80, 70),  t0=0.15, amp=0.55, per=7.5, ph=0.0),
    'tl':   dict(piv=(0, 0),       off=(-80, -70), t0=0.35, amp=0.60, per=8.2, ph=1.3),
    'bl':   dict(piv=(0, 1920),    off=(-70, 50),  t0=0.75, amp=0.85, per=6.4, ph=2.1),
    'tr':   dict(piv=(1080, 0),    off=(70, -50),  t0=0.95, amp=0.95, per=6.9, ph=0.7),
    'lmid': dict(piv=(0, 1100),    off=(-80, 0),   t0=1.05, amp=0.95, per=7.1, ph=3.0),
    'rmid': dict(piv=(1080, 700),  off=(80, 0),    t0=1.20, amp=0.90, per=6.6, ph=4.2),
}
ENTRY_DUR = 2.6


def floral_state(name, t, static=False):
    c = FLORAL[name]
    if static:
        return 0.0, 0.0, 1.0, 0.0, 1.0, 1.0
    p = prog(t, c['t0'], ENTRY_DUR)
    e = ease_out_cubic(p)
    dx = c['off'][0] * (1 - e)
    dy = c['off'][1] * (1 - e)
    sc = 1.0 + 0.07 * (1 - e)
    op = clamp(p * 1.8)
    focus = ease_out_quint(clamp(p * 1.15))
    # outward breathing during scene changes (towards the edges)
    out = 18 * bell(t, 9.7, 11.0) + 14 * bell(t, 14.8, 16.0) + 12 * bell(t, 20.3, 21.5) \
        + 22 * (1 - ease_in_out_sine(prog(t, 23.55, 1.9))) * (t >= 22.2) * ease_in_out_sine(prog(t, 22.2, 1.2))
    vx, vy = c['piv'][0] - 540, c['piv'][1] - 960
    n = math.hypot(vx, vy) or 1
    dx += vx / n * out; dy += vy / n * out
    ang = c['amp'] * math.sin(2 * math.pi * t / c['per'] + c['ph']) * clamp(p * 1.5)
    sc *= 1 + 0.004 * math.sin(2 * math.pi * t / (c['per'] * 1.3) + c['ph'])
    return dx, dy, sc, ang, op, focus


def draw_floral(canvas, A, name, t, static=False):
    R = A.R
    L = A.layers[name]
    dx, dy, sc, ang, op, focus = floral_state(name, t, static)
    if op <= 0.003:
        return
    img = L['img']
    if focus < 0.999:
        if 'blur' not in L:
            L['blur'] = img.filter(ImageFilter.GaussianBlur(9 * R))
        img = Image.blend(L['blur'], img, clamp(focus))
    img = _apply_opacity(img, op)
    hx, hy = L['x'] * R, L['y'] * R
    if abs(ang) < 1e-4 and abs(sc - 1) < 1e-5 and abs(dx) < 1e-3 and abs(dy) < 1e-3:
        composite(canvas, img, hx, hy)
        return
    px, py = FLORAL[name]['piv'][0] * R, FLORAL[name]['piv'][1] * R
    ox, oy = dx * R, dy * R
    th = math.radians(ang)
    co, si = math.cos(th), math.sin(th)

    def fwd(x, y):   # sprite-local -> canvas
        X, Y = hx + x - px, hy + y - py
        return px + sc * (co * X - si * Y) + ox, py + sc * (si * X + co * Y) + oy
    corners = [fwd(0, 0), fwd(img.width, 0), fwd(0, img.height), fwd(img.width, img.height)]
    x0 = math.floor(min(c[0] for c in corners)) - 2; y0 = math.floor(min(c[1] for c in corners)) - 2
    x1 = math.ceil(max(c[0] for c in corners)) + 2; y1 = math.ceil(max(c[1] for c in corners)) + 2
    W, H = canvas.size
    x0c, y0c, x1c, y1c = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
    if x1c <= x0c or y1c <= y0c:
        return
    # inverse map: canvas (x0c+qx, y0c+qy) -> sprite-local
    vx, vy = x0c - ox - px, y0c - oy - py
    a, b = co / sc, si / sc
    d_, e = -si / sc, co / sc
    c_ = a * vx + b * vy + px - hx
    f_ = d_ * vx + e * vy + py - hy
    out = img.transform((x1c - x0c, y1c - y0c), Image.AFFINE, (a, b, c_, d_, e, f_), resample=Image.BICUBIC)
    canvas.alpha_composite(out, (x0c, y0c))


# ================================================================ scenes
# timeline (seconds) — aligned to the 96 BPM soundtrack (beat ≈ 0.625 s)
T = dict(
    bis=1.45, sub=2.35, hdr=3.05, glide=4.45, glide_d=1.15,
    bride=5.80, bride_ar=6.45, amp=7.00, groom=7.70, groom_ar=8.40,
    names_out=9.75,
    d_lead=10.30, d_month=10.85, d_year=11.45, d_cal=12.0, d_circle=13.30, d_line=13.90,
    date_out=14.85,
    v1=15.75, v2=16.40, v3=17.05, v4=17.70,
    venue_out=20.20,
    c1=20.85, c2=21.40, c3=21.95, c4=22.60,
    key=23.55, fade=26.85,
)

CROWN = dict(bis_y=453, bis_w=437, hdr_y=566, l1=519, l2=617)
OPEN = dict(bis_y=845, bis_w=650, hdr_y=1160, l1=1110, l2=1212, sub1=972, sub2=1024)


def crown_layout(t):
    p = ease_in_out_cubic(prog(t, T['glide'], T['glide_d']))
    lerp = lambda a, b: a + (b - a) * p
    return dict(bis_y=lerp(OPEN['bis_y'], CROWN['bis_y']), bis_w=lerp(OPEN['bis_w'], CROWN['bis_w']),
                hdr_y=lerp(OPEN['hdr_y'], CROWN['hdr_y']),
                l1=lerp(OPEN['l1'], CROWN['l1']), l2=lerp(OPEN['l2'], CROWN['l2'])), p


def draw_crown(cv, A, t, static=False):
    R, S = A.R, A.S
    if static:
        L, gp = dict(CROWN), 1.0
    else:
        L, gp = crown_layout(t)
    bw = S['bismillah'].w / R
    sc = L['bis_w'] / (bw - 24)
    if static:
        place(cv, R, S['bismillah'], 540, L['bis_y'], 1, 1, sc)
        place(cv, R, S['header'], 540, L['hdr_y'])
        place(cv, R, S['hline'], 540, L['l1']); place(cv, R, S['hline'], 540, L['l2'])
        return
    # Bismillah: slow focus-in with a gentle rise
    if t >= T['bis']:
        op, dy, foc = reveal(t, T['bis'], 1.5, 22)
        place(cv, R, S['bismillah'], 540, L['bis_y'] + dy * (1 - gp), op, foc, sc)
    # translation — fades away before the glide
    out = 1 - ease_in_out_sine(prog(t, T['glide'] - 0.35, 0.6))
    if out > 0:
        place_rev(cv, R, S['sub1'], 540, OPEN['sub1'], t, T['sub'], 1.1, 18, out)
        place_rev(cv, R, S['sub2'], 540, OPEN['sub2'], t, T['sub'] + 0.18, 1.1, 18, out)
    place_draw_h(cv, R, S['hline'], 540, L['l1'], t, T['hdr'] - 0.15, 1.2)
    place_draw_h(cv, R, S['hline'], 540, L['l2'], t, T['hdr'] + 0.05, 1.2)
    if t >= T['hdr'] + 0.2:
        op, dy, foc = reveal(t, T['hdr'] + 0.2, 1.1, 16)
        place(cv, R, S['header'], 540, L['hdr_y'] + dy * (1 - gp), op, foc)


NAMES = {}   # filled from the extracted layers: key -> (cx, cy) design units


def draw_names(cv, A, t, op_mul=1.0, static=False, scale=1.0):
    R, S = A.R, A.S
    N = NAMES
    ay = N['amp'][1]
    def sp(xy):   # scale about the names' centre
        return 540 + (xy[0] - 540) * scale, 990 + (xy[1] - 990) * scale
    if static:
        for k in ('bride', 'bride_ar', 'amp', 'groom', 'groom_ar'):
            place(cv, R, S[k], *N[k])
        place(cv, R, S['amp_l'], N['amp'][0] - 178, ay + 6)
        place(cv, R, S['amp_r'], N['amp'][0] + 178, ay + 6)
        return
    def rev(key, t0, dur=1.3, rise=30):
        if t < t0:
            return
        op, dy, foc = reveal(t, t0, dur, rise)
        x, y = sp(N[key])
        place(cv, R, S[key], x, y + dy, op * op_mul, foc, scale)
    rev('bride', T['bride'], 1.5, 34)
    rev('bride_ar', T['bride_ar'], 1.1, 16)
    rev('amp', T['amp'], 1.2, 14)
    if t >= T['amp'] - 0.1:
        # rules extend outward from the ampersand
        for spr, sx in ((S['amp_l'], -1), (S['amp_r'], 1)):
            p = ease_out_cubic(prog(t, T['amp'] - 0.1, 1.3))
            w = max(2, int(spr.w * p))
            img = spr.img.crop((spr.w - w, 0, spr.w, spr.h)) if sx < 0 else spr.img.crop((0, 0, w, spr.h))
            if scale != 1:
                img = img.resize((max(1, round(img.width * scale)), max(1, round(img.height * scale))), Image.BICUBIC)
            img = _apply_opacity(img, clamp(p * 2) * op_mul)
            inner = (540 + (N['amp'][0] - 540 + sx * (178 - spr.w / R / 2)) * scale) * R
            x = inner - img.width if sx < 0 else inner
            composite(cv, img, x, sp((540, ay + 6))[1] * R - img.height / 2)
    rev('groom', T['groom'], 1.5, 34)
    rev('groom_ar', T['groom_ar'], 1.1, 16)


def month_grid(year, month):
    cal = calendar.Calendar(firstweekday=6)   # weeks start on Ahad (Sunday)
    return [w for w in cal.monthdayscalendar(year, month)]


def draw_date(cv, A, t, op_mul=1.0):
    R, S = A.R, A.S
    C = CFG['calendar']
    place_rev(cv, R, S['date_lead'], 540, 722, t, T['d_lead'], 1.1, 18, op_mul)
    place_rev(cv, R, S['month'], 540, 826, t, T['d_month'], 1.5, 28, op_mul)
    if t >= T['d_year']:
        # year with a subtle tracking (letter-spacing) settle
        p = ease_out_cubic(prog(t, T['d_year'], 1.3))
        op = clamp(p * 1.5) * op_mul
        place(cv, R, S['year'], 540, 940, op, ease_out_quint(p), 1.0 + 0.12 * (1 - p))
    place_draw_h(cv, R, S['short_line'], 540, 995, t, T['d_year'] + 0.2, 1.2, op_mul)
    xs = [540 + (i - 3) * 94 for i in range(7)]
    y_head, y0, dy = 1062, 1132, 66
    for i, spr in enumerate(S['cal_head']):
        place_rev(cv, R, spr, xs[i], y_head, t, T['d_cal'] + i * 0.04, 0.8, 10, op_mul)
    weeks = month_grid(C['year'], C['month'])
    hi = None
    for r, wk in enumerate(weeks):
        for i, d in enumerate(wk):
            if not d:
                continue
            t0 = T['d_cal'] + 0.25 + r * 0.16 + i * 0.03
            if d == C['day']:
                hi = (xs[i], y0 + r * dy, t0)
            fade_hi = 1 - ease_out_cubic(prog(t, T['d_circle'] + 0.55, 0.8)) if d == C['day'] else 1
            place_rev(cv, R, S['cal_num'][d], xs[i], y0 + r * dy + 1, t, t0, 0.8, 10, op_mul * fade_hi)
    if hi and t >= T['d_circle']:
        x, y, _ = hi
        p = ease_in_out_cubic(prog(t, T['d_circle'], 1.1))
        # blush disc fades in, then an inked circle draws around the date
        disc_p = ease_out_cubic(prog(t, T['d_circle'] + 0.55, 0.8))
        SS = 4; rr = 31 * R * SS; pad = 6 * R * SS
        sz = int(2 * (rr + pad))
        im = Image.new('RGBA', (sz, sz), ROSE + (0,))
        d = ImageDraw.Draw(im)
        if disc_p > 0:
            d.ellipse([pad + 3 * R * SS, pad + 3 * R * SS, sz - pad - 3 * R * SS, sz - pad - 3 * R * SS],
                      fill=(212, 157, 137, int(255 * disc_p)))
        if p > 0:
            d.arc([pad, pad, sz - pad, sz - pad], -90, -90 + 360 * p, fill=ROSE + (255,), width=int(2.2 * R * SS))
        im = im.resize((sz // SS, sz // SS), Image.LANCZOS)
        im = _apply_opacity(im, op_mul)
        composite(cv, im, x * R - im.width / 2, (y + 3) * R - im.height / 2)
        if disc_p > 0:
            place(cv, R, S['cal_num_hi'], x, y + 1, disc_p * op_mul)
    # date line with letter-spacing settle
    if t >= T['d_line']:
        p = ease_out_cubic(prog(t, T['d_line'], 1.6))
        track = 6 + 16 * (1 - p)
        adv = S['date_line_adv']
        total = sum(adv) + track * (len(adv) - 1)
        x = 540 - total / 2
        for ch_s, a in zip(S['date_line_chars'], adv):
            if ch_s is not None:
                place(cv, R, ch_s, x + a / 2, 1488, clamp(p * 1.4) * op_mul, ease_out_quint(p))
            x += a + track


def draw_venue(cv, A, t, op_mul=1.0):
    R, S = A.R, A.S
    y = 728
    place_rev(cv, R, S['venue_label'], 540, y, t, T['v1'], 1.0, 14, op_mul)
    yy = y + 92
    for i, v in enumerate(S['venue']):
        place_rev(cv, R, v, 540, yy, t, T['v1'] + 0.2 + 0.25 * i, 1.4, 26, op_mul); yy += 96
    yy -= 30
    for i, a in enumerate(S['address']):
        place_rev(cv, R, a, 540, yy + 20, t, T['v1'] + 0.6 + 0.12 * i, 1.1, 14, op_mul); yy += 48
    yy += 50
    place_draw_h(cv, R, S['mini_line'], 540, yy, t, T['v2'] - 0.25, 1.0, op_mul); yy += 68
    place_rev(cv, R, S['date_label'], 540, yy, t, T['v2'], 1.0, 14, op_mul); yy += 60
    place_rev(cv, R, S['date_full'], 540, yy, t, T['v2'] + 0.15, 1.1, 18, op_mul); yy += 78
    place_draw_h(cv, R, S['mini_line'], 540, yy, t, T['v3'] - 0.25, 1.0, op_mul); yy += 68
    place_rev(cv, R, S['time_label'], 540, yy, t, T['v3'], 1.0, 14, op_mul); yy += 60
    place_rev(cv, R, S['time'], 540, yy, t, T['v3'] + 0.15, 1.1, 18, op_mul); yy += 78
    if S['rsvp'] is not None:
        place_draw_h(cv, R, S['mini_line'], 540, yy, t, T['v4'] - 0.25, 1.0, op_mul); yy += 68
        place_rev(cv, R, S['rsvp_label'], 540, yy, t, T['v4'], 1.0, 14, op_mul); yy += 58
        place_rev(cv, R, S['rsvp'], 540, yy, t, T['v4'] + 0.15, 1.1, 18, op_mul); yy += 78
    yy += 40
    place_rev(cv, R, S['rings'], 540, yy, t, T['v4'] + 0.1, 1.3, 12, op_mul)
    place_draw_h(cv, R, S['ring_l'], 540 - 165, yy, t, T['v4'] + 0.2, 1.0, op_mul)
    place_draw_h(cv, R, S['ring_r'], 540 + 165, yy, t, T['v4'] + 0.2, 1.0, op_mul)


def draw_closing(cv, A, t, op_mul=1.0):
    R, S = A.R, A.S
    place_rev(cv, R, S['close1'], 540, 800, t, T['c1'], 1.2, 20, op_mul)
    place_rev(cv, R, S['close2'], 540, 880, t, T['c2'], 1.1, 14, op_mul)
    place_rev(cv, R, S['close3'], 540, 958, t, T['c3'], 1.2, 20, op_mul)
    place_draw_h(cv, R, S['short_line'], 540, 1060, t, T['c3'] + 0.3, 1.2, op_mul)
    place_rev(cv, R, S['close_names'], 540, 1200, t, T['c4'], 1.5, 28, op_mul)
    place_rev(cv, R, S['rings'], 540, 1352, t, T['c4'] + 0.45, 1.3, 12, op_mul)
    place_draw_h(cv, R, S['ring_l'], 540 - 165, 1352, t, T['c4'] + 0.5, 1.0, op_mul)
    place_draw_h(cv, R, S['ring_r'], 540 + 165, 1352, t, T['c4'] + 0.5, 1.0, op_mul)


KEY = dict(date_y=1330, info_y=1384, rings_y=1446, v1=1530, v2=1586, ref=1646)


def draw_key(cv, A, t, op_mul=1.0, static=False):
    """Key visual — identical composition to the static card."""
    R, S = A.R, A.S
    K = KEY
    if static:
        draw_names(cv, A, t, static=True)
        place(cv, R, S['date_card'], 540, K['date_y'])
        place(cv, R, S['card_info'], 540, K['info_y'])
        place(cv, R, S['rings'], 540, K['rings_y'], 1, 1, 0.92)
        place(cv, R, S['ring_l'], 540 - 160, K['rings_y'])
        place(cv, R, S['ring_r'], 540 + 160, K['rings_y'])
        place(cv, R, S['verse1'], 540, K['v1'])
        place(cv, R, S['verse2'], 540, K['v2'])
        place(cv, R, S['verse_ref'], 540, K['ref'])
        return
    # a soft staggered reveal: names first, then the details
    tmp_t = t
    def r(spr, y, t0, dur=1.2, rise=16, sc=1.0):
        if tmp_t < t0:
            return
        op, dy, foc = reveal(tmp_t, t0, dur, rise)
        place(cv, R, spr, 540, y + dy, op * op_mul, foc, sc)
    k = T['key']
    for key, dt, dur, rise in (('bride', 0.05, 1.4, 22), ('bride_ar', 0.25, 1.1, 12), ('amp', 0.35, 1.1, 10),
                               ('groom', 0.45, 1.4, 22), ('groom_ar', 0.6, 1.1, 12)):
        if t >= k + dt:
            op, dy, foc = reveal(t, k + dt, dur, rise)
            place(cv, R, S[key], NAMES[key][0], NAMES[key][1] + dy, op * op_mul, foc)
    r(S['date_card'], K['date_y'], k + 0.75, 1.1, 12)
    r(S['card_info'], K['info_y'], k + 0.85, 1.1, 12)
    r(S['rings'], K['rings_y'], k + 0.95, 1.2, 10, 0.92)
    r(S['verse1'], K['v1'], k + 1.05, 1.2, 12)
    r(S['verse2'], K['v2'], k + 1.15, 1.2, 12)
    r(S['verse_ref'], K['ref'], k + 1.25, 1.1, 10)


def draw_key_rules(cv, A, t, op_mul):
    R, S = A.R, A.S
    k = T['key']
    for spr, x, y, t0 in ((S['amp_l'], NAMES['amp'][0] - 178, NAMES['amp'][1] + 6, k + 0.4),
                          (S['amp_r'], NAMES['amp'][0] + 178, NAMES['amp'][1] + 6, k + 0.4),
                          (S['ring_l'], 540 - 160, KEY['rings_y'], k + 1.0),
                          (S['ring_r'], 540 + 160, KEY['rings_y'], k + 1.0)):
        place_draw_h(cv, R, spr, x, y, t, t0, 1.1, op_mul)


def draw_frame_rules(cv, A, t, static=False):
    R = A.R
    for i, (spr, x, cy) in enumerate(A.rules):
        if static:
            place(cv, R, spr, x, cy)
        else:
            place_draw_v(cv, R, spr, x, cy, t, 1.6 + 0.25 * i, 2.0)


# ================================================================ frame
def blur_layer(layer, r):
    bb = layer.getchannel('A').getbbox()
    if not bb:
        return layer
    pad = int(r * 3)
    x0, y0, x1, y1 = max(0, bb[0] - pad), max(0, bb[1] - pad), min(layer.width, bb[2] + pad), min(layer.height, bb[3] + pad)
    sub = layer.crop((x0, y0, x1, y1)).filter(ImageFilter.GaussianBlur(r))
    out = Image.new('RGBA', layer.size, (0, 0, 0, 0))
    out.paste(sub, (x0, y0))
    return out


def transform_layer(layer, scale, cx, cy, dy=0):
    if abs(scale - 1) < 1e-4 and abs(dy) < 1e-3:
        return layer
    a = 1 / scale
    return layer.transform(layer.size, Image.AFFINE,
                           (a, 0, cx - a * cx, 0, a, cy - a * cy - dy * a), resample=Image.BICUBIC)


def render_frame(A, t):
    R = A.R
    W, H = W_U * R, H_U * R
    cv = A.paper.copy()

    # --- frame rules + florals (persistent stage) ---
    draw_frame_rules(cv, A, t)
    for name in ('br', 'tl', 'bl', 'tr', 'lmid', 'rmid'):
        draw_floral(cv, A, name, t)

    # --- crown (Bismillah + header) ---
    draw_crown(cv, A, t)

    # --- scene content, each on its own layer for transition FX ---
    def layer_with(fn, *args, **kw):
        L = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        fn(L, A, t, *args, **kw)
        return L

    # S2 names: push-in + soft blur out
    if T['bride'] - 0.1 <= t < T['names_out'] + 0.95:
        p = prog(t, T['names_out'], 0.9)
        e = ease_in_cubic(p)
        hold_scale = 1.0 + 0.022 * ease_in_out_sine(prog(t, T['groom'] + 0.6, T['names_out'] - T['groom'] - 0.6))
        if p <= 0:
            draw_names(cv, A, t, 1.0, scale=hold_scale)
        else:
            L = layer_with(draw_names, 1.0, scale=hold_scale)
            L = transform_layer(L, 1 + 0.07 * e, 540 * R, 990 * R)
            L = blur_layer(L, 9 * R * e)
            cv.alpha_composite(_apply_opacity(L, 1 - ease_in_out_sine(p)))

    # S3 date: blur-to-focus in (per-element), lift + blur out
    if T['d_lead'] - 0.1 <= t < T['date_out'] + 0.95:
        p = prog(t, T['date_out'], 0.9)
        if p <= 0:
            draw_date(cv, A, t)
        else:
            e = ease_in_cubic(p)
            L = layer_with(draw_date)
            L = transform_layer(L, 1.0, 540 * R, 960 * R, dy=-30 * R * e)
            L = blur_layer(L, 8 * R * e)
            cv.alpha_composite(_apply_opacity(L, 1 - ease_in_out_sine(p)))

    # S4 venue: soft mask reveal (top -> bottom), dissolve out
    if T['v1'] - 0.6 <= t < T['venue_out'] + 0.85:
        L = layer_with(draw_venue)
        wipe = prog(t, T['v1'] - 0.6, 2.9)
        if wipe < 1:
            a = np.asarray(L.getchannel('A')).astype(np.float32)
            ys = np.arange(H, dtype=np.float32)[:, None]
            front = (680 + (1500 - 680) * ease_in_out_sine(wipe)) * R
            m = np.clip((front - ys) / (160 * R), 0, 1)
            L.putalpha(Image.fromarray((a * m).astype(np.uint8)))
        p = prog(t, T['venue_out'], 0.8)
        if p > 0:
            L = blur_layer(L, 6 * R * p)
            L = _apply_opacity(L, 1 - ease_in_out_sine(p))
        cv.alpha_composite(L)

    # S5 closing message: rise in, dissolve out into the key visual
    if T['c1'] - 0.1 <= t < T['key'] + 0.9:
        p = prog(t, T['key'] - 0.1, 0.9)
        if p <= 0:
            draw_closing(cv, A, t)
        else:
            L = layer_with(draw_closing)
            L = blur_layer(L, 7 * R * p)
            cv.alpha_composite(_apply_opacity(L, 1 - ease_in_out_sine(p)))

    # Key visual
    if t >= T['key']:
        draw_key(cv, A, t)
        draw_key_rules(cv, A, t, 1.0)

    # --- atmosphere: drifting light + a few soft motes ---
    draw_atmosphere(cv, A, t)

    # --- light wash during the opening glide and the key-visual reveal ---
    wash = 0.20 * bell(t, T['glide'] - 0.2, T['glide'] + T['glide_d'] + 0.3) \
        + 0.16 * bell(t, T['key'] - 0.4, T['key'] + 1.0)
    if wash > 0.004:
        cv.alpha_composite(Image.new('RGBA', (W, H), (255, 250, 242, int(255 * wash))))

    # --- camera: gentle push during closing, pull back to reveal the key visual ---
    zoom = 1.0
    zoom *= 1 + 0.045 * ease_in_out_sine(prog(t, T['c1'] - 0.3, T['key'] - T['c1'] + 0.3))
    zoom /= 1 + 0.045 * ease_in_out_cubic(prog(t, T['key'] - 0.2, 2.4))
    zoom *= 1 + 0.03 * (1 - ease_out_cubic(prog(t, 0, 5.0)))   # slow settle from 1.03
    out = cv.convert('RGB')
    if abs(zoom - 1) > 1e-4:
        a = 1 / zoom
        cx, cy = W / 2, H / 2
        out = out.transform((W, H), Image.AFFINE, (a, 0, cx - a * cx, 0, a, cy - a * cy), resample=Image.BICUBIC)

    # --- fade in from clean paper / fade out ---
    fin = 1 - ease_in_out_sine(prog(t, 0, 1.3))
    fout = ease_in_out_sine(prog(t, T['fade'], DURATION - T['fade']))
    k = max(fin * 0.92, fout)
    if k > 0.002:
        out = Image.blend(out, Image.new('RGB', (W, H), (252, 246, 238)), k)
    return out


def draw_atmosphere(cv, A, t):
    R = A.R
    # warm light pool drifting slowly across the upper half
    g = A.glow
    gx = (260 + 520 * ease_in_out_sine((t % 18) / 18 if t < 18 else 1 - ((t - 18) % 18) / 18)) * R
    gy = (520 + 160 * math.sin(t / 5.5)) * R
    op = 0.16 * clamp(t / 3)
    composite(cv, _apply_opacity(g, op), gx - g.width / 2, gy - g.height / 2)
    # motes
    vis = clamp((t - 1.8) / 2.0) * (1 - prog(t, T['fade'] - 0.4, 0.8))
    if vis <= 0:
        return
    for p in A.particles:
        y = (p['y'] - p['v'] * t) % 1920
        x = p['x'] + p['sw'] * math.sin(t / p['per'] * 2 * math.pi + p['ph'])
        tw = 0.65 + 0.35 * math.sin(t * 1.3 + p['ph'] * 3)
        edge = clamp(min(y - 120, 1800 - y) / 200)
        composite(cv, _apply_opacity(p['img'], p['a'] * tw * vis * edge), x * R - p['img'].width / 2, y * R - p['img'].height / 2)


# ================================================================ card
def render_card(R=2):
    A = Assets(R)
    cv = A.paper.copy()
    draw_frame_rules(cv, A, 99, static=True)
    for name in ('br', 'tl', 'bl', 'tr', 'lmid', 'rmid'):
        draw_floral(cv, A, name, 99, static=True)
    draw_crown(cv, A, 99, static=True)
    draw_key(cv, A, 99, static=True)
    # a whisper of warm light, as in the video
    g = A.glow.resize((A.glow.width * 2, A.glow.height * 2), Image.BICUBIC)
    composite(cv, _apply_opacity(g, 0.10), 540 * R - g.width / 2, 700 * R - g.height / 2)
    return cv.convert('RGB')


# ================================================================ video driver
_A = None
def _init(R):
    global _A
    _A = Assets(R)

def _work(i):
    return render_frame(_A, i / FPS).tobytes()


def render_video(out_path, audio=None, frames=None, preview=None, workers=4):
    R = 1
    n = int(round(DURATION * FPS))
    idx = list(range(n)) if frames is None else list(range(*frames))
    if preview:
        os.makedirs(preview, exist_ok=True)
        _init(R)
        for i in idx:
            render_frame(_A, i / FPS).save(os.path.join(preview, f'f{i:04d}.jpg'), quality=90)
        return
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W_U}x{H_U}',
           '-r', str(FPS), '-i', '-']
    if audio:
        cmd += ['-i', audio]
    cmd += ['-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
            '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-profile:v', 'high', '-level', '4.1',
            '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-g', '60']
    if audio:
        cmd += ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-af', f'afade=t=out:st={DURATION - 0.6}:d=0.6',
                '-t', str(DURATION)]
    cmd += ['-movflags', '+faststart', out_path]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(workers, initializer=_init, initargs=(R,)) as pool:
        for k, buf in enumerate(pool.imap(_work, idx, chunksize=2)):
            proc.stdin.write(buf)
            if k % 60 == 0:
                print(f'  frame {k}/{len(idx)}', flush=True)
    proc.stdin.close()
    proc.wait()
    if proc.returncode:
        raise SystemExit('ffmpeg failed')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('what', choices=['video', 'card', 'all'])
    ap.add_argument('--audio', default=os.path.join(ROOT, 'audio', 'soundtrack_extended.wav'))
    ap.add_argument('--no-audio', action='store_true')
    ap.add_argument('--frames')
    ap.add_argument('--preview')
    ap.add_argument('--out', default=os.path.join(REPO, 'final_output'))
    ap.add_argument('--workers', type=int, default=os.cpu_count() or 4)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    if a.what in ('card', 'all'):
        img = render_card(2)
        p = os.path.join(a.out, '02_Wedding_Invitation_Card.png')
        img.save(p, optimize=True)
        print('card ->', p, img.size)
    if a.what in ('video', 'all'):
        fr = tuple(int(x) for x in a.frames.split(':')) if a.frames else None
        audio = None if a.no_audio or not os.path.exists(a.audio) else a.audio
        if not audio and not a.no_audio:
            print('! soundtrack not found — rendering without audio (see project/README.md)')
        p = os.path.join(a.out, '01_Wedding_Invitation_Video.mp4')
        render_video(p, audio, fr, a.preview, a.workers)
        if not a.preview:
            print('video ->', p)
