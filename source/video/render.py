import sys, json, math, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

import os
ROOT = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(ROOT, "assets")  # card.png, blank.png, textmask.png, boxes.json, sound.mp3
FPS = 30
W, H = 1080, 1920
DUR = 44.8
SHIFT = 11.8
FN = os.path.join(ROOT, "fonts")

BROWN = (112, 54, 44)
ROSE = (203, 133, 128)
CREAM = (248, 236, 222)
GOLD = (255, 236, 205)

def font(name, size): return ImageFont.truetype(f"{FN}/{name}.ttf", size)

# ---------------- easing ----------------
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def prog(t, t0, d): return clamp((t - t0) / d)
def ease_io(p): return p * p * (3 - 2 * p)
def ease_cubic(p): return 4 * p ** 3 if p < .5 else 1 - (-2 * p + 2) ** 3 / 2
def ease_out(p): return 1 - (1 - p) ** 3
def ease_in(p): return p ** 3
def ease_back(p, s=1.6): p -= 1; return 1 + p * p * ((s + 1) * p + s)
def lerp(a, b, p): return a + (b - a) * p

# ---------------- assets ----------------
card = cv2.cvtColor(cv2.imread(f"{S}/card.png"), cv2.COLOR_BGR2RGB).astype(np.float32)
blank = cv2.cvtColor(cv2.imread(f"{S}/blank.png"), cv2.COLOR_BGR2RGB).astype(np.float32)
tmask = cv2.imread(f"{S}/textmask.png", 0).astype(np.float32) / 255
tmask = cv2.GaussianBlur(tmask, (0, 0), 1.2)
boxes = json.load(open(f"{S}/boxes.json"))

def elem_mask(k):
    x0, y0, x1, y1 = boxes[k]
    m = np.zeros((H, W), np.float32)
    m[y0:y1, x0:x1] = tmask[y0:y1, x0:x1]
    return m

def elem_patch(k, pad=10):
    """RGBA float patch of a card element (for re-use on other pages)."""
    x0, y0, x1, y1 = boxes[k]
    x0 -= pad; y0 -= pad; x1 += pad; y1 += pad
    rgb = card[y0:y1, x0:x1]
    a = tmask[y0:y1, x0:x1].copy()
    a[:pad, :] = 0; a[-pad:, :] = 0; a[:, :pad] = 0; a[:, -pad:] = 0
    a[pad:-pad, pad:-pad] = tmask[y0 + pad:y1 - pad, x0 + pad:x1 - pad]
    return rgb, a

# Paper-tinted versions of the reused divider patches: recolour to text colour
# so the paper halo of the patch doesn't show
def recolour(patch, col):
    rgb, a = patch
    lum = rgb.mean(-1, keepdims=True)
    ink = np.clip((235 - lum) / 120, 0, 1)
    out = np.empty_like(rgb); out[:] = col
    return out, a * ink[..., 0]

# Seal cut-out
def make_seal():
    cx, cy, r = 222, 1712, 80
    crop = card[cy - r - 6:cy + r + 6, cx - r - 6:cx + r + 6]
    n = crop.shape[0]
    yy, xx = np.mgrid[:n, :n]
    d = np.sqrt((xx - n / 2) ** 2 + (yy - n / 2) ** 2)
    a = np.clip((r - d) / 2.5, 0, 1)
    rgba = np.dstack([crop, a * 255]).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")
SEAL = make_seal()

# --------------- silk background ---------------
SW, SH = 270, 480
syy, sxx = np.mgrid[0:SH, 0:SW].astype(np.float32)
su, sv = sxx / SW, syy / SH
def silk(t):
    w1 = 1.4 * np.sin(2.6 * sv - 0.35 * t + 1.0) + 0.6 * np.sin(3.1 * su + 0.25 * t)
    h = (np.sin(7.0 * su + 4.0 * sv + 0.6 * t + w1)
         + 0.7 * np.sin(-5.0 * su + 9.0 * sv - 0.45 * t + 1.3 * np.sin(3.4 * su + 0.2 * t))
         + 0.35 * np.sin(13 * su + 6 * sv + 0.9 * t + w1))
    gy, gx = np.gradient(h)
    nx, ny = -gx * 55, -gy * 55
    nz = np.ones_like(nx)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    L = np.array([-0.5, -0.6, 0.62]); L /= np.linalg.norm(L)
    dif = np.clip((nx * L[0] + ny * L[1] + nz * L[2]) / ln, -1, 1)
    hv = np.array([0, 0, 1.0]) + L; hv /= np.linalg.norm(hv)
    spec = np.clip((nx * hv[0] + ny * hv[1] + nz * hv[2]) / ln, 0, 1) ** 30
    dark = np.array([58, 30, 24], np.float32)
    mid = np.array([118, 70, 58], np.float32)
    hi = np.array([196, 138, 122], np.float32)
    k = np.clip(dif * 0.5 + 0.5, 0, 1)[..., None]
    img = np.where(k < 0.6, dark + (mid - dark) * (k / 0.6), mid + (hi - mid) * ((k - 0.6) / 0.4))
    img = img + spec[..., None] * np.array([70, 56, 50])
    vig = 1 - 0.5 * ((su - .5) ** 2 + (sv - .5) ** 2 * 0.8)[..., None] * 2.2
    img = np.clip(img * vig, 0, 255).astype(np.float32)
    img = cv2.GaussianBlur(img, (0, 0), 0.8)
    return cv2.resize(img, (W, H), interpolation=cv2.INTER_CUBIC)

# --------------- sprites ---------------
def petal_sprite(col, seed):
    rng = np.random.default_rng(seed)
    s = 120
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pts = []
    for i in range(60):
        th = 2 * math.pi * i / 60
        r = 44 * (1 - 0.18 * math.cos(th)) * (1 - 0.12 * max(0, math.sin(th)) ** 8)
        pts.append((s / 2 + 0.72 * r * math.cos(th), s / 2 + r * math.sin(th) * 1.0))
    d.polygon(pts, fill=col + (235,))
    a = np.array(im).astype(np.float32)
    yy, xx = np.mgrid[:s, :s]
    g = 1 - 0.25 * np.clip(np.sqrt((xx - s / 2 + 8) ** 2 + (yy - s / 2 + 12) ** 2) / 50, 0, 1)
    a[..., :3] *= g[..., None] * 1.05
    a[..., :3] += 30 * np.exp(-((xx - s / 2 + 10) ** 2 + (yy - s / 2 + 15) ** 2) / 300)[..., None]
    a = np.clip(a, 0, 255).astype(np.uint8)
    im = Image.fromarray(a, "RGBA")
    d = ImageDraw.Draw(im)
    d.line([(s / 2, s / 2 - 30), (s / 2 + 2, s / 2 + 25)], fill=tuple(int(c * .85) for c in col) + (90,), width=2)
    return im.filter(ImageFilter.GaussianBlur(0.8))

PETALS = [petal_sprite(c, i) for i, c in enumerate([(232, 166, 160), (220, 150, 146), (240, 188, 180), (210, 135, 132), (244, 205, 196)])]

def sparkle_sprite(size=120, col=GOLD):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    c = size / 2
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([c - 18, c - 18, c + 18, c + 18], fill=col + (150,))
    glow = glow.filter(ImageFilter.GaussianBlur(10))
    im.alpha_composite(glow)
    d = ImageDraw.Draw(im)
    R, r = size * 0.46, size * 0.06
    pts = []
    for i in range(8):
        ang = math.pi / 4 * i - math.pi / 2
        rr = R if i % 2 == 0 else r
        pts.append((c + rr * math.cos(ang), c + rr * math.sin(ang)))
    d.polygon(pts, fill=(255, 250, 240, 255))
    return im
SPARK = sparkle_sprite()
SPARK_ROSE = sparkle_sprite(120, (240, 170, 165))

def heart_pts(cx, cy, s, n=80):
    pts = []
    for i in range(n):
        th = 2 * math.pi * i / n
        x = 16 * math.sin(th) ** 3
        y = 13 * math.cos(th) - 5 * math.cos(2 * th) - 2 * math.cos(3 * th) - math.cos(4 * th)
        pts.append((cx + x * s, cy - y * s))
    return pts

def heart_sprite(col, size=90, outline=False):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    p = heart_pts(size / 2, size / 2 + 2, size / 38)
    if outline:
        d.line(p + [p[0]], fill=col + (255,), width=4, joint="curve")
    else:
        d.polygon(p, fill=col + (235,))
    return im.filter(ImageFilter.GaussianBlur(0.6))
HEARTS = [heart_sprite((214, 140, 138)), heart_sprite((236, 190, 182)), heart_sprite((190, 110, 105), outline=True)]

def bokeh_sprite(size=80):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(im).ellipse([size * .2, size * .2, size * .8, size * .8], fill=(255, 228, 200, 160))
    return im.filter(ImageFilter.GaussianBlur(size * 0.12))
BOKEH = bokeh_sprite()

# --------------- text helpers ---------------
def text_layer(txt, fnt, col, tracking=0, shadow=None):
    """returns RGBA PIL image tightly sized"""
    if tracking:
        widths = [fnt.getlength(ch) for ch in txt]
        tw = int(sum(widths) + tracking * (len(txt) - 1)) + 40
    else:
        tw = int(fnt.getlength(txt)) + 80
    asc, desc = fnt.getmetrics()
    th = asc + desc + 60
    im = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if tracking:
        x = 20
        for ch, w in zip(txt, widths):
            d.text((x, 30), ch, font=fnt, fill=col + (255,))
            x += w + tracking
    else:
        d.text((40, 30), txt, font=fnt, fill=col + (255,))
    bb = im.getbbox()
    im = im.crop((bb[0] - 12, bb[1] - 12, bb[2] + 12, bb[3] + 12))
    if shadow:
        sh = Image.new("RGBA", im.size, shadow + (0,))
        sh.putalpha(im.getchannel("A").filter(ImageFilter.GaussianBlur(6)).point(lambda v: int(v * .55)))
        out = Image.new("RGBA", im.size, (0, 0, 0, 0))
        out.alpha_composite(sh, (0, 3)); out.alpha_composite(im)
        im = out
    return im

def to_np_rgba(im):
    a = np.asarray(im).astype(np.float32)
    return a[..., :3], a[..., 3] / 255

def blend(dst, rgb, a, x, y, alpha=1.0):
    """composite float rgb/alpha patch onto dst at x,y (top-left)"""
    if alpha <= 0.002: return
    h, w = a.shape
    X0, Y0 = max(0, x), max(0, y)
    X1, Y1 = min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if X1 <= X0 or Y1 <= Y0: return
    sa = a[Y0 - y:Y1 - y, X0 - x:X1 - x][..., None] * alpha
    dst[Y0:Y1, X0:X1] = dst[Y0:Y1, X0:X1] * (1 - sa) + rgb[Y0 - y:Y1 - y, X0 - x:X1 - x] * sa

class Item:
    """text/patch item placed centred at (cx,cy) with an animation"""
    def __init__(self, rgba, cx, cy, t0, dur, style):
        if isinstance(rgba, Image.Image):
            self.rgb, self.a = to_np_rgba(rgba)
        else:
            self.rgb, self.a = rgba
        self.cx, self.cy, self.t0, self.dur, self.style = cx, cy, t0, dur, style
    def draw(self, dst, t, fade=1.0):
        p = prog(t, self.t0, self.dur)
        if p <= 0: return
        h, w = self.a.shape
        x, y = int(self.cx - w / 2), int(self.cy - h / 2)
        rgb, a = self.rgb, self.a
        if self.style == "wipe":
            e = ease_io(p); edge = lerp(-60, w + 60, e)
            ramp = np.clip((edge - np.arange(w)) / 60, 0, 1)[None, :]
            blend(dst, rgb, a * ramp, x, y, fade)
        elif self.style == "center":
            e = ease_out(p); half = e * (w / 2 + 40)
            ramp = np.clip((half - np.abs(np.arange(w) - w / 2)) / 40, 0, 1)[None, :]
            blend(dst, rgb, a * ramp, x, y, fade)
        elif self.style == "up":
            e = ease_out(p)
            blend(dst, rgb, a, x, int(y + 40 * (1 - e)), e * fade)
        elif self.style == "pop":
            e = ease_back(p) if p < 1 else 1
            sc = max(0.05, 0.2 + 0.8 * e)
            if abs(sc - 1) > 0.01:
                nw, nh = max(2, int(w * sc)), max(2, int(h * sc))
                rgb = cv2.resize(rgb, (nw, nh)); a = cv2.resize(a, (nw, nh))
                blend(dst, rgb, a, int(self.cx - nw / 2), int(self.cy - nh / 2), min(1, p * 2) * fade)
            else:
                blend(dst, rgb, a, x, y, fade)
        elif self.style == "track":  # fade + slight scale
            e = ease_out(p)
            sc = 1.08 - 0.08 * e
            nw, nh = int(w * sc), int(h * sc)
            blend(dst, cv2.resize(rgb, (nw, nh)), cv2.resize(a, (nw, nh)), int(self.cx - nw / 2), int(self.cy - nh / 2), e * fade)
        else:
            blend(dst, rgb, a, x, y, ease_io(p) * fade)

# --------------- card reveal (scene C) ---------------
REVEAL = [  # key, t0, dur, style
    ("bism", 8.35, 1.0, "wipe_rl"), ("div1", 8.95, 0.7, "center"), ("majlis", 9.25, 0.7, "up"),
    ("arien", 9.75, 1.4, "wipe"), ("spk1", 10.35, 0.5, "pop"), ("amp", 10.85, 0.55, "pop"),
    ("amir", 11.15, 1.4, "wipe"), ("spk2", 11.65, 0.5, "pop"), ("spk3", 12.0, 0.5, "pop"),
    ("div2", 12.4, 0.6, "center"), ("date", 12.7, 0.7, "up"), ("bow", 13.2, 0.6, "pop"),
    ("quote", 13.6, 1.1, "wipe"), ("hline", 14.3, 0.5, "center"),
]
EM = {k: elem_mask(k) for k, *_ in REVEAL}
REVEAL_END = 14.9

def card_face(t):
    if t >= REVEAL_END:
        return card.copy()
    out = blank.copy()
    for k, t0, d, st in REVEAL:
        p = prog(t, t0, d)
        if p <= 0: continue
        x0, y0, x1, y1 = boxes[k]
        pad = 40
        X0, Y0, X1, Y1 = max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)
        m = EM[k][Y0:Y1, X0:X1]
        src = card[Y0:Y1, X0:X1]
        if st in ("wipe", "wipe_rl", "center"):
            xs = np.arange(X0, X1, dtype=np.float32)
            e = ease_io(p)
            if st == "wipe":
                edge = lerp(x0 - 80, x1 + 80, e); r = np.clip((edge - xs) / 80, 0, 1)
            elif st == "wipe_rl":
                edge = lerp(x1 + 80, x0 - 80, e); r = np.clip((xs - edge) / 80, 0, 1)
            else:
                cx = (x0 + x1) / 2; half = ease_out(p) * ((x1 - x0) / 2 + 50)
                r = np.clip((half - np.abs(xs - cx)) / 50, 0, 1)
            a = m * r[None, :]
            out[Y0:Y1, X0:X1] = out[Y0:Y1, X0:X1] * (1 - a[..., None]) + src * a[..., None]
        else:
            if st == "up":
                e = ease_out(p); sc = 1.0; dy = 36 * (1 - e); al = e
            else:
                e = ease_back(p) if p < 1 else 1.0; sc = 0.25 + 0.75 * e; dy = 0; al = min(1, p * 2.2)
            cx, cy = (X1 - X0) / 2, (Y1 - Y0) / 2
            M = np.float32([[sc, 0, cx * (1 - sc)], [0, sc, cy * (1 - sc) + dy]])
            ws = cv2.warpAffine(src, M, (X1 - X0, Y1 - Y0), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            wm = cv2.warpAffine(m, M, (X1 - X0, Y1 - Y0), flags=cv2.INTER_LINEAR) * al
            out[Y0:Y1, X0:X1] = out[Y0:Y1, X0:X1] * (1 - wm[..., None]) + ws * wm[..., None]
    return out

PROJ = (np.mgrid[0:H, 0:W][1] * 0.82 + np.mgrid[0:H, 0:W][0] * 0.57).astype(np.float32)
PAPER = cv2.GaussianBlur((cv2.cvtColor(card.astype(np.uint8), cv2.COLOR_RGB2GRAY) > 190).astype(np.float32), (0, 0), 8)
def light_sweep(img, p, strength=0.28, width=110):
    if p <= 0 or p >= 1: return img
    pos = lerp(-300, PROJ.max() + 300, ease_io(p))
    band = np.exp(-((PROJ - pos) / width) ** 2) * strength
    band = band * (0.35 + 0.65 * PAPER)
    return img + (255 - img) * band[..., None]

def zoom(img, sc, cx=W / 2, cy=H / 2):
    if abs(sc - 1) < 1e-4: return img
    M = np.float32([[sc, 0, cx * (1 - sc)], [0, sc, cy * (1 - sc)]])
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

# --------------- pages E & G ---------------
fGV = lambda s: font("GreatVibes", s)
TB = BROWN
def build_save_date():
    items = []
    T = 18.3
    items.append(Item(text_layer("Simpan Tarikh", fGV(132), TB), 540, 525, T + 0.2, 1.3, "wipe"))
    items.append(Item(recolour(elem_patch("div1"), TB), 540, 640, T + 0.9, 0.7, "center"))
    items.append(Item(text_layer("DISEMBER 2026", font("Cinzel500", 50), TB, tracking=10), 540, 730, T + 1.1, 0.8, "up"))
    days = ["AHD", "ISN", "SEL", "RAB", "KHA", "JUM", "SAB"]
    colx = [540 + (i - 3) * 90 for i in range(7)]
    for i, dname in enumerate(days):
        items.append(Item(text_layer(dname, font("Cinzel500", 26), ROSE if i == 0 else TB, tracking=2), colx[i], 820, T + 1.4 + i * 0.04, 0.5, "up"))
    import datetime
    first = datetime.date(2026, 12, 1)
    off = (first.weekday() + 1) % 7  # Sunday=0
    for dday in range(1, 32):
        idx = off + dday - 1
        r, c = divmod(idx, 7)
        col = ROSE if c == 0 else TB
        items.append(Item(text_layer(str(dday), font("Corm600", 44), col), colx[c], 900 + r * 78, T + 1.6 + r * 0.12 + c * 0.03, 0.5, "up"))
        if dday == 5:
            circ_pos = (colx[c], 900 + r * 78)
    items.append(Item(text_layer("SABTU  ·  5 DISEMBER 2026", font("Cinzel500", 34), TB, tracking=3), 540, 1340, T + 3.1, 0.7, "up"))
    items.append(Item(elem_patch("bow"), 540, 1430, T + 3.4, 0.6, "pop"))
    items.append(Item(text_layer("Tandakan kalendar anda", font("Parisienne", 52), TB), 540, 1515, T + 3.6, 1.0, "wipe"))
    return items, circ_pos, T
SD_ITEMS, CIRC, SD_T = build_save_date()

def draw_circle_mark(img, t):
    p = prog(t, SD_T + 2.4, 0.8)
    if p <= 0: return
    e = ease_io(p)
    pil = Image.new("RGBA", (220, 220), (0, 0, 0, 0))
    d = ImageDraw.Draw(pil)
    n = int(120 * e)
    pts = []
    for i in range(n + 1):
        th = -2.0 + 2 * math.pi * 1.12 * i / 120
        rr = 52 + 4 * math.sin(th * 1.5)
        pts.append((110 + rr * math.cos(th) * 1.05, 112 + rr * math.sin(th) * 0.92 - 6 * i / 120))
    if len(pts) > 1:
        d.line(pts, fill=ROSE + (255,), width=5, joint="curve")
    rgb, a = to_np_rgba(pil.filter(ImageFilter.GaussianBlur(0.7)))
    blend(img, rgb, a, int(CIRC[0] - 110), int(CIRC[1] - 104))
    # heart pop on top-right of circle
    hp = prog(t, SD_T + 3.0, 0.5)
    if hp > 0:
        sc = 0.2 + 0.8 * (ease_back(hp) if hp < 1 else 1)
        hs = HEARTS[0].resize((max(2, int(60 * sc)), max(2, int(60 * sc))))
        rgb, a = to_np_rgba(hs)
        blend(img, rgb, a, int(CIRC[0] - 50 - hs.width / 2), int(CIRC[1] - 50 - hs.height / 2), min(1, hp * 2))

def build_thanks():
    T = 24.2
    items = []
    items.append(Item(recolour(elem_patch("div1"), TB), 540, 520, T + 0.1, 0.7, "center"))
    items.append(Item(text_layer("Terima", fGV(190), TB), 520, 700, T + 0.3, 1.1, "wipe"))
    items.append(Item(text_layer("Kasih", fGV(190), TB), 580, 900, T + 0.9, 1.1, "wipe"))
    items.append(Item(text_layer("atas doa dan restu anda", font("Corm500i", 50), TB), 540, 1060, T + 1.6, 0.8, "up"))
    items.append(Item(recolour(elem_patch("div2"), TB), 540, 1160, T + 1.9, 0.6, "center"))
    items.append(Item(text_layer("ARIEN & AMIR", font("Cinzel500", 46), TB, tracking=8), 540, 1265, T + 2.1, 0.7, "track"))
    items.append(Item(text_layer("05 . 12 . 2026", font("Cinzel500", 34), ROSE, tracking=6), 540, 1335, T + 2.3, 0.7, "up"))
    items.append(Item(text_layer("Jumpa di hari bahagia", font("Parisienne", 56), TB), 540, 1450, T + 2.6, 1.0, "wipe"))
    items.append(Item(elem_patch("hline"), 540, 1535, T + 3.1, 0.5, "center"))
    return items, T
TY_ITEMS, TY_T = build_thanks()


import qrcode, urllib.parse
WA_NUM = "60189094773"
WA_TEXT = "Assalamualaikum Wahida, saya ingin RSVP untuk Majlis Pertunangan Arien & Amir (5 Disember 2026)."
WA_URL = "https://wa.me/" + WA_NUM + "?text=" + urllib.parse.quote(WA_TEXT)
def qr_patch(size=300):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=10, border=1)
    q.add_data(WA_URL); q.make(fit=True)
    m = np.array(q.get_matrix(), np.float32)
    m = cv2.resize(m, (size, size), interpolation=cv2.INTER_NEAREST)
    pad = 26
    fr = Image.new("RGBA", (size + 2 * pad, size + 2 * pad), (0, 0, 0, 0))
    ImageDraw.Draw(fr).rounded_rectangle([2, 2, size + 2 * pad - 3, size + 2 * pad - 3], 22, fill=(252, 244, 234, 255), outline=ROSE + (255,), width=3)
    rgb, a = to_np_rgba(fr)
    rgb = rgb.copy(); a = a.copy()
    sub = rgb[pad:pad + size, pad:pad + size]
    sub[m > 0.5] = np.array(BROWN, np.float32)
    return rgb, a

def build_details():
    T = 24.5
    it = []
    it.append(Item(text_layer("Butiran Majlis", fGV(124), TB), 540, 515, T + 0.2, 1.2, "wipe"))
    it.append(Item(recolour(elem_patch("div1"), TB), 540, 625, T + 0.8, 0.7, "center"))
    rows = [("TARIKH", ["Sabtu, 5 Disember 2026"], 720),
            ("MASA", ["10.00 pagi  –  3.00 petang"], 925),
            ("LOKASI", ["Kampung Sungai Lanchang", "Bagan Datuk, Perak"], 1130)]
    for i, (lab, vals, y) in enumerate(rows):
        t0 = T + 1.1 + i * 0.6
        it.append(Item(text_layer(lab, font("Cinzel500", 30), ROSE, tracking=8), 540, y, t0, 0.6, "track"))
        for j, v in enumerate(vals):
            it.append(Item(text_layer(v, font("Corm600", 50), TB), 540, y + 66 + j * 60, t0 + 0.15 + j * 0.1, 0.7, "up"))
        if i < 2:
            it.append(Item(elem_patch("hline"), 540, y + 66 + 60 * len(vals) + 20, t0 + 0.4, 0.5, "center"))
    it.append(Item(elem_patch("bow"), 540, 1375, T + 3.1, 0.6, "pop"))
    it.append(Item(text_layer("Kehadiran anda amat dihargai", font("Parisienne", 50), TB), 540, 1480, T + 3.4, 1.1, "wipe"))
    return it
DT_ITEMS = build_details()

def build_rsvp():
    T = 30.3
    it = []
    it.append(Item(text_layer("RSVP", fGV(170), TB), 540, 505, T + 0.2, 1.0, "wipe"))
    it.append(Item(text_layer("Sila sahkan kehadiran anda sebelum", font("Corm500i", 42), TB), 540, 628, T + 0.7, 0.7, "up"))
    it.append(Item(text_layer("3 DISEMBER 2026", font("Cinzel500", 44), ROSE, tracking=6), 540, 692, T + 0.9, 0.7, "track"))
    it.append(Item(recolour(elem_patch("div2"), TB), 540, 770, T + 1.1, 0.6, "center"))
    it.append(Item(qr_patch(290), 540, 975, T + 1.4, 0.7, "pop"))
    it.append(Item(text_layer("Imbas untuk RSVP melalui WhatsApp", font("Corm500i", 38), TB), 540, 1165, T + 1.9, 0.7, "up"))
    it.append(Item(elem_patch("hline"), 540, 1225, T + 2.2, 0.5, "center"))
    it.append(Item(text_layer("HUBUNGI", font("Cinzel500", 30), ROSE, tracking=8), 540, 1290, T + 2.4, 0.6, "track"))
    it.append(Item(text_layer("Wahida", fGV(96), TB), 540, 1375, T + 2.6, 0.9, "wipe"))
    it.append(Item(text_layer("018-909 4773", font("Cinzel500", 44), TB, tracking=4), 540, 1470, T + 3.0, 0.7, "up"))
    return it
RS_ITEMS = build_rsvp()

def page(items, t, base=None):
    img = blank.copy() if base is None else base
    for it in items: it.draw(img, t)
    return img

def save_date_face(t):
    img = page(SD_ITEMS, t); draw_circle_mark(img, t); return img

def thanks_face(t): return page(TY_ITEMS, t)
def details_face(t): return page(DT_ITEMS, t)
def rsvp_face(t): return page(RS_ITEMS, t)

def slide(a, b, p):
    img = np.empty((H, W, 3), np.float32)
    off = int(p * W)
    img[:, :W - off] = a[:, off:]
    img[:, W - off:] = b[:, :off]
    k = int(1 + 70 * math.sin(math.pi * p))
    return cv2.blur(img, (k, 1)) if k > 2 else img

# --------------- envelope ---------------
EW, EH = 880, 580
VDEPTH = 0.58
ENV_OUT = (198, 142, 136); ENV_SIDE = (190, 133, 128); ENV_BOT = (206, 152, 146)
ENV_BACK = (140, 86, 80); LINER = (240, 222, 208)

def grain(im, amt=7, seed=0):
    a = np.asarray(im).astype(np.float32)
    n = np.random.default_rng(seed).normal(0, amt, a.shape[:2])[..., None]
    a[..., :3] = np.clip(a[..., :3] + n, 0, 255)
    return Image.fromarray(a.astype(np.uint8), "RGBA")

def make_pocket():
    im = Image.new("RGBA", (EW, EH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    tip = (EW / 2, EH * VDEPTH)
    d.polygon([(0, 0), tip, (0, EH)], fill=ENV_SIDE + (255,))
    d.polygon([(EW, 0), tip, (EW, EH)], fill=ENV_SIDE + (255,))
    btip = (EW / 2, EH * 0.47)
    d.polygon([(0, EH), btip, (EW, EH)], fill=ENV_BOT + (255,))
    # fold shadows
    sh = Image.new("RGBA", (EW, EH), (0, 0, 0, 0))
    ds = ImageDraw.Draw(sh)
    ds.line([(0, EH), btip, (EW, EH)], fill=(90, 50, 45, 110), width=6)
    ds.line([(0, 0), tip, (EW, 0)], fill=(90, 50, 45, 90), width=6)
    sh = sh.filter(ImageFilter.GaussianBlur(5))
    im.alpha_composite(sh)
    d = ImageDraw.Draw(im)
    d.line([(0, EH), btip, (EW, EH)], fill=(225, 178, 170, 255), width=2)
    # label
    lab = text_layer("buka jemputan", font("Pinyon", 64), (120, 60, 52))
    im.alpha_composite(lab, (int(EW / 2 - lab.width / 2), int(EH * 0.70)))
    hp = heart_sprite((150, 80, 72), 40, outline=True)
    im.alpha_composite(hp, (int(EW / 2 - 20), int(EH * 0.70 + lab.height - 4)))
    im = grain(im, 5, 3)
    # clip to rounded rect
    m = Image.new("L", (EW, EH), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, EW - 1, EH - 1], 14, fill=255)
    im.putalpha(Image.fromarray(np.minimum(np.asarray(im.getchannel("A")), np.asarray(m))))
    return im

def make_back():
    im = Image.new("RGBA", (EW, EH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, EW - 1, EH - 1], 14, fill=ENV_BACK + (255,))
    # liner pattern on upper inner part
    lin = Image.new("RGBA", (EW, EH), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lin)
    dl.polygon([(18, 14), (EW - 18, 14), (EW / 2, EH * VDEPTH - 10)], fill=LINER + (255,))
    for yy in range(30, int(EH * .55), 34):
        for xx in range(20 + (yy // 34 % 2) * 17, EW, 34):
            dl.ellipse([xx - 3, yy - 3, xx + 3, yy + 3], fill=(222, 172, 165, 255))
    lm = Image.new("L", (EW, EH), 0)
    ImageDraw.Draw(lm).polygon([(18, 14), (EW - 18, 14), (EW / 2, EH * VDEPTH - 10)], fill=255)
    lin.putalpha(Image.fromarray(np.minimum(np.asarray(lin.getchannel("A")), np.asarray(lm))))
    im.alpha_composite(lin)
    # inner shadow
    sh = Image.new("RGBA", (EW, EH), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rectangle([0, 0, EW, 40], fill=(40, 20, 18, 110))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)))
    return grain(im, 4, 4)

POCKET = make_pocket(); BACK = make_back()
POCKET_RGB, POCKET_A = to_np_rgba(POCKET)
BACK_RGB, BACK_A = to_np_rgba(BACK)
SHADOW = Image.new("RGBA", (EW + 160, EH + 160), (0, 0, 0, 0))
ImageDraw.Draw(SHADOW).rounded_rectangle([86, 112, EW + 74, EH + 104], 20, fill=(30, 12, 10, 150))
SHADOW = SHADOW.filter(ImageFilter.GaussianBlur(18))
SH_RGB, SH_A = to_np_rgba(SHADOW)

FLAP_TIP = EH * 0.62
def flap_img(open_p):
    """open_p 0=closed(front) 1=fully open(behind). returns (rgba PIL, y_offset, front?)"""
    ty = FLAP_TIP * math.cos(math.pi * open_p)
    front = ty >= 0
    hgt = int(abs(ty)) + 4
    im = Image.new("RGBA", (EW, max(hgt, 6) + 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    shade = 0.75 + 0.25 * abs(math.cos(math.pi * open_p))
    if front:
        col = tuple(int(c * shade * 0.96) for c in ENV_OUT)
        d.polygon([(0, 0), (EW, 0), (EW / 2 + 26, hgt - 14), (EW / 2, hgt), (EW / 2 - 26, hgt - 14)], fill=col + (255,))
        d.line([(0, 0), (EW / 2 - 26, hgt - 14), (EW / 2, hgt), (EW / 2 + 26, hgt - 14), (EW, 0)], fill=(226, 182, 174, 255), width=2)
        return grain(im, 5, 5), 0, True
    col = tuple(int(c * shade) for c in LINER)
    d.polygon([(0, hgt), (EW, hgt), (EW / 2 + 26, 14), (EW / 2, 0), (EW / 2 - 26, 14)], fill=ENV_BACK + (255,))
    d.polygon([(18, hgt), (EW - 18, hgt), (EW / 2, 16)], fill=col + (255,))
    return im, -hgt, False

def draw_rgba_pil(dst, pil, x, y, alpha=1.0):
    rgb, a = to_np_rgba(pil); blend(dst, rgb, a, int(x), int(y), alpha)

def card_small(face, x, y, w, dst, clip_bottom=None):
    h = int(round(w * H / W))
    if w >= W - 1:
        im = face
    else:
        im = cv2.resize(face, (int(w), h), interpolation=cv2.INTER_AREA)
    a = np.ones(im.shape[:2], np.float32)
    # card shadow
    if w < W - 1:
        blend(dst, np.zeros((h + 40, int(w) + 40, 3), np.float32), CARD_SHADOW(int(w), h), int(x) - 20, int(y) - 6, 0.45)
    if clip_bottom is not None:
        cut = int(clip_bottom - y)
        if cut <= 0: return
        if cut < h: im = im[:cut]; a = a[:cut]
    blend(dst, im, a, int(x), int(y))

_shadow_cache = {}
def CARD_SHADOW(w, h):
    key = (w // 8, h // 8)
    if key not in _shadow_cache:
        m = np.zeros((h + 40, w + 40), np.float32); m[20:-20, 20:-20] = 1
        _shadow_cache[key] = cv2.GaussianBlur(m, (0, 0), 12)
    s = _shadow_cache[key]
    return cv2.resize(s, (w + 40, h + 40)) if s.shape != (h + 40, w + 40) else s

def envelope_scene(dst, cx, cy, flap_p, face=None, card_rect=None, seal_state=(1.0, 1.0)):
    ex, ey = int(cx - EW / 2), int(cy - EH / 2)
    blend(dst, SH_RGB, SH_A, ex - 80, ey - 80, 0.75)
    blend(dst, BACK_RGB, BACK_A, ex, ey)
    fim, fy, front = flap_img(flap_p)
    if not front:
        draw_rgba_pil(dst, fim, ex, ey + fy)
    if face is not None and card_rect is not None:
        x, y, w = card_rect
        card_small(face, x, y, w, dst, clip_bottom=ey + EH - 6)
    blend(dst, POCKET_RGB, POCKET_A, ex, ey)
    if front:
        # flap shadow
        draw_rgba_pil(dst, fim, ex, ey)
    sa, ssc = seal_state
    if sa > 0.01:
        tipy = ey + FLAP_TIP * math.cos(math.pi * flap_p) if front else None
        if tipy is not None:
            s = int(170 * 0.92 * ssc)
            sim = SEAL.resize((s, s), Image.LANCZOS)
            draw_rgba_pil(dst, sim, cx - s / 2, tipy - s / 2 - 8, sa)

# --------------- particles ---------------
rng = np.random.default_rng(42)
NP = 34
P_BIRTH = rng.uniform(-8, DUR, NP); P_LIFE = rng.uniform(6, 9.5, NP)
P_X = rng.uniform(-40, W + 40, NP); P_SW = rng.uniform(30, 110, NP); P_SF = rng.uniform(0.4, 1.1, NP)
P_ROT = rng.uniform(-120, 120, NP); P_SIZE = rng.uniform(46, 88, NP); P_SPR = rng.integers(0, len(PETALS), NP)
P_PH = rng.uniform(0, 6.28, NP)

NS = 22
S_X = rng.uniform(60, W - 60, NS); S_Y = rng.uniform(100, H - 100, NS)
S_PER = rng.uniform(1.6, 3.2, NS); S_PH = rng.uniform(0, 10, NS); S_SZ = rng.uniform(26, 60, NS)

NB = 26
B_X = rng.uniform(0, W, NB); B_Y = rng.uniform(0, H, NB); B_SP = rng.uniform(20, 70, NB)
B_SZ = rng.uniform(20, 70, NB); B_PH = rng.uniform(0, 6.28, NB)

NH = 10
H_BIRTH = rng.uniform(8, DUR, NH); H_X = rng.uniform(120, W - 120, NH); H_SPR = rng.integers(0, 3, NH)

def overlay(t, petal_amt, spark_amt, bokeh_amt, heart_amt):
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if bokeh_amt > 0:
        for i in range(NB):
            y = (B_Y[i] - B_SP[i] * t) % (H + 100) - 50
            x = B_X[i] + 25 * math.sin(t * 0.6 + B_PH[i])
            a = bokeh_amt * (0.5 + 0.5 * math.sin(t * 1.3 + B_PH[i]))
            s = int(B_SZ[i])
            b = BOKEH.resize((s, s))
            if a < 1: b.putalpha(b.getchannel("A").point(lambda v, a=a: int(v * a)))
            ov.alpha_composite(b, (int(x - s / 2), int(y - s / 2)))
    if petal_amt > 0:
        for i in range(NP):
            age = (t - P_BIRTH[i])
            if age < 0 or age > P_LIFE[i]: continue
            f = age / P_LIFE[i]
            y = -100 + (H + 200) * f
            x = P_X[i] + P_SW[i] * math.sin(age * P_SF[i] * 2 + P_PH[i])
            s = P_SIZE[i]
            flip = abs(math.cos(age * 1.7 + P_PH[i])) * 0.7 + 0.3
            sp = PETALS[P_SPR[i]].resize((max(2, int(s * flip)), max(2, int(s * 1.25))))
            sp = sp.rotate(P_ROT[i] * age + P_PH[i] * 50, expand=True, resample=Image.BICUBIC)
            if petal_amt < 1: sp.putalpha(sp.getchannel("A").point(lambda v: int(v * petal_amt)))
            ov.alpha_composite(sp, (int(x - sp.width / 2), int(y - sp.height / 2)))
    if heart_amt > 0:
        for i in range(NH):
            age = t - H_BIRTH[i]
            if age < 0 or age > 4.5: continue
            y = H * 0.92 - age * 330
            x = H_X[i] + 30 * math.sin(age * 2.2 + i)
            a = heart_amt * math.sin(math.pi * age / 4.5) * 0.85
            s = int(40 + 12 * math.sin(age * 4))
            hs = HEARTS[H_SPR[i]].resize((s, s))
            hs.putalpha(hs.getchannel("A").point(lambda v, a=a: int(v * a)))
            ov.alpha_composite(hs, (int(x - s / 2), int(y - s / 2)))
    if spark_amt > 0:
        for i in range(NS):
            ph = ((t + S_PH[i]) % S_PER[i]) / S_PER[i]
            k = math.sin(math.pi * ph) ** 3
            if k < 0.05: continue
            s = max(4, int(S_SZ[i] * k * 1.4))
            sp = SPARK.resize((s, s)).rotate(ph * 90)
            sp.putalpha(sp.getchannel("A").point(lambda v, a=k * spark_amt: int(v * a)))
            ov.alpha_composite(sp, (int(S_X[i] - s / 2), int(S_Y[i] - s / 2)))
    return ov

def burst(ov, t, t0, cx, cy, n=14, col_sprite=None):
    age = t - t0
    if age < 0 or age > 1.0: return
    e = ease_out(age / 1.0)
    for i in range(n):
        ang = 2 * math.pi * i / n + 0.3
        r = 30 + 230 * e * (0.7 + 0.3 * ((i * 7) % 5) / 4)
        s = max(4, int((40 if i % 2 else 26) * (1 - age)))
        spr = (col_sprite or (SPARK if i % 2 else SPARK_ROSE)).resize((s, s))
        a = 1 - age
        spr.putalpha(spr.getchannel("A").point(lambda v, a=a: int(v * a)))
        ov.alpha_composite(spr, (int(cx + r * math.cos(ang) - s / 2), int(cy + r * math.sin(ang) - s / 2)))

def comp(base, ov):
    a = np.asarray(ov).astype(np.float32)
    al = a[..., 3:4] / 255
    return base * (1 - al) + a[..., :3] * al

# --------------- intro text ---------------
I_ITEMS = [
    Item(text_layer("MAJLIS PERTUNANGAN", font("Cinzel500", 40), CREAM, tracking=9, shadow=(40, 15, 10)), 540, 760, 0.4, 0.9, "track"),
    Item(text_layer("Arien", fGV(190), CREAM, shadow=(40, 15, 10)), 520, 900, 0.7, 1.0, "wipe"),
    Item(text_layer("&", fGV(120), (238, 186, 178), shadow=(40, 15, 10)), 540, 1020, 1.1, 0.5, "pop"),
    Item(text_layer("Amir", fGV(190), CREAM, shadow=(40, 15, 10)), 560, 1120, 1.25, 1.0, "wipe"),
    Item(text_layer("05 . 12 . 2026", font("Cinzel500", 40), CREAM, tracking=8, shadow=(40, 15, 10)), 540, 1290, 1.6, 0.7, "up"),
]
HINT = Item(text_layer("ANDA DIJEMPUT", font("Cinzel500", 38), CREAM, tracking=10, shadow=(40, 15, 10)), 540, 700, 3.3, 0.7, "track")
END_ITEMS = [
    Item(text_layer("Jumpa di sana", fGV(130), CREAM, shadow=(40, 15, 10)), 540, 640, 30.9, 1.1, "wipe"),
    Item(text_layer("ARIEN & AMIR  ·  05.12.2026", font("Cinzel500", 32), (240, 205, 196), tracking=5, shadow=(40, 15, 10)), 540, 760, 31.3, 0.7, "up"),
]

ENV_CX, ENV_CY = 540, 1230
CARD_W_IN = 760
CARD_TOP_IN = ENV_CY - EH / 2 + 40
CARD_TOP_OUT = CARD_TOP_IN - 720

def frame(fi):
    t = fi / FPS
    petal = spark = bok = heart = 0.0
    ov_extra = []  # (kind, args)
    if t < 8.15:
        img = silk(t) * (1 - 0.3 * (1 - prog(t, 2.2, 0.8)))
        bok = 1.0; spark = 0.8
        # intro text
        fade = 1 - prog(t, 2.2, 0.5)
        if fade > 0:
            for it in I_ITEMS: it.draw(img, t, fade)
        if t >= 2.4:
            # envelope
            pin = ease_back(prog(t, 2.45, 0.95), 1.2)
            cy = lerp(H + EH, ENV_CY, pin)
            flap_p = ease_io(prog(t, 4.85, 0.8))
            seal_p = prog(t, 4.5, 0.4)
            seal = (1 - seal_p, 1 + 0.7 * ease_out(seal_p))
            face = blank
            rise = ease_io(prog(t, 5.6, 1.3))
            tr = ease_cubic(prog(t, 6.9, 1.25))
            cy = cy + 1300 * ease_in(prog(t, 6.9, 1.0)) if tr > 0 else cy
            ctop = lerp(CARD_TOP_IN, CARD_TOP_OUT, rise)
            if tr > 0:
                w = lerp(CARD_W_IN, W, tr); x = lerp(ENV_CX - CARD_W_IN / 2, 0, tr); y = lerp(CARD_TOP_OUT, 0, tr)
            else:
                w, x, y = CARD_W_IN, ENV_CX - CARD_W_IN / 2, ctop
            card_vis = t >= 5.0
            envelope_scene(img, ENV_CX, cy, flap_p, face if card_vis else None, (x, y, w), seal)
            HINT.draw(img, t, 1 - prog(t, 4.6, 0.4))
        ovl = overlay(t, prog(t, 6.6, 1.2), spark, bok * (1 - prog(t, 7.0, 1.0)), 0)
        # pulse rings on seal
        if 3.5 <= t < 4.6:
            d = ImageDraw.Draw(ovl)
            sy = ENV_CY - EH / 2 + FLAP_TIP - 8
            for k in range(2):
                ph = ((t - 3.5) / 0.55 + k * 0.5) % 1
                r = 85 + 70 * ph
                d.ellipse([540 - r, sy - r, 540 + r, sy + r], outline=CREAM + (int(220 * (1 - ph)),), width=4)
        burst(ovl, t, 4.55, 540, ENV_CY - EH / 2 + FLAP_TIP - 8)
        img = comp(img, ovl)
    elif t < 17.6:
        face = card_face(t)
        face = light_sweep(face, prog(t, 14.9, 1.2))
        if t > 16.2:
            face = light_sweep(face, prog(t, 16.2, 1.3), 0.18, 160)
        img = zoom(face, 1 + 0.035 * ease_io(prog(t, 8.15, 9.45)))
        ovl = overlay(t, 1, 0.9, 0, 1 if t > 12 else 0)
        burst(ovl, t, 11.0, 540, 900, 16)
        img = comp(img, ovl)
    elif t < 18.3:
        p = ease_cubic(prog(t, 17.6, 0.7))
        a = zoom(card.copy(), 1.035)
        b = save_date_face(t)
        img = np.zeros((H, W, 3), np.float32)
        off = int(p * W)
        img[:, :W - off] = a[:, off:]
        img[:, W - off:] = b[:, :off]
        sp = math.sin(math.pi * p)
        k = int(1 + 70 * sp)
        if k > 2: img = cv2.blur(img, (k, 1))
        img = comp(img, overlay(t, 1, 0.9, 0, 1))
    elif t < 24.5:
        img = zoom(save_date_face(t), 1 + 0.03 * ease_io(prog(t, 18.3, 6.2)))
        if t >= 23.8:
            img = slide(img, details_face(t), ease_cubic(prog(t, 23.8, 0.7)))
        img = comp(img, overlay(t, 1, 0.9, 0, 1))
    elif t < 30.3:
        img = zoom(details_face(t), 1 + 0.03 * ease_io(prog(t, 24.5, 5.8)))
        if t >= 29.6:
            img = slide(img, rsvp_face(t), ease_cubic(prog(t, 29.6, 0.7)))
        img = comp(img, overlay(t, 1, 0.9, 0, 1))
    elif t < 36.2:
        img = zoom(rsvp_face(t), 1 + 0.03 * ease_io(prog(t, 30.3, 5.9)))
        img = light_sweep(img, prog(t, 34.2, 1.1), 0.16, 140)
        if t >= 35.6:
            p = ease_io(prog(t, 35.6, 0.6))
            b = thanks_face(t - SHIFT)
            img = img * (1 - p) + b * p
            img = img + (255 - img) * (0.35 * math.sin(math.pi * p))
        img = comp(img, overlay(t, 1, 0.9, 0, 1))
    elif t - SHIFT < 28.0:
        u = t - SHIFT
        img = zoom(thanks_face(u), 1 + 0.03 * ease_io(prog(u, 24.4, 3.6)))
        img = light_sweep(img, prog(u, 27.0, 1.0), 0.18, 140)
        img = comp(img, overlay(t, 1, 0.9, 0, 1))
    else:
        t_real = t; t = t - SHIFT
        img = silk(t) * (1 - 0.28 * prog(t, 30.4, 0.8))
        # closing: card back into envelope
        face = thanks_face(t)
        tr = 1 - ease_cubic(prog(t, 28.0, 1.25))
        env_in = 1 - ease_out(prog(t, 28.2, 1.05))
        cy = ENV_CY + 1300 * env_in
        sink = ease_io(prog(t, 29.25, 1.0))
        if tr > 0:
            w = lerp(CARD_W_IN, W, tr); x = lerp(ENV_CX - CARD_W_IN / 2, 0, tr); y = lerp(CARD_TOP_OUT, 0, tr)
        else:
            w, x, y = CARD_W_IN, ENV_CX - CARD_W_IN / 2, lerp(CARD_TOP_OUT, CARD_TOP_IN, sink)
        flap_p = 1 - ease_io(prog(t, 30.2, 0.55))
        sp = prog(t, 30.65, 0.3)
        seal = (min(1, sp * 2), 1 + 0.9 * (1 - ease_out(sp))) if sp > 0 else (0, 1)
        shake = 6 * math.sin((t - 30.95) * 60) * max(0, 1 - (t - 30.95) / 0.25) if t > 30.95 else 0
        envelope_scene(img, ENV_CX, cy + shake, flap_p, face if sink < 1 else None, (x, y, w), seal)
        for it in END_ITEMS: it.draw(img, t)
        ovl = overlay(t_real, 1 - prog(t, 29.0, 1.5), 0.9, prog(t, 29.0, 1.0), 0)
        burst(ovl, t, 30.95, 540, ENV_CY - EH / 2 + FLAP_TIP - 8, 16)
        img = comp(img, ovl)
        t = t_real
    # global fades
    if t < 0.6: img = img * ease_io(t / 0.6)
    if t > DUR - 1.2: img = img * (1 - ease_io(prog(t, DUR - 1.2, 1.2)))
    return np.clip(img, 0, 255).astype(np.uint8)

if __name__ == "__main__":
    import multiprocessing as mp
    mode = sys.argv[1] if len(sys.argv) > 1 else "video"
    if mode == "stills":
        for tt in [float(x) for x in sys.argv[2].split(",")]:
            Image.fromarray(frame(int(tt * FPS))).resize((540, 960)).save(f"still_{tt:05.2f}.png")
        sys.exit()
    n = int(DUR * FPS)
    out = sys.argv[2]
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", f"{S}/sound.mp3", "-map", "0:v", "-map", "1:a",
                           "-af", f"afade=t=in:d=0.4,afade=t=out:st={DUR-2.5}:d=2.5", "-t", str(DUR),
                           "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    with mp.Pool(4) as pool:
        for i, fr in enumerate(pool.imap(frame, range(n), chunksize=3)):
            ff.stdin.write(fr.tobytes())
            if i % 90 == 0: print("frame", i, "/", n, flush=True)
    ff.stdin.close(); ff.wait()
    print("done", ff.returncode)
