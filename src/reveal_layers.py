"""Layer extraction for the Gender Reveal card (Nabil & Qistina).

The paper is split diagonally pink / blue with a soft watercolour edge. Every
drawn element is lifted off a rebuilt clean paper plate; the thin frame line
becomes its own layer so it can draw itself on; the paper is also split into its
pink and blue halves for the opening.
"""
import os
import numpy as np
import cv2
from PIL import Image

import layers as L
import megat_layers as MG
import rayyan_layers as RL
from megat_layers import rect_mask, alpha_vs, crop

ASSETS = os.path.join(L.ASSETS, "reveal")
W, H = L.W, L.H
S = MG.S
PINK = np.array([250.0, 216.0, 218.0], np.float32)
BLUE = np.array([212.0, 224.0, 235.0], np.float32)

NAVY = (62, 74, 102)
NAVY_HI = (78, 92, 124)
GOLD = (190, 146, 98)
ROSE = (226, 140, 152)
SKYB = (128, 164, 206)

HOSTS = "Nabil & Qistina"
DATE_LONG = "Saturday, 20 February 2027"
TIME = "4 pm"
VENUE = "Taman Tasik Titiwangsa"
CITY = "Kuala Lumpur"

# (name, rects) in reference pixels, taken in this order
REGIONS = {
    "rays_p": [(226, 148, 288, 202)],
    "rays_b": [(648, 156, 710, 202)],
    "balloon_p": [(248, 176, 471, 440), (350, 430, 410, 642)],
    "balloon_b": [(471, 176, 692, 445), (535, 430, 600, 642)],
    "invited": [(245, 660, 703, 692)],
    "invited_l": [(82, 670, 232, 685)],
    "invited_r": [(712, 670, 864, 685)],
    "gender": [(96, 722, 874, 872), (96, 872, 186, 899)],
    "heor": [(140, 890, 812, 988)],
    "div_l": [(226, 1022, 442, 1040)],
    "heart": [(448, 1010, 496, 1052)],
    "div_r": [(504, 1022, 716, 1040)],
    "hosted": [(244, 1086, 700, 1136)],
    "cal_icon": [(174, 1182, 222, 1227)],
    "date": [(224, 1182, 772, 1229)],
    "pin_icon": [(160, 1236, 197, 1283)],
    "loc": [(198, 1236, 786, 1285)],
    "rays_s": [(430, 1336, 512, 1380)],
    "leaves_l": [(188, 1376, 294, 1510)],
    "leaves_r": [(654, 1374, 736, 1510)],
    "shoe_p": [(262, 1366, 472, 1524)],
    "shoe_b": [(472, 1366, 652, 1524)],
    "shadow": [(196, 1490, 746, 1550)],
}
SPARKLES = [(150, 253, 188, 292), (100, 407, 132, 440), (194, 491, 234, 533), (156, 569, 192, 604),
            (761, 251, 804, 294), (689, 451, 732, 494), (826, 448, 864, 486), (781, 561, 814, 596),
            (104, 1026, 144, 1064), (129, 1099, 164, 1134), (814, 1046, 854, 1086), (801, 1144, 839, 1184),
            (801, 1379, 834, 1412), (114, 1478, 146, 1509)]
SOLID = ("balloon_p", "balloon_b", "shoe_p", "shoe_b")


def load_ref():
    im = np.array(Image.open(os.path.join(ASSETS, "reference.png")).convert("RGB"))
    up = cv2.resize(im, (W, round(MG.SRC_H * S)), interpolation=cv2.INTER_LANCZOS4)
    if up.shape[0] < H:
        up = np.concatenate([up, np.repeat(up[-1:], H - up.shape[0], axis=0)], axis=0)
    return np.clip(up[:H].astype(np.float32), 0, 255)


def side_t(C):
    """0 on pink paper, 1 on blue paper (projection onto the pink-blue colour segment)."""
    v = BLUE - PINK
    return np.clip(((C - PINK) @ v) / float(v @ v), 0, 1).astype(np.float32)


def paper_dist(C):
    t = side_t(C)
    P = PINK + t[..., None] * (BLUE - PINK)
    return np.sqrt(((C - P) ** 2).sum(2)), t


def fit_diagonal(fg, ts):
    """x = a + b*y of the pink/blue edge, fitted where the paper is bare."""
    free = cv2.dilate(fg, np.ones((15, 15), np.uint8)) == 0
    ys, xs = [], []
    for y in range(0, H, 4):
        row, ok = ts[y], free[y]
        c = np.nonzero((row[:-1] < 0.5) & (row[1:] >= 0.5) & ok[:-1] & ok[1:])[0]
        if len(c):
            ys.append(y)
            xs.append(c[np.argmin(np.abs(c - np.median(c)))] + 0.5)
    ys, xs = np.array(ys, np.float32), np.array(xs, np.float32)
    keep = np.ones(len(ys), bool)
    for _ in range(4):
        b, a = np.polyfit(ys[keep], xs[keep], 1)
        r = np.abs(xs - (a + b * ys))
        keep = r < max(12.0, 2.5 * np.median(r[keep]))
    return float(a), float(b)


def diagonal_low(C, fg, ts):
    """Smooth paper colour: separate pink and blue fills joined along the fitted diagonal."""
    a, b = fit_diagonal(fg, ts)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    sd = (xx - (a + b * yy)) / np.sqrt(1 + b * b)  # > 0 on the blue side
    s = np.clip(0.5 + sd / 36.0, 0, 1)
    s = s * s * (3 - 2 * s)
    free = (cv2.dilate(fg, np.ones((27, 27), np.uint8)) == 0).astype(np.float32)
    out = []
    for m in (free * (ts < 0.15) * (sd < -25), free * (ts > 0.85) * (sd > 25)):
        num = cv2.GaussianBlur(C * m[..., None], (0, 0), 30)
        den = cv2.GaussianBlur(m, (0, 0), 30)[..., None]
        fill = num / np.maximum(den, 1e-4)
        far = cv2.GaussianBlur(C * m[..., None], (0, 0), 160) / np.maximum(cv2.GaussianBlur(m, (0, 0), 160)[..., None], 1e-4)
        out.append(np.where(den > 0.05, fill, far))
    return (out[0] * (1 - s[..., None]) + out[1] * s[..., None]).astype(np.float32)


def build():
    C = load_ref()
    d, t = paper_dist(C)
    fg = (d > 14).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    # the frame: the long closed line around the card
    frame_id = 1 + int(np.argmax(st[1:, cv2.CC_STAT_WIDTH] + st[1:, cv2.CC_STAT_HEIGHT]))
    frame_m = (lab == frame_id).astype(np.uint8)
    # small specks count only inside a known element (i-dots, sparkles), not on the bare paper
    known = rect_mask([r for rs in REGIONS.values() for r in rs] + SPARKLES) > 0.5
    small_ok = np.zeros(n, bool)
    small_ok[np.unique(lab[known & (lab > 0)])] = True
    keep = np.nonzero((st[:, 4] >= 30) | ((st[:, 4] >= 3) & small_ok))[0]
    fg = np.isin(lab, keep[keep > 0]).astype(np.uint8)
    # watercolour specks along the diagonal are paper, not drawing
    fx0, fy0, fw, fh = st[frame_id, :4]
    inside = np.zeros((H, W), np.uint8)
    inside[fy0 + 8:fy0 + fh - 8, fx0 + 8:fx0 + fw - 8] = 1
    fg = (fg & (inside | frame_m)).astype(np.uint8)

    sil = {}
    for nm in SOLID:
        r = rect_mask(REGIONS[nm]) > 0.5
        m = cv2.morphologyEx((fg & r).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((21, 21), np.uint8))
        ff = m.copy()
        cv2.floodFill(ff, np.zeros((H + 2, W + 2), np.uint8), (0, 0), 1)
        m = (m | (ff == 0)) & r
        sil[nm] = cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        fg |= m.astype(np.uint8)

    ts = cv2.GaussianBlur(t, (0, 0), 6)
    clean = ((ts < 0.12) | (ts > 0.88)).astype(np.float32)  # borrow grain away from the diagonal edge
    plate = RL.make_plate(C, fg, clean, low=diagonal_low(C, fg, ts))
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

    fr = cv2.dilate(frame_m, np.ones((7, 7), np.uint8)).astype(np.float32)
    take("frame", fr, kind="frame")
    for i, r in enumerate(SPARKLES):
        take(f"star{i}", rect_mask([r]), kind="sparkle")
    for name, rects in REGIONS.items():
        take(name, rect_mask(rects), solid=name in SOLID)

    # the two halves of the paper, for the opening
    tp = cv2.GaussianBlur(side_t(plate), (0, 0), 3)
    pa = np.clip((0.62 - tp) / 0.24, 0, 1)  # pink half incl. half the soft edge
    halves = {"pink": np.dstack([plate * pa[..., None], pa * 255.0]).astype(np.float32),
              "blue": np.dstack([plate * (1 - pa)[..., None], (1 - pa) * 255.0]).astype(np.float32)}
    paper = np.dstack([plate, np.full((H, W), 255.0, np.float32)]).astype(np.float32)
    box = (float(fx0), float(fy0), float(fx0 + fw - 1), float(fy0 + fh - 1))
    return sp, paper, halves, box


def frame_param(box):
    """0 at the top centre of the frame, 1 at the bottom centre, along either side."""
    x0, y0, x1, y1 = box
    cx = (x0 + x1) / 2
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx = np.minimum(np.abs(xx - x0), np.abs(xx - x1))
    top, bot = np.abs(yy - y0), np.abs(yy - y1)
    half = (cx - x0) * 2 + (y1 - y0)
    on_side = (dx < np.minimum(top, bot))
    p_top = np.abs(xx - cx)
    p_side = (cx - x0) + np.clip(yy - y0, 0, y1 - y0)
    p_bot = (cx - x0) + (y1 - y0) + (cx - x0 - np.abs(xx - cx))
    p = np.where(on_side, p_side, np.where(top < bot, p_top, p_bot))
    return (p / half).astype(np.float32)


def frame_point(box, k, side):
    x0, y0, x1, y1 = box
    cx = (x0 + x1) / 2
    hw, hh = cx - x0, y1 - y0
    d = k * (hw * 2 + hh)
    if d < hw:
        return cx + side * d, y0
    if d < hw + hh:
        return cx + side * hw, y0 + d - hw
    return cx + side * (hw - (d - hw - hh)), y1


if __name__ == "__main__":
    sp, paper, halves, box = build()
    print("frame box", box)
    for k, v in sp.items():
        print(f"{k:10s} {v.kind:8s} x={v.x:6.0f} y={v.y:6.0f} {v.w}x{v.h}")
