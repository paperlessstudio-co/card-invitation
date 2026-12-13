"""Cut every W04 video art layer out of the template preview. Outputs plates/*.png + plates/manifest.json
(coordinates are in the template's 720x1280 frame space)."""
import json
from scipy import ndimage as ndi
from extract_common import *
man = {}

def fix_colour(C, F, a):
    return np.where((a > 0.97)[..., None], F, C)

def clean_alpha(a, keep_box=None, min_area=400, fill=True, close=5):
    m = a > 0.35
    if keep_box:
        x0, y0, x1, y1 = keep_box; kb = np.zeros_like(m); kb[y0:y1, x0:x1] = True; m &= kb
    if close:
        m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((close, close), np.uint8)) > 0
    if fill:
        m = ndi.binary_fill_holes(m)
    lab, n = ndi.label(m)
    if n:
        sizes = ndi.sum(m, lab, range(1, n + 1))
        m = np.isin(lab, 1 + np.nonzero(sizes >= min_area)[0])
    # final alpha: solid inside the cleaned mask, soft edge from the original matte
    soft = cv2.dilate(m.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    core = cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    out = np.where(core, 1.0, np.where(soft, a, 0.0))
    return out.astype(np.float32)

# ---------- 1. couple arch (scene 3) ----------
F = frame(17.5); B, d = register_bg(F); C, a = matte(F, B, d)
a = clean_alpha(a, keep_box=(0, 120, 720, 948), min_area=300)
man['couple'] = save_rgba('couple.png', fix_colour(C, F, a), a)

# ---------- 2. date arch (scene 5) ----------
F = frame(27.8); B, d = register_bg(F); C, a = matte(F, B, d, 14, 40)
arch_a = clean_alpha(a, keep_box=(20, 150, 700, 1220), min_area=5000)
Fl = frame(32.5)
# ornament may still be drawing at 27.8: take ornament band from 32.5 (no text there)
C2 = C.copy(); band = slice(190, 262)
C2[band] = Fl[band]
C2 = fix_colour(C2, np.where(np.arange(1280)[:, None, None] < 262, Fl, F) if False else C2, arch_a)
man['arch'] = save_rgba('arch.png', C2, arch_a)
archmask = arch_a > 0.5
# arch flowers: diff of 32.5 against (arch plate over bg)
B2, d2 = register_bg(Fl)
R = np.where(archmask[..., None], C2, B2)
dd = np.abs(cv2.GaussianBlur(Fl, (0, 0), 1.0) - cv2.GaussianBlur(R, (0, 0), 1.0)).max(2)
Cf, af = matte(Fl, R, dd, 18, 50)
afl = np.zeros_like(af)
for box in [(0, 1050, 260, 1236), (460, 1050, 720, 1236)]:
    afl = np.maximum(afl, clean_alpha(af, keep_box=box, min_area=60, close=3))
man['arch_flowers'] = save_rgba('arch_flowers.png', Cf, afl)

# ---------- 3. circle + wreath (scene 7) ----------
F = frame(37.6)
mk = np.zeros((1280, 720), np.uint8); mk[:250, :] = 255; mk[:980, :50] = 255; mk[:980, 670:] = 255
B, d = register_bg(F, mk); C, a = matte(F, B, d)
wa = clean_alpha(a, keep_box=(0, 280, 720, 900), min_area=150)
C = fix_colour(C, F, wa)
# find the cream disc
cream = (gray(F) > 205) & (wa > 0.9)
lab, n = ndi.label(cream); sizes = ndi.sum(cream, lab, range(1, n + 1)); disc = lab == (1 + np.argmax(sizes))
ys, xs = np.nonzero(disc); cx, cy = xs.mean(), ys.mean(); r = np.sqrt(disc.sum() / np.pi)
man['wreath_disc'] = dict(cx=float(cx), cy=float(cy), r=float(r))
# repaint the disc interior (monogram + date) with a smooth cream radial fill sampled at the rim
yy, xx = np.mgrid[0:1280, 0:720]; rr = np.hypot(xx - cx, yy - cy)
ring = (rr > r * 0.80) & (rr < r * 0.88) & disc
Cw = C.copy()
inner = rr < r * 0.86
lowpass = np.broadcast_to(np.median(F[ring], axis=0), F.shape).astype(np.float32)
fade = smooth(rr, r * 0.80, r * 0.86)[..., None]
Cw = np.where(inner[..., None], lowpass * (1 - fade) + C * fade, C)
man['wreath'] = save_rgba('wreath.png', Cw, wa)

# ---------- 4. doa band (scene 7, generic text kept) ----------
F = frame(39.5)
rows = gray(F)[:, 200:520].mean(1)
top = int(np.argmax(rows[900:] > 150)) + 900   # first cream row of the band
# songket strip sits just above the cream; walk up while the row is not bg-like pattern
strip_top = top
for y in range(top - 1, top - 80, -1):
    if np.abs(F[y, :, :].astype(np.float32) - F[y - 1, :, :]).mean() > 25: strip_top = y; break
man['doa_band_probe'] = dict(cream_top=top)
man['doa'] = save_rgb('doa.png', F, (0, 957, 720, 1280))

# ---------- 5. cover page (scene 2) ----------
P = frame(7.25)
man['cover'] = save_rgb('cover.jpg', P)
Fl = frame(12.3)
dd = np.abs(cv2.GaussianBlur(Fl, (0, 0), 1.0) - cv2.GaussianBlur(P, (0, 0), 1.0)).max(2)
Cf, af = matte(Fl, P, dd, 14, 45)
acov = np.zeros_like(af)
cover_boxes = dict(tr=(470, 300, 720, 510), ml=(0, 450, 170, 610), bl=(0, 980, 330, 1240), br=(590, 880, 720, 1080))
man['cover_flowers'] = {}
for k, box in cover_boxes.items():
    ak = clean_alpha(af, keep_box=box, min_area=40, close=3)
    if k == 'tr':
        lab, n = ndi.label(ak > 0.2)
        for i in range(1, n + 1):
            ys, xs = np.nonzero(lab == i)
            if xs.max() < 500 and (lab == i).sum() < 400: ak[lab == i] = 0
    man['cover_flowers'][k] = save_rgba(f'cover_flower_{k}.png', Cf, ak)

# ---------- 6. wording page (scene 4) ----------
P = frame(20.6).copy(); Fe = frame(25.5)
P[100:192] = Fe[100:192]           # finished ornament
# patch the "Assalamualaikum" band with a strip of the same page pattern (best seam match)
y0, y1, x0, x1 = 198, 252, 60, 660
g = gray(P); hp = g - cv2.GaussianBlur(g, (0, 0), 6)
best = None
for dy in range(80, 820, 2):
    for dx in range(-40, 41, 4):
        top = np.abs(hp[y0-8:y0, x0:x1] - hp[y0-8+dy:y0+dy, x0+dx:x1+dx]).mean()
        bot = np.abs(hp[y1:y1+8, x0:x1] - hp[y1+dy:y1+8+dy, x0+dx:x1+dx]).mean()
        if best is None or top + bot < best[0]: best = (top + bot, dy, dx)
_, dy, dx = best
print('wording patch offset', best)
src = P[y0-10+dy:y1+10+dy, x0+dx:x1+dx]
yy = np.arange(y0-10, y1+10)[:, None, None]; xx = np.arange(x0, x1)[None, :, None]
f = smooth(yy, y0-10, y0+2) * (1 - smooth(yy, y1-2, y1+10)) * smooth(xx, x0, x0+16) * (1 - smooth(xx, x1-16, x1))
P[y0-10:y1+10, x0:x1] = P[y0-10:y1+10, x0:x1] * (1 - f) + src * f
man['wording'] = save_rgb('wording.jpg', P)
dd = np.abs(cv2.GaussianBlur(Fe, (0, 0), 1.0) - cv2.GaussianBlur(P, (0, 0), 1.0)).max(2)
Cs, as_ = matte(Fe, P, dd, 14, 45)
man['wording_sprig'] = save_rgba('wording_sprig.png', Cs, clean_alpha(as_, keep_box=(220, 1110, 500, 1260), min_area=20, close=3))

json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
print(json.dumps(man, indent=1))
