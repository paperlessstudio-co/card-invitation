"""Layer extraction for the Megat Arrash (turns 4) invitation.

The reference is already 9:16, so it is only upscaled (941 -> 1080 wide).
Its paper is textured, so instead of a flat colour we rebuild a clean paper
"plate" (objects removed, texture re-synthesised) and lift every element off
that plate as a premultiplied RGBA sprite.
"""
import os
import numpy as np
import cv2
from PIL import Image

import layers as L
from layers import Sprite

ASSETS = os.path.join(L.ASSETS, "megat")
W, H = L.W, L.H
SRC_W, SRC_H = 941, 1672
S = W / SRC_W
PAPER = np.array([253.0, 246.0, 237.0], np.float32)

NAVY = (89, 114, 154)
BLUE = (97, 121, 162)
BLUE_HI = (112, 140, 186)
GOLD = (226, 172, 104)
SKY = (152, 178, 214)

DRESS_CODE = [("Grey", (178, 180, 186)), ("White", (255, 253, 250)), ("Dark Blue", (44, 64, 112))]
VENUE = L.VENUE

# element regions in reference pixels: list of (x0, y0, x1, y1) rectangles
REGIONS = {
    "crown": [(400, 84, 546, 186)],
    "invited": [(258, 208, 674, 294)],
    "car_top": [(70, 268, 216, 390)],
    "rocket": [(726, 148, 888, 338)],
    "name": [(100, 398, 836, 576)],
    "div1_star": [(437, 563, 503, 630)],
    "div1_l": [(205, 590, 437, 612)],
    "div1_r": [(503, 590, 740, 612)],
    "turns": [(385, 648, 552, 705)],
    "four": [(385, 710, 606, 960)],
    "dashes": [(582, 698, 660, 796)],
    "div2_star": [(437, 1358, 503, 1422)],
    "boy": [(150, 893, 481, 1140), (226, 1140, 481, 1368)],
    "bear": [(481, 1066, 672, 1368), (672, 1066, 700, 1150)],
    "ball": [("circle", 838, 1301, 64), (790, 1350, 899, 1372)],
    "blocks": [(672, 1150, 800, 1368), (700, 1122, 814, 1238)],
    "car_bot": [(54, 1234, 226, 1368)],
    "div2_l": [(205, 1384, 437, 1406)],
    "div2_r": [(503, 1384, 740, 1406)],
    "date": [(250, 1418, 696, 1480)],
    "time": [(340, 1482, 606, 1548)],
}
CLOUDS = {
    "cloud0": (780, 708, 941, 808),
    "cloud1": (0, 836, 156, 952),
    "cloud2": (726, 982, 941, 1110),
    "cloud3": (16, 1138, 172, 1238),
    "cloud4": (752, 1460, 941, 1592),
    "cloud5": (10, 1530, 176, 1652),
}
STARS = [  # (x0, y0, x1, y1) around each drawn star / sparkle
    (840, 64, 896, 122), (40, 84, 102, 158), (348, 122, 394, 176), (548, 122, 592, 176),
    (635, 141, 682, 192), (180, 181, 232, 236), (713, 282, 758, 330), (44, 576, 92, 628),
    (822, 613, 878, 670), (65, 716, 122, 778), (130, 786, 181, 842), (786, 880, 838, 938),
    (705, 949, 764, 1008), (64, 1034, 118, 1090), (839, 1105, 893, 1162), (60, 1388, 112, 1443),
    (821, 1398, 874, 1454), (106, 1486, 160, 1542), (713, 1584, 759, 1636),
]
MAIN_ONLY_STARS = {11, 12}  # stars that would sit on later scenes' content
FLAME_BOX = (812, 262, 888, 338)


def load_ref():
    im = np.array(Image.open(os.path.join(ASSETS, "reference.png")).convert("RGB"))
    up = cv2.resize(im, (W, round(SRC_H * S)), interpolation=cv2.INTER_LANCZOS4)
    if up.shape[0] < H:
        up = np.concatenate([up, np.repeat(up[-1:], H - up.shape[0], axis=0)], axis=0)
    return np.clip(up[:H].astype(np.float32), 0, 255)


def rect_mask(rects, pad=0):
    m = np.zeros((H, W), np.float32)
    for r in rects:
        if r[0] == "circle":
            _, cx, cy, rad = r
            cv2.circle(m, (int(cx * S), int(cy * S)), int(rad * S), 1.0, -1, cv2.LINE_AA)
            continue
        x0, y0, x1, y1 = r
        m[int(y0 * S) - pad:int(np.ceil(y1 * S)) + pad, int(x0 * S) - pad:int(np.ceil(x1 * S)) + pad] = 1
    return m


def foreground(C, min_area=30):
    d = np.abs(C - PAPER).sum(2)
    m = (d > 24).astype(np.uint8)
    # the soft ground shadow under the toys belongs to the toys, not the paper
    yy, xx = np.mgrid[0:H, 0:W]
    ground = (yy > 1290 * S) & (yy < 1372 * S) & (xx > 50 * S) & (xx < 905 * S)
    m |= (ground & (d > 9)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    big = np.nonzero(st[:, 4] >= min_area)[0]
    keep = np.isin(lab, big[big > 0]).astype(np.uint8)
    return keep


def make_plate(C, fg):
    """Paper with every element removed: smooth fill + borrowed paper grain.
    The fill colour is estimated well away from the drawings (so white shirts or
    pale clouds do not bleed in) but only pixels right under a drawing are replaced."""
    est_hole = cv2.dilate(fg, np.ones((27, 27), np.uint8)).astype(np.float32)
    keep = 1 - est_hole
    sig = 30
    num = cv2.GaussianBlur(C * keep[..., None], (0, 0), sig)
    den = cv2.GaussianBlur(keep, (0, 0), sig)[..., None]
    low = num / np.maximum(den, 1e-3)
    for _ in range(3):  # fill the biggest holes from further away
        far = cv2.GaussianBlur(C * keep[..., None], (0, 0), sig * 3) / np.maximum(cv2.GaussianBlur(keep, (0, 0), sig * 3)[..., None], 1e-3)
        low = np.where(den < 0.02, far, low)
        sig *= 2
    low = np.where(np.isfinite(low), low, PAPER)
    hp = np.clip(C - cv2.GaussianBlur(C, (0, 0), 3), -5.0, 5.0)  # paper grain only, never pen strokes
    tex = hp * keep[..., None]
    have = keep.copy()
    for dy, dx in [(0, 160), (0, -160), (160, 0), (-160, 0), (0, 330), (0, -330), (330, 0), (-330, 0),
                   (240, 240), (-240, -240), (240, -240), (-240, 240), (500, 0), (-500, 0), (0, 480), (0, -480)]:
        sh_t = np.roll(np.roll(tex, dy, 0), dx, 1)
        sh_k = np.roll(np.roll(keep, dy, 0), dx, 1)
        fill = (have < 0.5) & (sh_k > 0.5)
        tex[fill] = sh_t[fill]
        have[fill] = 1
    fill_hole = cv2.dilate(fg, np.ones((9, 9), np.uint8)).astype(np.float32)
    k2 = 1 - cv2.GaussianBlur(fill_hole, (0, 0), 2.5)
    k2 = np.minimum(k2, 1 - fill_hole * 0.999)[..., None]
    plate = C * k2 + (low + tex) * (1 - k2)
    return np.clip(plate, 0, 255).astype(np.float32)


def alpha_vs(C, P, region, solid=False):
    diff = C - P
    amin = np.max(np.maximum(-diff / np.maximum(P, 1), diff / np.maximum(255.0 - P, 1.0)), axis=2)
    d = np.abs(diff).sum(2)
    a = np.clip((d - 8.0) / 50.0, 0, 1)
    w = np.clip((d - 7.0) / 8.0, 0, 1)
    a = w * np.maximum(a, np.clip(amin, 0, 1))
    if solid:
        core = (d > 18) & (region > 0.5)
        core = cv2.morphologyEx(core.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
        ff = core.copy()
        h, w_ = ff.shape
        msk = np.zeros((h + 2, w_ + 2), np.uint8)
        cv2.floodFill(ff, msk, (0, 0), 1)
        core = core | (1 - ff)
        core = cv2.erode(core, np.ones((5, 5), np.uint8))
        a = np.maximum(a, cv2.GaussianBlur(core.astype(np.float32), (0, 0), 1.2))
    a = a * region
    Pm = np.clip(C - (1.0 - a[..., None]) * P, 0, None)
    Pm = np.minimum(Pm, a[..., None] * 255.0)
    return np.dstack([Pm, a * 255.0]).astype(np.float32)


def crop(name, full, pad=4, kind="content"):
    a = full[..., 3]
    ys, xs = np.nonzero(a > 0.5)
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad + 1, H)
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad + 1, W)
    return Sprite(name, full[y0:y1, x0:x1].copy(), x0, y0, kind)


def build():
    C = load_ref()
    fg = foreground(C)
    plate = make_plate(C, foreground(C, min_area=4))  # specks are cleaned from the paper too
    fgd = cv2.GaussianBlur(cv2.dilate(fg, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1.0)
    sp = {}
    used = np.zeros((H, W), np.float32)

    def take(name, region, solid=False, kind="content"):
        nonlocal used
        soft = cv2.GaussianBlur(region, (0, 0), 5) if region.max() > 0 else region
        reg = np.minimum(np.maximum(soft, region * (soft > 0.5)), fgd) * (1 - used)
        full = alpha_vs(C, plate, reg, solid)
        used = np.maximum(used, (region > 0.5).astype(np.float32) * (fgd > 0.05))
        s = crop(name, full, kind=kind)
        sp[name] = s
        return s

    # rocket flame separately so it can flicker
    fb = rect_mask([FLAME_BOX])
    orange = ((C[..., 0] > 200) & (C[..., 2] < C[..., 0] - 60)).astype(np.float32)
    orange = cv2.GaussianBlur(cv2.dilate(orange, np.ones((5, 5), np.uint8)), (0, 0), 1.0) * fb
    take("flame", orange)
    for i, r in enumerate(STARS):
        take(f"star{i}", rect_mask([r]), kind="sparkle")
    for name, rects in REGIONS.items():
        take(name, rect_mask(rects), solid=name in ("boy", "bear", "blocks", "ball", "car_bot", "car_top", "rocket"))
    # clouds: only the soft blue-white paint, not the frame lines under them
    cloudish = ((C.sum(2) > 640) & (C[..., 2] >= C[..., 0] - 10)).astype(np.uint8)
    cloudish = cv2.morphologyEx(cloudish, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    cloudish = cv2.GaussianBlur(cloudish.astype(np.float32), (0, 0), 1.5)
    for name, r in CLOUDS.items():
        take(name, rect_mask([r]) * cloudish)
    # whatever is left is the frame: blue lines, dashed lines, toy trails
    rest = fgd * (1 - used)
    frame = alpha_vs(C, plate, rest)
    sp["frame"] = Sprite("frame", frame, 0, 0, "border")
    paper = np.dstack([plate, np.full((H, W), 255.0, np.float32)])
    return sp, paper


def frame_param():
    """0 at top centre -> 1 at bottom centre, mirrored left/right."""
    Lx, Rx, T, B = 36 * S, 905 * S, 40 * S, 1640 * S
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xm = np.where(xx < W / 2, W - xx, xx)
    half = Rx - W / 2
    d_top = np.abs(yy - T) + np.maximum(0, xm - Rx)
    d_right = np.abs(xm - Rx) + np.maximum(0, T - yy) + np.maximum(0, yy - B)
    d_bot = np.abs(yy - B) + np.maximum(0, xm - Rx)
    s_top = np.clip(xm - W / 2, 0, half)
    s_right = half + np.clip(yy - T, 0, B - T)
    s_bot = half + (B - T) + np.clip(Rx - xm, 0, half)
    s = np.where(d_top <= np.minimum(d_right, d_bot), s_top, np.where(d_right <= d_bot, s_right, s_bot))
    return (s / (half + (B - T) + half)).astype(np.float32)


def frame_point(t, side):
    Lx, Rx, T, B = 36 * S, 905 * S, 40 * S, 1640 * S
    half = Rx - W / 2
    s = t * (half + (B - T) + half)
    if s < half:
        x, y = W / 2 + s, T
    elif s < half + (B - T):
        x, y = Rx, T + (s - half)
    else:
        x, y = Rx - (s - half - (B - T)), B
    return (W - x if side < 0 else x), y


if __name__ == "__main__":
    sp, paper = build()
    for k, v in sp.items():
        print(f"{k:10s} {v.kind:8s} x={v.x:6.0f} y={v.y:6.0f} {v.w}x{v.h}")
