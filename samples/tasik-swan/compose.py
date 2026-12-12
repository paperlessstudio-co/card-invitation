"""Animate the Tasik Swan layers into a 1080x1920 invitation video.

Run render_layers.js first (writes build/*.png), then music.py, then:
    python3 compose.py build out/tasik-swan-invitation.mp4
Add --preview T to write a single frame at T seconds instead of the video,
or --card to write the still, settled static card (PNG) instead.
"""
import math, random, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

W, H, FPS, DUR = 1080, 1920, 30, 28.0
BUILD = sys.argv[1]
OUT = sys.argv[2]
PREVIEW = float(sys.argv[sys.argv.index('--preview') + 1]) if '--preview' in sys.argv else None
CARD = '--card' in sys.argv
IVORY = (248, 244, 236)
random.seed(4)


def ease(x):  # easeInOutCubic
    x = min(1, max(0, x))
    return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2


def ease_out(x):
    x = min(1, max(0, x))
    return 1 - (1 - x) ** 3


def prog(t, a, b):
    return min(1, max(0, (t - a) / (b - a)))


class Layer:
    """A layer cropped to its content, remembering where it sits on the canvas."""
    def __init__(self, name, pad=60):
        im = Image.open(f'{BUILD}/{name}.png').convert('RGBA')
        x0, y0, x1, y1 = im.getchannel('A').getbbox()
        x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
        x1, y1 = min(W, x1 + pad), min(H, y1 + pad)
        self.im, self.x, self.y = im.crop((x0, y0, x1, y1)), x0, y0

    def draw(self, frame, dx=0, dy=0, angle=0, pivot=None, sx=1.0, anchor_x=None, alpha=1.0):
        im, x, y = self.im, self.x, self.y
        if sx != 1.0:  # horizontal stretch anchored at a canvas x (curtain gather)
            nw = max(1, int(im.width * sx))
            im = im.resize((nw, im.height), Image.BICUBIC)
            x = int(anchor_x + (x - anchor_x) * sx)
        if angle:
            px, py = pivot
            im = im.rotate(angle, resample=Image.BICUBIC, center=(px - x, py - y))
        if alpha < 1:
            a = im.getchannel('A').point(lambda v: int(v * alpha))
            im = im.copy(); im.putalpha(a)
        frame.alpha_composite_clip(im, int(round(x + dx)), int(round(y + dy)))


class Frame:
    def __init__(self):
        self.im = Image.new('RGBA', (W, H), IVORY + (255,))

    def alpha_composite_clip(self, im, x, y):
        # PIL alpha_composite needs the source inside the canvas: clip it
        sx0, sy0 = max(0, -x), max(0, -y)
        dx0, dy0 = max(0, x), max(0, y)
        w = min(im.width - sx0, W - dx0); h = min(im.height - sy0, H - dy0)
        if w <= 0 or h <= 0:
            return
        if sx0 or sy0 or w != im.width or h != im.height:
            im = im.crop((sx0, sy0, sx0 + w, sy0 + h))
        self.im.alpha_composite(im, (dx0, dy0))


# ---------------------------------------------------------------- load
names = ['sky', 'clouds', 'forest', 'lake', 'glow', 'drapeBackL', 'drapeBackR', 'chandelier',
         'drapeFrontL', 'drapeFrontR', 'swanL', 'swanR', 'pads', 'floraL', 'floraR', 'floraC']
Ly = {n: Layer('layer-' + n) for n in names}
Ly['clouds'] = Layer('layer-clouds', pad=0)
TX = {p: Layer('text-' + p, pad=10) for p in ['card', 'p1', 'p2', 'p3', 'p4']}
paper = np.asarray(Image.open(f'{BUILD}/paper.png').convert('L'), dtype=np.float32)[..., None] / 255.0
PAPER = 1 - .32 + .32 * paper  # multiply blend at 32 %

# ---------------------------------------------------------------- sprites
def petal_sprite(col, size):
    big = Image.new('RGBA', (size * 4, size * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    d.ellipse((size * .6, size * 1.2, size * 3.4, size * 2.8), fill=col + (235,))
    d.ellipse((size * 1.0, size * 1.5, size * 2.6, size * 2.3), fill=tuple(min(255, c + 18) for c in col) + (200,))
    d.arc((size * .6, size * 1.2, size * 3.4, size * 2.8), 200, 340, fill=(140, 70, 80, 120), width=2)
    return big.resize((size, size), Image.LANCZOS)


def star_sprite(size):
    big = Image.new('RGBA', (size * 4, size * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    c, r, w = size * 2, size * 1.9, size * .22
    d.polygon([(c, c - r), (c + w, c - w), (c + r, c), (c + w, c + w), (c, c + r), (c - w, c + w), (c - r, c), (c - w, c - w)],
              fill=(255, 255, 255, 255))
    glow = big.filter(ImageFilter.GaussianBlur(size * .5))
    out = Image.alpha_composite(glow, big)
    return out.resize((size, size), Image.LANCZOS)


PETAL_COLS = [(242, 198, 207), (236, 176, 190), (250, 236, 238), (225, 146, 166)]
petals = []
for i in range(18):
    petals.append(dict(
        spr=petal_sprite(random.choice(PETAL_COLS), random.randint(22, 34)),
        x=random.uniform(-80, W), y=random.uniform(-H, 0), vy=random.uniform(55, 95), vx=random.uniform(10, 30),
        sway=random.uniform(18, 40), per=random.uniform(2.5, 4.5), ph=random.uniform(0, 6.3),
        rot=random.uniform(0, 360), vr=random.uniform(-60, 60)))
STAR = {s: star_sprite(s) for s in (18, 26, 36)}
stars = []
for i in range(26):
    # around the chandelier crystals and scattered in the open sky
    if i < 10:
        x, y = 540 + random.uniform(-150, 150), random.uniform(160, 470)
    else:
        x, y = random.uniform(260, 820), random.uniform(500, 1300)
    stars.append(dict(x=x, y=y, s=random.choice(list(STAR)), per=random.uniform(1.6, 3.2), ph=random.uniform(0, 6.3)))

TEXT_TIMES = {'p1': (2.4, 3.9, 8.6, 9.3), 'p2': (9.4, 10.8, 15.2, 15.9),
              'p3': (16.0, 17.4, 21.8, 22.5), 'p4': (22.6, 24.0, 99, 99)}


def draw_text(frame, t):
    for p, (a, b, c, d) in TEXT_TIMES.items():
        if t < a or t > d:
            continue
        L = TX[p]
        im = L.im
        rise = 0
        if t < b:  # soft top-to-bottom ink reveal
            k = ease(prog(t, a, b))
            soft = 260
            front = -soft + k * (im.height + 2 * soft)
            ys = np.arange(im.height, dtype=np.float32)
            m = np.clip((front - ys) / soft, 0, 1)
            mask = Image.fromarray((m * 255).astype(np.uint8)[:, None]).resize((im.width, im.height))
            im = im.copy(); im.putalpha(ImageChops.multiply(im.getchannel('A'), mask))
            rise = 16 * (1 - ease_out(prog(t, a, b)))
        elif t > c:  # fade out
            k = 1 - ease(prog(t, c, d))
            im = im.copy(); im.putalpha(im.getchannel('A').point(lambda v: int(v * k)))
        frame.alpha_composite_clip(im, L.x, int(L.y + rise))


# ---------------------------------------------------------------- frosted text panel
# An arched window of frosted glass behind the words: the scene behind it is blurred and
# washed with ivory, and the edge is feathered so it melts into the painting.
PX0, PY0, PX1, PY1 = 150, 455, 930, 1325          # panel box on the canvas
PAD = 70                                           # room for the feathered edge
BOX = (PX0 - PAD, PY0 - PAD, PX1 + PAD, PY1 + PAD)


bw, bh = BOX[2] - BOX[0], BOX[3] - BOX[1]
_m = Image.new('L', (bw, bh), 0)
_d = ImageDraw.Draw(_m)
x0, y0, x1, y1 = PX0 - BOX[0], PY0 - BOX[1], PX1 - BOX[0], PY1 - BOX[1]
ah = (x1 - x0) * .62 * .5                          # arch rise
_d.ellipse((x0, y0, x1, y0 + 2 * ah), fill=255)
_d.rounded_rectangle((x0, y0 + ah, x1, y1), radius=46, fill=255)
PANEL_MASK = _m.filter(ImageFilter.GaussianBlur(26))
# thin double gold hairline just inside the panel
_line = Image.new('RGBA', (bw, bh), (0, 0, 0, 0))
_ld = ImageDraw.Draw(_line)
for inset, a in ((30, 150), (40, 80)):
    ix0, iy0, ix1, iy1 = x0 + inset, y0 + inset, x1 - inset, y1 - inset
    iah = ah - inset * .55
    _ld.arc((ix0, iy0, ix1, iy0 + 2 * iah), 180, 360, fill=(160, 124, 62, a), width=2)
    _ld.line((ix0, iy0 + iah, ix0, iy1 - 30), fill=(160, 124, 62, a), width=2)
    _ld.line((ix1, iy0 + iah, ix1, iy1 - 30), fill=(160, 124, 62, a), width=2)
    _ld.arc((ix0, iy1 - 60, ix0 + 60, iy1), 90, 180, fill=(160, 124, 62, a), width=2)
    _ld.arc((ix1 - 60, iy1 - 60, ix1, iy1), 0, 90, fill=(160, 124, 62, a), width=2)
    _ld.line((ix0 + 30, iy1, ix1 - 30, iy1), fill=(160, 124, 62, a), width=2)
PANEL_LINE = _line.filter(ImageFilter.GaussianBlur(.6))
IVORY_TILE = Image.new('RGBA', (bw, bh), (251, 248, 242, 255))


def frosted_panel(frame, k):
    if k <= 0:
        return
    region = frame.im.crop(BOX)
    frost = region.filter(ImageFilter.GaussianBlur(22))
    frost = Image.blend(frost, IVORY_TILE, .62)       # milky glass
    mask = PANEL_MASK.point(lambda v: int(v * .94 * k))
    region.paste(frost, (0, 0), mask)
    line = PANEL_LINE
    if k < 1:
        line = line.copy(); line.putalpha(line.getchannel('A').point(lambda v: int(v * k)))
    region.alpha_composite(line)
    frame.im.paste(region, BOX[:2])


def ripples(frame, t):
    ov = Image.new('RGBA', (760, 120), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for cx, off in ((440 - 160, 0.0), (640 - 160, 1.2)):
        for k in range(3):
            age = ((t + off + k * 0.8) % 2.4) / 2.4
            rx, ry = 40 + 190 * age, 6 + 22 * age
            a = int(150 * (1 - age) ** 1.5)
            d.ellipse((cx - rx, 50 - ry, cx + rx, 50 + ry), outline=(250, 252, 255, a), width=3)
    frame.alpha_composite_clip(ov.filter(ImageFilter.GaussianBlur(1.2)), 160, 1680)


def render(t, card=False):
    m = 0.0 if card else 1.0                      # motion amount: the static card is the settled pose
    fr = Frame()
    opening = 1.0 if card else ease(prog(t, 0.5, 3.6))   # curtains part
    Ly['sky'].draw(fr)
    Ly['clouds'].draw(fr, dx=-7 * t * m)
    for s in stars[10:]:
        k = max(0, math.sin(2 * math.pi * t / s['per'] + s['ph'])) ** 4 * prog(t, 2.5, 4) * m
        if k > .02:
            spr = STAR[s['s']].copy(); spr.putalpha(spr.getchannel('A').point(lambda v: int(v * k)))
            fr.alpha_composite_clip(spr, int(s['x']), int(s['y']))
    Ly['forest'].draw(fr)
    Ly['lake'].draw(fr)
    if not card:
        ripples(fr, t)
    Ly['glow'].draw(fr)
    # back drapes gather open from nearly closed
    sb = 1 + 0.55 * (1 - opening)
    Ly['drapeBackL'].draw(fr, sx=sb, anchor_x=0)
    Ly['drapeBackR'].draw(fr, sx=sb, anchor_x=W)
    # chandelier: a bigger swing as the curtains open, then a slow settle
    sw = (3.2 * math.exp(-t / 3.0) + 0.9) * math.sin(2 * math.pi * t / 3.8) * m
    Ly['chandelier'].draw(fr, angle=sw, pivot=(540, 0))
    for s in stars[:10]:
        k = max(0, math.sin(2 * math.pi * t / s['per'] + s['ph'])) ** 4 * m
        if k > .02:
            # follow the chandelier swing
            a = math.radians(-sw)
            x = 540 + (s['x'] - 540) * math.cos(a) - s['y'] * math.sin(a)
            y = (s['x'] - 540) * math.sin(a) + s['y'] * math.cos(a)
            spr = STAR[s['s']].copy(); spr.putalpha(spr.getchannel('A').point(lambda v: int(v * k)))
            fr.alpha_composite_clip(spr, int(x - s['s'] / 2), int(y - s['s'] / 2))
    sf = 1 + 0.95 * (1 - opening)
    Ly['drapeFrontL'].draw(fr, sx=sf, anchor_x=0)
    Ly['drapeFrontR'].draw(fr, sx=sf, anchor_x=W)
    # drifting petals (behind the frosted glass, so they never cover a word)
    pk = prog(t, 2.0, 3.5) * m
    if pk > 0:
        for p in petals:
            y = (p['y'] + p['vy'] * t) % (H + 200) - 100
            x = (p['x'] + p['vx'] * t + p['sway'] * math.sin(2 * math.pi * t / p['per'] + p['ph'])) % (W + 120) - 60
            spr = p['spr'].rotate(p['rot'] + p['vr'] * t, resample=Image.BICUBIC, expand=True)
            if pk < 1:
                spr.putalpha(spr.getchannel('A').point(lambda v: int(v * pk)))
            fr.alpha_composite_clip(spr, int(x), int(y))
    frosted_panel(fr, 1.0 if card else ease(prog(t, 1.6, 2.9)))
    if card:
        fr.alpha_composite_clip(TX['card'].im, TX['card'].x, TX['card'].y)
    else:
        draw_text(fr, t)
    # swans glide in a touch and bob
    glide = 70 * (1 - ease_out(prog(t, 0.8, 4.5))) * m
    for n, ph, sgn, px in (('swanL', 0.0, -1, 344), ('swanR', 1.1, 1, 736)):
        bob = math.sin(2 * math.pi * t / 3.4 + ph)
        Ly[n].draw(fr, dx=sgn * glide, dy=4 * bob * m, angle=0.7 * math.sin(2 * math.pi * t / 3.4 + ph + .7) * m, pivot=(px, 1712))
    Ly['pads'].draw(fr, dy=2 * math.sin(2 * math.pi * t / 4.0) * m)
    Ly['floraL'].draw(fr, angle=0.6 * math.sin(2 * math.pi * t / 4.6) * m, pivot=(120, 1920))
    Ly['floraR'].draw(fr, angle=0.6 * math.sin(2 * math.pi * t / 4.6 + 1.5) * m, pivot=(960, 1920))
    Ly['floraC'].draw(fr, dy=2.5 * math.sin(2 * math.pi * t / 4.0 + .4) * m)
    # paper grain over everything, then camera + fades
    rgb = np.asarray(fr.im.convert('RGB'), dtype=np.float32) * PAPER
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    z = 1 + 0.07 * (1 - ease(prog(t, 0, 4.0))) * m   # slow dolly out
    if z > 1.0005:
        cw, ch = W / z, H / z
        x0, y0 = (W - cw) / 2, (H - ch) * 0.35
        img = img.resize((W, H), Image.BICUBIC, box=(x0, y0, x0 + cw, y0 + ch))
    fade = 1.0 if card else prog(t, 0, 0.9)
    if fade < 1:
        img = Image.blend(Image.new('RGB', (W, H), IVORY), img, ease(fade))
    return img


if CARD:
    render(30, card=True).save(OUT)
    sys.exit()
if PREVIEW is not None:
    render(PREVIEW).save(OUT)
    sys.exit()

ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                       '-r', str(FPS), '-i', '-', '-i', f'{BUILD}/music.wav',
                       '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p',
                       '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', OUT],
                      stdin=subprocess.PIPE)
n = int(DUR * FPS)
for i in range(n):
    ff.stdin.write(render(i / FPS).tobytes())
    if i % 60 == 0:
        print(f'frame {i}/{n}', flush=True)
ff.stdin.close()
ff.wait()
print('done', OUT)
