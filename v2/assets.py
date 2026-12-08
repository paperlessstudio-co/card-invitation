# Procedural photo-real textures: cotton paper, linen, leaf shadows.
import numpy as np, math, random, sys, os
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex')
rs = np.random.default_rng(7); random.seed(7)

def vnoise(h, w, cell):
    gh, gw = max(2, h // cell + 2), max(2, w // cell + 2)
    g = Image.fromarray((rs.random((gh, gw)) * 255).astype(np.uint8))
    return np.asarray(g.resize((w + cell * 2, h + cell * 2), Image.BICUBIC), dtype=np.float32)[cell:cell + h, cell:cell + w] / 255.0

def paper(w, h, name):
    n = .5 * vnoise(h, w, 420) + .3 * vnoise(h, w, 110) + .2 * vnoise(h, w, 28)
    n = (n - n.mean()) / (n.std() + 1e-6)
    grain = np.asarray(Image.fromarray(((rs.normal(0, 1, (h, w)) * 40) + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6)), np.float32) / 255 - .5
    L = 1 - .01 * (n + 2) - .11 * grain
    fib = Image.new('L', (w, h), 128); d = ImageDraw.Draw(fib)
    for _ in range(int(w * h / 260)):
        x, y = random.uniform(0, w), random.uniform(0, h); a = random.uniform(0, math.pi * 2)
        L_ = random.uniform(6, 38) * (w / 1080); pts = [(x, y)]
        for k in range(6):
            a += random.uniform(-.5, .5); x += math.cos(a) * L_ / 6; y += math.sin(a) * L_ / 6; pts.append((x, y))
        d.line(pts, fill=random.choice([100, 110, 150, 160, 165]), width=1)
    for _ in range(int(w * h / 9000)):  # inclusions
        x, y = random.uniform(0, w), random.uniform(0, h); r = random.uniform(.6, 1.6)
        d.ellipse([x - r, y - r, x + r, y + r], fill=random.choice([90, 105, 170]))
    fib = np.asarray(fib.filter(ImageFilter.GaussianBlur(.55)), np.float32) / 255 - .5
    L = L + fib * .3
    Image.fromarray((L.clip(0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, name))

def linen(w, h, name):
    s = w / 1080
    rows = rs.normal(0, 1, h); cols = rs.normal(0, 1, w)
    rows = np.convolve(rows, np.ones(3) / 3, 'same'); cols = np.convolve(cols, np.ones(3) / 3, 'same')
    yy = np.arange(h)[:, None]; xx = np.arange(w)[None, :]
    per = 4.2 * s
    weave = .5 + .5 * np.sin(yy * 2 * np.pi / per) * np.sin(xx * 2 * np.pi / per)
    slub = np.repeat(rs.random((h // 3 + 1, 1)) > .97, 3, 0)[:h] * .25
    modr = vnoise(h, w, int(60 * s)); modc = vnoise(h, w, int(60 * s))
    L = .5 + .07 * rows[:, None] * (modr * 2) + .07 * cols[None, :] * (modc * 2) + .2 * (weave - .5) + slub * vnoise(h, w, int(40 * s)) - .12 * (vnoise(h, w, 300) - .5)
    L += rs.normal(0, .05, (h, w))
    L = (L - L.min()) / (L.max() - L.min())
    img = Image.fromarray((235 + (L - .5) * 50).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.5 * s))
    img.save(os.path.join(OUT, name))

def shadows(w, h, name, seed):
    R = random.Random(seed)
    near = Image.new('L', (w, h), 0); far = Image.new('L', (w, h), 0)
    s = w / 1400
    def branch(img, x, y, ang, length, leafL):
        d = ImageDraw.Draw(img); px, py = x, y; steps = 26
        for i in range(steps):
            ang += R.uniform(-.06, .06)
            nx, ny = px + math.cos(ang) * length / steps, py + math.sin(ang) * length / steps
            d.line([(px, py), (nx, ny)], fill=255, width=int(5 * s) + 1)
            if i > 2 and i % 2 == 0:
                for side in (-1, 1):
                    la = ang + side * R.uniform(.45, .9); ll = leafL * R.uniform(.7, 1.15) * (1.05 - i / steps * .3); lw = ll * .2
                    cx, cy = px + math.cos(la) * ll * .55, py + math.sin(la) * ll * .55
                    pts = []
                    for k in range(24):
                        tt = k / 24 * 2 * math.pi
                        ex, ey = math.cos(tt) * ll / 2, math.sin(tt) * lw / 2 * (1 - .3 * math.cos(tt))
                        pts.append((cx + ex * math.cos(la) - ey * math.sin(la), cy + ex * math.sin(la) + ey * math.cos(la)))
                    d.polygon(pts, fill=255)
            px, py = nx, ny
    branch(far, w * 1.05, h * .02, math.radians(150), 1300 * s, 230 * s)
    branch(far, -w * .05, h * .5, math.radians(-30), 1100 * s, 210 * s)
    branch(far, w * .55, -h * .03, math.radians(100), 900 * s, 200 * s)
    branch(near, w * 1.02, h * .4, math.radians(200), 900 * s, 250 * s)
    branch(near, -w * .02, h * .08, math.radians(35), 800 * s, 230 * s)
    branch(near, w * 1.0, h * .85, math.radians(215), 700 * s, 220 * s)
    m = np.maximum(np.asarray(far.filter(ImageFilter.GaussianBlur(30 * s)), np.float32) * .7,
                   np.asarray(near.filter(ImageFilter.GaussianBlur(11 * s)), np.float32))
    a = (m / 255 * 95).clip(0, 255).astype(np.uint8)
    rgba = np.zeros((h, w, 4), np.uint8); rgba[..., 0] = 58; rgba[..., 1] = 44; rgba[..., 2] = 30; rgba[..., 3] = a
    Image.fromarray(rgba).save(os.path.join(OUT, name))

paper(1080, 1920, 'paper.png'); paper(2160, 2700, 'paper_s.png')
linen(1080, 1920, 'linen.png'); linen(2160, 2700, 'linen_s.png')
shadows(1400, 2400, 'shadow.png', 3); shadows(2160, 2700, 'shadow_s.png', 5)
print('ok')
