"""
Step 1 — decompose the key-art illustration into animatable layers.

Input : source/assets/key_art_reference.png  (the approved fairytale key art)
Output: source/build/layers/*.png             (RGBA layers at 2x; boxes in original 941x1672 space)
        source/build/layers/layout.json        (bounding boxes of every layer)

Layers
  sky_plate     sky + clouds with the old card, florals, castle, landscape removed
  castle        fairytale castle (mid-ground, right)
  land          fountain, trees, balustrade (mid-ground, bottom)
  floral_tl     rose / hydrangea / wisteria cluster (foreground, top-left)
  floral_br     rose / hydrangea cluster (foreground, bottom-right)
  tiara         jewelled tiara crowning the plaque
"""
import json
import os
import sys

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "assets", "key_art_reference.png")
OUT = os.path.join(ROOT, "build", "layers")
os.makedirs(OUT, exist_ok=True)

im = cv2.imread(SRC)
H, W = im.shape[:2]
imf = im.astype(np.float32)
lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)


# ---------------------------------------------------------------- helpers
def poly_mask(polys, shape=(H, W)):
    m = np.zeros(shape, np.uint8)
    for p in polys:
        cv2.fillPoly(m, [np.array(p, np.int32)], 255)
    return m


def push_pull(img, known):
    """Smooth membrane-like hole filling (pyramid push-pull)."""
    img = img.astype(np.float32)
    k = known.astype(np.float32)
    pyr = []
    cur_i, cur_k = img * k[..., None], k.copy()
    while min(cur_k.shape) > 4:
        pyr.append((cur_i, cur_k))
        h, w = cur_k.shape
        cur_i = cv2.resize(cur_i, (max(1, w // 2), max(1, h // 2)), interpolation=cv2.INTER_AREA)
        cur_k = cv2.resize(cur_k, (max(1, w // 2), max(1, h // 2)), interpolation=cv2.INTER_AREA)
    mean = (img * k[..., None]).sum((0, 1)) / max(k.sum(), 1e-6)
    filled = np.where(cur_k[..., None] > 1e-4, cur_i / np.maximum(cur_k, 1e-6)[..., None], mean)
    for lvl, (wi, wk) in reversed(list(enumerate(pyr))):
        h, w = wk.shape
        up = cv2.resize(filled, (w, h), interpolation=cv2.INTER_LINEAR)
        up = cv2.GaussianBlur(up, (0, 0), 1.0)
        kk = np.clip(wk if lvl == 0 else wk * 3, 0, 1)[..., None]
        known_col = wi / np.maximum(wk, 1e-6)[..., None]
        filled = known_col * kk + up * (1 - kk)
    return filled


# foreground likelihood: painterly texture, foliage greens, saturated pinks
L = lab[..., 0]
mu = cv2.GaussianBlur(L, (0, 0), 3)
tex = np.sqrt(np.maximum(cv2.GaussianBlur(L * L, (0, 0), 3) - mu * mu, 0))
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
hue, sat = hsv[..., 0], hsv[..., 1]
green = ((hue > 20) & (hue < 95) & (sat > 25)).astype(np.float32)
pink = (((hue > 140) | (hue < 12)) & (sat > 40)).astype(np.float32)
score = np.maximum.reduce([np.clip(tex / 6.0, 0, 1), green, pink * 0.9])
score = cv2.GaussianBlur(score, (0, 0), 1.5)


def grab(poly, hard_bg_polys=(), fg_hi=0.75, bg_lo=0.35, min_frac=0.002, min_px=250, solid_polys=()):
    region = poly_mask([poly]) > 0
    m = np.full((H, W), cv2.GC_BGD, np.uint8)
    m[region] = cv2.GC_PR_BGD
    m[region & (score > 0.5)] = cv2.GC_PR_FGD
    m[region & (score > fg_hi)] = cv2.GC_FGD
    m[region & (score < bg_lo)] = cv2.GC_BGD
    for sp in solid_polys:
        m[(poly_mask([sp]) > 0) & region] = cv2.GC_FGD
    for bp in hard_bg_polys:
        m[poly_mask([bp]) > 0] = cv2.GC_BGD
    bgm = np.zeros((1, 65))
    fgm = np.zeros((1, 65))
    cv2.grabCut(im, m, None, bgm, fgm, 5, cv2.GC_INIT_WITH_MASK)
    a = np.where((m == 1) | (m == 3), 255, 0).astype(np.uint8)
    a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lbl, st, _ = cv2.connectedComponentsWithStats(a)
    if n > 1:
        big = np.argmax(st[1:, 4]) + 1
        keep = np.zeros_like(a)
        for i in range(1, n):
            if st[i, 4] >= max(min_px, min_frac * st[big, 4]):
                keep[lbl == i] = 255
        a = keep
    inv = 255 - a
    n, lbl, st, _ = cv2.connectedComponentsWithStats(inv)
    for i in range(1, n):
        if st[i, 4] < 400:
            a[lbl == i] = 255
    return a


def matte(hard, band_out=6, band_in=3, d0=3.0, d1=15.0):
    """Soft alpha + colour decontamination against the local sky colour."""
    k = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    dil = cv2.dilate(hard, k(band_out))
    ero = cv2.erode(hard, k(band_in))
    known_bg = (dil == 0).astype(np.float32)
    B = push_pull(imf, known_bg)
    Blab = cv2.cvtColor(np.clip(B, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
    d = np.linalg.norm(lab - Blab, axis=2)
    a_band = np.clip((d - d0) / (d1 - d0), 0, 1)
    alpha = np.where(ero > 0, 1.0, np.where(dil > 0, a_band, 0.0)).astype(np.float32)
    alpha = cv2.GaussianBlur(alpha, (0, 0), 0.7)
    alpha[ero > 0] = 1.0
    a3 = np.maximum(alpha, 0.04)[..., None]
    F = B + (imf - B) / a3
    F = np.where(alpha[..., None] > 0.995, imf, np.clip(F, 0, 255))
    return F, alpha


E2_PATH = os.path.join(ROOT, "build", "key_art_2x.png")
E2 = cv2.imread(E2_PATH) if os.path.exists(E2_PATH) else None
if E2 is None:
    print("note: build/key_art_2x.png missing (run upscale.py) - using Lanczos 2x")


def to_2x(F, alpha, x0, y0, x1, y1):
    """2x layer: EDSR super-resolved pixels inside the object, Lanczos-upscaled matte colours at the edge."""
    w, h = (x1 - x0) * 2, (y1 - y0) * 2
    Fc = cv2.resize(F[y0:y1, x0:x1].astype(np.float32), (w, h), interpolation=cv2.INTER_LANCZOS4)
    ac = np.clip(cv2.resize(alpha[y0:y1, x0:x1].astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR), 0, 1)
    if E2 is not None:
        inner = cv2.erode((alpha[y0:y1, x0:x1] > 0.995).astype(np.uint8), np.ones((3, 3), np.uint8))
        wgt = cv2.GaussianBlur(cv2.resize(inner.astype(np.float32), (w, h), interpolation=cv2.INTER_NEAREST), (0, 0), 1.2)
        Fc = E2[y0 * 2:y1 * 2, x0 * 2:x1 * 2].astype(np.float32) * wgt[..., None] + Fc * (1 - wgt[..., None])
    return Fc, ac


def save_layer(name, F, alpha, layout):
    ys, xs = np.where(alpha > 0.003)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    pad = 4
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(W, x1 + pad), min(H, y1 + pad)
    F2, a2 = to_2x(F, alpha, x0, y0, x1, y1)
    rgba = np.dstack([F2, a2 * 255]).clip(0, 255).astype(np.uint8)
    cv2.imwrite(os.path.join(OUT, name + ".png"), rgba)  # stored at 2x of the original key art
    layout[name] = [int(x0), int(y0), int(x1), int(y1)]
    return alpha


layout = {}
alphas = {}

# ---------------------------------------------------------------- florals
BF3 = [(653, 1329), (765, 1329), (765, 1432), (653, 1432)]  # butterfly inside BR region
tl_poly = [(0, 0), (560, 0), (560, 90), (470, 120), (430, 270), (300, 340), (150, 380), (90, 545), (0, 545)]
br_poly = [(941, 1195), (941, 1672), (430, 1672), (470, 1625), (540, 1590), (620, 1520),
           (700, 1455), (770, 1330), (830, 1240), (880, 1195)]
balustrade_bg = [(420, 1495), (700, 1495), (700, 1560), (600, 1560), (540, 1600), (420, 1640)]

for name, poly, bgp in [("floral_tl", tl_poly, []), ("floral_br", br_poly, [BF3, balustrade_bg])]:
    hard = grab(poly, hard_bg_polys=bgp)
    F, a = matte(hard, band_out=4, band_in=8, d0=4, d1=16)
    alphas[name] = save_layer(name, F, a, layout)

# ---------------------------------------------------------------- tiara
def matte_rect(rect, d0, d1, fill_holes, hard_thr=14.0, iters=2, min_comp=0.01):
    """Matte for a small object on soft sky: distance from an interpolated sky estimate."""
    x0, y0, x1, y1 = rect
    known = np.ones((H, W), np.float32)
    known[y0:y1, x0:x1] = 0
    for _ in range(iters):
        B = push_pull(imf, known)
        Blab = cv2.cvtColor(np.clip(B, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
        d = np.linalg.norm(lab - Blab, axis=2)
        d[known > 0] = 0
        hard = (d > hard_thr).astype(np.uint8) * 255
        hard = cv2.morphologyEx(hard, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
        n, lbl, st, _ = cv2.connectedComponentsWithStats(hard)
        big = np.argmax(st[1:, 4]) + 1
        keep = np.zeros_like(hard)
        for i in range(1, n):
            if st[i, 4] >= min_comp * st[big, 4]:
                keep[lbl == i] = 255
        hard = keep
        if fill_holes:
            inv = 255 - hard
            n, lbl, st, _ = cv2.connectedComponentsWithStats(inv)
            for i in range(1, n):
                if lbl[0, 0] != i and st[i, 4] < 0.5 * (x1 - x0) * (y1 - y0):
                    hard[lbl == i] = 255
        # refine the sky estimate: everything except the object is sky
        known = np.ones((H, W), np.float32)
        known[cv2.dilate(hard, np.ones((5, 5), np.uint8)) > 0] = 0
    alpha = np.clip((d - d0) / (d1 - d0), 0, 1)
    if fill_holes:
        alpha = np.maximum(alpha, cv2.erode(hard, np.ones((3, 3), np.uint8)) / 255.0)
    alpha *= (cv2.dilate(hard, np.ones((5, 5), np.uint8)) > 0)
    alpha = cv2.GaussianBlur(alpha.astype(np.float32), (0, 0), 0.6)
    a3 = np.maximum(alpha, 0.04)[..., None]
    F = np.clip(B + (imf - B) / a3, 0, 255)
    return F, alpha


F, a = matte_rect((352, 280, 590, 413), d0=6, d1=22, fill_holes=False, hard_thr=12)
alphas["tiara"] = save_layer("tiara", F, a, layout)
for r in [(663, 237, 815, 370), (68, 707, 201, 844), (653, 1329, 765, 1432)]:  # painted butterflies: removed from the plate
    # (replaced by vector butterflies with real wing flaps, drawn in make_sprites.py)
    m = np.zeros((H, W), np.float32)
    m[r[1]:r[3], r[0]:r[2]] = 1
    alphas["hole_%d" % r[0]] = m

# ---------------------------------------------------------------- castle (mid-ground)
CARD = [(114, 372), (826, 372), (826, 1352), (548, 1352), (472, 1394), (396, 1352), (114, 1352)]
castle_poly = [(816, 430), (941, 430), (941, 1110), (840, 1110), (760, 1060), (722, 1000), (722, 850),
               (790, 700), (816, 600)]
hard = grab(castle_poly, hard_bg_polys=[CARD], fg_hi=0.7, bg_lo=0.3, min_frac=0.01,
            solid_polys=[[(860, 560), (941, 560), (941, 1040), (860, 1040)]])
F, a = matte(hard)
alphas["castle"] = save_layer("castle", F, a, layout)

# ---------------------------------------------------------------- landscape (mid-ground bottom)
land_poly = [(0, 1180), (130, 1180), (130, 1352), (396, 1352), (472, 1394), (548, 1352), (830, 1352),
             (941, 1300), (941, 1672), (0, 1672)]
solid = [(0, 1520), (941, 1520), (941, 1672), (0, 1672)]
hard = grab(land_poly, hard_bg_polys=[CARD], fg_hi=0.7, bg_lo=0.3, solid_polys=[solid])
hard[alphas["floral_br"] > 0.5] = 255
F, a = matte(hard)
alphas["land"] = save_layer("land", F, a, layout)

# ---------------------------------------------------------------- sky plate
hole = poly_mask([CARD])
for nm, al in alphas.items():
    hole = np.maximum(hole, (al > 0.02).astype(np.uint8) * 255)
hole = cv2.dilate(hole, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
known = (hole == 0).astype(np.float32)
sky = push_pull(imf, known)
rng = np.random.default_rng(7)
grain = cv2.GaussianBlur(rng.normal(0, 2.2, (H, W)).astype(np.float32), (0, 0), 0.9)
sky = np.where(known[..., None] > 0, imf, sky + grain[..., None])
sky2, _ = to_2x(sky, known, 0, 0, W, H)
cv2.imwrite(os.path.join(OUT, "sky_plate.png"), np.clip(sky2, 0, 255).astype(np.uint8))
layout["sky_plate"] = [0, 0, W, H]

with open(os.path.join(OUT, "layout.json"), "w") as f:
    json.dump(layout, f, indent=1)
print(json.dumps(layout))
