"""Layer extraction for the Majlis Aqiqah & Cukur Jambul (Muhammad Rayyan) card.

Three base layers: the sage-green watercolour backdrop, the cream arch card
(with its white rim and gold line), and every drawn element lifted off the
cream paper as its own sprite.
"""
import os
import numpy as np
import cv2
from PIL import Image

import layers as L
import megat_layers as MG
from layers import Sprite
from megat_layers import rect_mask, alpha_vs, crop

ASSETS = os.path.join(L.ASSETS, "rayyan")
W, H = L.W, L.H
S = MG.S
CREAM = np.array([253.0, 246.0, 232.0], np.float32)
GREENBG = np.array([189.0, 191.0, 161.0], np.float32)

OLIVE = (88, 98, 65)
OLIVE_HI = (108, 122, 84)
SAGE = (140, 152, 112)
GOLD = (198, 156, 98)

DATE_LONG = "Sabtu, 6 Februari 2027"
TIME = "11.00 pagi – 3.00 petang"
VENUE = "Kediaman kami, Bangi"

# hanging ornaments: (name, rect, pivot x, pivot y) in reference pixels
HANGING = [
    ("hang0", (250, 132, 300, 284), 272, 132),
    ("hang1", (335, 100, 382, 220), 358, 100),
    ("moon", (418, 58, 530, 250), 470, 58),
    ("hang2", (560, 100, 606, 220), 583, 100),
    ("hang3", (643, 132, 696, 284), 668, 132),
]
REGIONS = {
    "bismillah": [(296, 258, 646, 324)],
    "majlis": [(392, 362, 556, 414)],
    "majlis_l": [(232, 386, 380, 402)],
    "majlis_r": [(562, 386, 710, 402)],
    "aqiqah": [(296, 412, 646, 528)],
    "amp": [(446, 524, 498, 572)],
    "cukur": [(205, 546, 766, 668)],
    "mosque_div": [(390, 668, 552, 750)],
    "div1_l": [(160, 698, 384, 714)],
    "div1_r": [(560, 698, 780, 714)],
    "dengan1": [(216, 748, 730, 782)],
    "dengan2": [(156, 782, 784, 818)],
    "name": [(98, 832, 838, 936)],
    "div2_star": [(448, 930, 494, 970)],
    "div2_l": [(296, 943, 446, 959)],
    "div2_r": [(496, 943, 646, 959)],
    "putera": [(160, 972, 782, 1006)],
    "sabtu": [(294, 1034, 650, 1078)],
    "time": [(282, 1080, 660, 1120)],
    "kediaman": [(306, 1120, 634, 1162)],
    "lantern": [(98, 1148, 240, 1404)],
    "leaves_l": [(46, 1092, 152, 1424)],
    "mosque": [(647, 1136, 884, 1402)],
    "sleep": [(172, 1168, 668, 1448)],
    "leaves_r": [(640, 1376, 780, 1462), (838, 1296, 896, 1404)],
    "bed": [(48, 1376, 898, 1481)],
    "semoga": [(220, 1481, 722, 1518)],
    "end_star": [(452, 1516, 488, 1560)],
    "end_l": [(320, 1532, 452, 1548)],
    "end_r": [(488, 1532, 622, 1548)],
}
SPARKLES = [(148, 332, 188, 378), (178, 378, 212, 414), (752, 328, 792, 374), (788, 376, 820, 412),
            (82, 512, 122, 562), (112, 622, 152, 672), (816, 612, 856, 658), (838, 774, 874, 818),
            (68, 818, 108, 866), (96, 1010, 136, 1058), (814, 1016, 856, 1066), (762, 1102, 804, 1148),
            (120, 1092, 150, 1122), (596, 1236, 630, 1278)]
SOLID = ("lantern", "mosque", "sleep")
ILLUSTRATION = {"lantern", "leaves_l", "sleep", "mosque", "leaves_r", "bed"}


def load_ref():
    im = np.array(Image.open(os.path.join(ASSETS, "reference.png")).convert("RGB"))
    up = cv2.resize(im, (W, round(MG.SRC_H * S)), interpolation=cv2.INTER_LANCZOS4)
    if up.shape[0] < H:
        up = np.concatenate([up, np.repeat(up[-1:], H - up.shape[0], axis=0)], axis=0)
    return np.clip(up[:H].astype(np.float32), 0, 255)


def arch_mask(C):
    """The arch card: everything not reachable from the green border (so green
    shirts, leaves and domes inside the card stay part of it)."""
    small = cv2.resize(C, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    green = (np.abs(small - GREENBG).sum(2) < 45).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(green, 4)
    h, w = green.shape
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border)) & (green > 0)
    m = (~bg).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 4)
    m = (lab == lab[h // 2, w // 2]).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    m = cv2.resize(m.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
    return (m > 0.5).astype(np.uint8)


def inner_mask(arch):
    """The cream paper inside the white rim and gold line."""
    d = cv2.distanceTransform(arch, cv2.DIST_L2, 5)
    return (d > 50).astype(np.uint8)


def make_plate(C, fg, clean=None, low=None):
    """Cream paper with every element removed. The smooth colour comes from an
    inpaint of a downsampled copy (works for holes of any size); paper grain is
    borrowed from nearby clean areas. Only pixels under a drawing are replaced."""
    est = cv2.dilate(fg, np.ones((27, 27), np.uint8))
    f = 6
    sm = cv2.resize(C, (W // f, H // f), interpolation=cv2.INTER_AREA)
    hm = (cv2.resize(est.astype(np.float32), (W // f, H // f), interpolation=cv2.INTER_AREA) > 0.02).astype(np.uint8)
    if low is None:
        low = cv2.inpaint(np.clip(sm, 0, 255).astype(np.uint8), hm, 9, cv2.INPAINT_TELEA).astype(np.float32)
        low = cv2.GaussianBlur(low, (0, 0), 2.0)
        low = cv2.resize(low, (W, H), interpolation=cv2.INTER_CUBIC)
    keep = 1 - est.astype(np.float32)
    hp = np.clip(C - cv2.GaussianBlur(C, (0, 0), 3), -5.0, 5.0)
    if clean is not None:  # only borrow grain from plain paper (no rim / gold line edges)
        keep = keep * clean
    tex = hp * keep[..., None]
    have = keep.copy()
    for dy, dx in [(0, 160), (0, -160), (160, 0), (-160, 0), (0, 330), (0, -330), (330, 0), (-330, 0),
                   (240, 240), (-240, -240), (240, -240), (-240, 240), (500, 0), (-500, 0), (0, 480), (0, -480)]:
        sh_t = np.roll(np.roll(tex, dy, 0), dx, 1)
        sh_k = np.roll(np.roll(keep, dy, 0), dx, 1)
        fill = (have < 0.5) & (sh_k > 0.5)
        tex[fill] = sh_t[fill]
        have[fill] = 1
    hole = cv2.dilate(fg, np.ones((9, 9), np.uint8)).astype(np.float32)
    k2 = 1 - cv2.GaussianBlur(hole, (0, 0), 2.5)
    k2 = np.minimum(k2, 1 - hole * 0.999)[..., None]
    # outside the inner card the near-edge estimate stays as the original
    return np.clip(C * k2 + (low + tex) * (1 - k2), 0, 255).astype(np.float32)


def build():
    C = load_ref()
    arch = arch_mask(C)
    inner = inner_mask(arch).astype(np.float32)
    d = np.abs(C - CREAM).sum(2)
    fg = ((d > 22) & (inner > 0.5)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    big = np.nonzero(st[:, 4] >= 4)[0]
    fg = np.isin(lab, big[big > 0]).astype(np.uint8)
    # the soft bed / cushion area is pale: be more sensitive there
    yy, xx = np.mgrid[0:H, 0:W]
    bed = (yy > 1370 * S) & (yy < 1506 * S)
    fg |= (bed & (d > 8) & (inner > 0.5)).astype(np.uint8)
    # solid pieces (lantern glass, cap, mosque windows are nearly paper-coloured):
    # take their whole filled silhouette so the plate underneath is clean paper
    sil = {}
    for nm in SOLID:
        r = rect_mask(REGIONS[nm]) > 0.5
        m = cv2.morphologyEx((fg & r).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
        ff = m.copy()
        cv2.floodFill(ff, np.zeros((H + 2, W + 2), np.uint8), (0, 0), 1)
        m = (m | (ff == 0)) & r
        sil[nm] = cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        fg |= m.astype(np.uint8)
    plate = make_plate(C, fg, cv2.erode(inner.astype(np.uint8), np.ones((15, 15), np.uint8)).astype(np.float32))
    fgd = cv2.GaussianBlur(cv2.dilate(fg, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1.0)
    sp = {}
    used = np.zeros((H, W), np.float32)

    def take(name, region, solid=False, kind="content"):
        nonlocal used
        soft = cv2.GaussianBlur(region, (0, 0), 4)
        reg = np.minimum(np.maximum(soft, region * (soft > 0.5)), fgd) * (1 - used)
        full = alpha_vs(C, plate, reg, solid)
        if solid:
            hs = sil[name] & (used < 0.5)
            full[hs, :3] = C[hs]
            full[hs, 3] = 255.0
        used = np.maximum(used, (region > 0.5).astype(np.float32) * (fgd > 0.05))
        s = crop(name, full, kind=kind)
        sp[name] = s
        return s

    for name, r, px, py in HANGING:
        s = take(name, rect_mask([r]))
        s.pivot = (px * S - s.x, py * S - s.y)
    for i, r in enumerate(SPARKLES):
        take(f"spark{i}", rect_mask([r]), kind="sparkle")
    for name, rects in REGIONS.items():
        take(name, rect_mask(rects), solid=name in SOLID)
    # card = cream arch with elements removed; backdrop = green with the arch removed
    archf = cv2.GaussianBlur(arch.astype(np.float32), (0, 0), 1.2)
    card = np.dstack([plate * archf[..., None], archf * 255.0]).astype(np.float32)
    back = make_plate(C, cv2.dilate(arch, np.ones((9, 9), np.uint8)))
    back = np.dstack([back, np.full((H, W), 255.0, np.float32)]).astype(np.float32)
    return sp, card, back, arch


def arch_param(arch):
    """0 at the top of the arch, 1 at the bottom, along its outline (both sides)."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    ys = np.nonzero(arch.any(1))[0]
    return np.clip((yy - ys.min()) / (ys.max() - ys.min()), 0, 1).astype(np.float32)


if __name__ == "__main__":
    sp, card, back, arch = build()
    for k, v in sp.items():
        print(f"{k:11s} {v.kind:8s} x={v.x:6.0f} y={v.y:6.0f} {v.w}x{v.h}")
