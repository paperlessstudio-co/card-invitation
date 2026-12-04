"""Layer extraction for the "oh baby" Baby Shower card (Hannah).

Soft blue watercolour sky with clouds, a sleeping moon on a cloud, stars and the
lettering. Every element is lifted off a rebuilt clean sky plate.
"""
import os
import numpy as np
import cv2
from PIL import Image

import layers as L
import megat_layers as MG
import rayyan_layers as RL
from megat_layers import rect_mask, alpha_vs, crop

ASSETS = os.path.join(L.ASSETS, "shower")
W, H = L.W, L.H
S = MG.S

NAVY = (52, 78, 116)
NAVY_HI = (66, 94, 136)
GOLD = (206, 164, 96)
SKY = np.array([215.0, 229.0, 241.0], np.float32)

GUEST = "Hannah"
DAY = "Sunday"
DATE_LONG = "14 March 2027"
TIME = "2 pm"
VENUE = "The Nest Café"
CITY = "Subang"

SKY_STARS = [(400, 80, 430, 108), (205, 160, 245, 198), (138, 203, 160, 225), (72, 122, 92, 140),
             (643, 175, 675, 207), (777, 100, 812, 135), (234, 318, 252, 336), (725, 430, 755, 460),
             (843, 532, 860, 550), (196, 570, 212, 586), (75, 595, 102, 622), (853, 642, 888, 674),
             (48, 877, 92, 922), (843, 955, 878, 990), (47, 1205, 78, 1235), (215, 1386, 248, 1427),
             (405, 1395, 436, 1425), (582, 1457, 600, 1476)]
CLOUD_STARS = [(95, 1476), (857, 1498)]  # drawn on the bottom clouds: they twinkle with a glow only

# name -> (rects, mode); mode "moon" = only the yellow / face pixels, "rest" = whatever is left
REGIONS = {
    "rays": ([(520, 248, 580, 308)], None),
    "moon": ([(380, 202, 598, 408)], "moon"),
    "cloud_m": ([(322, 340, 612, 474)], None),
    "cloud_tl": ([(0, 286, 198, 468)], None),
    "cloud_tr": ([(716, 188, 941, 366)], None),
    "ohbaby": ([(176, 518, 828, 702)], None),
    "title1": ([(98, 716, 858, 818)], None),
    "title2": ([(212, 820, 778, 924)], None),
    "line_l": ([(128, 972, 430, 994)], None),
    "heart": ([(444, 952, 497, 1004)], None),
    "line_r": ([(510, 972, 812, 994)], None),
    "join1": ([(126, 1022, 818, 1078)], None),
    "join2": ([(202, 1078, 738, 1126)], None),
    "date": ([(202, 1184, 756, 1232)], None),
    "place": ([(142, 1236, 808, 1286)], None),
    "bank": ([(0, 1340, 941, 1672)], None),
}
SOLID = ("moon", "cloud_m", "cloud_tl", "cloud_tr", "bank")


def load_ref():
    im = np.array(Image.open(os.path.join(ASSETS, "reference.png")).convert("RGB"))
    up = cv2.resize(im, (W, round(MG.SRC_H * S)), interpolation=cv2.INTER_LANCZOS4)
    if up.shape[0] < H:
        up = np.concatenate([up, np.repeat(up[-1:], H - up.shape[0], axis=0)], axis=0)
    return np.clip(up[:H].astype(np.float32), 0, 255)


def sky_low(C, fg):
    """Smooth sky colour from the bare sky only (clouds and lettering excluded)."""
    r, b = C[..., 0], C[..., 2]
    m = ((b - r > 18) & (b - r < 55) & (C.mean(2) > 195)).astype(np.float32)
    m *= (cv2.dilate(fg, np.ones((27, 27), np.uint8)) == 0)
    num = cv2.GaussianBlur(C * m[..., None], (0, 0), 40)
    den = cv2.GaussianBlur(m, (0, 0), 40)[..., None]
    far = cv2.GaussianBlur(C * m[..., None], (0, 0), 200) / np.maximum(cv2.GaussianBlur(m, (0, 0), 200)[..., None], 1e-4)
    low = np.where(den > 0.05, num / np.maximum(den, 1e-4), far)
    return low.astype(np.float32), m


def build():
    C = load_ref()
    low0, skym = sky_low(C, np.zeros((H, W), np.uint8))
    d = np.sqrt(((C - low0) ** 2).sum(2))
    fg = (d > 11).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    known = rect_mask([r for rs, _ in REGIONS.values() for r in rs] + SKY_STARS) > 0.5
    ok = np.zeros(n, bool)
    ok[np.unique(lab[known & (lab > 0)])] = True
    keep = np.nonzero(((st[:, 4] >= 30) | (st[:, 4] >= 3)) & ok)[0]
    fg = np.isin(lab, keep[keep > 0]).astype(np.uint8)
    # soft watercolour cloud edges fade out slowly: take a wider rim around the clouds
    # (the lettering also has a faint light halo) -> take a wider rim around everything
    rim = cv2.dilate((fg & known).astype(np.uint8), np.ones((13, 13), np.uint8)) & (d > 4) & known
    fg |= rim.astype(np.uint8)

    yellow = ((C[..., 0] - C[..., 2] > 22) | (C.mean(2) < 170)).astype(np.uint8)  # moon body, face lines
    yellow = cv2.morphologyEx(yellow, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))

    sil = {}
    for nm in SOLID:
        r = rect_mask(REGIONS[nm][0]) > 0.5
        base = fg & r
        if nm == "moon":
            base = base & (yellow > 0)
        if nm == "moon":  # a crescent: close small gaps only, never fill its hollow
            m = cv2.morphologyEx(base.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)) & r
        else:
            m = cv2.morphologyEx(base.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((21, 21), np.uint8))
            ff = m.copy()
            cv2.floodFill(ff, np.zeros((H + 2, W + 2), np.uint8), (0, 0), 1)
            m = (m | (ff == 0)) & r
        sil[nm] = cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        fg |= m.astype(np.uint8)

    low, _ = sky_low(C, fg)
    clean = skym * (cv2.dilate(fg, np.ones((15, 15), np.uint8)) == 0)
    plate = RL.make_plate(C, fg, clean.astype(np.float32), low=low)
    fgd = cv2.GaussianBlur(cv2.dilate(fg, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1.0)
    sp = {}
    used = np.zeros((H, W), np.float32)

    def take(name, region, solid=False, kind="content"):
        nonlocal used
        soft = cv2.GaussianBlur(region, (0, 0), 4)
        reg = np.minimum(np.maximum(soft, region * (soft > 0.5)), fgd) * (1 - used)
        full = alpha_vs(C, plate, reg, solid)
        if solid:  # soft watercolour edges: keep even the faintest edge, so nothing darkens around them
            diff = C - plate
            amin = np.clip(np.max(np.maximum(-diff / np.maximum(plate, 1), diff / np.maximum(255.0 - plate, 1.0)), axis=2), 0, 1)
            a = np.maximum(full[..., 3] / 255.0, amin * reg)
            full = np.dstack([np.clip(C - (1 - a[..., None]) * plate, 0, None).clip(max=a[..., None] * 255.0), a * 255.0]).astype(np.float32)
            hs = sil[name] & (used < 0.5)
            full[hs, :3] = C[hs]
            full[hs, 3] = 255.0
        used = np.maximum(used, (region > 0.5).astype(np.float32) * (fgd > 0.05) * (full[..., 3] > 20 if solid else 1))
        s = crop(name, full, kind=kind)
        sp[name] = s
        return s

    for i, r in enumerate(SKY_STARS):
        take(f"star{i}", rect_mask([r]), kind="sparkle")
    for name, (rects, mode) in REGIONS.items():
        region = rect_mask(rects)
        if mode == "moon":
            region = region * cv2.GaussianBlur((cv2.dilate(yellow, np.ones((13, 13), np.uint8)) > 0).astype(np.float32), (0, 0), 1.5)
        take(name, region, solid=name in SOLID, kind="cloud" if name in ("cloud_tl", "cloud_tr", "bank") else "content")
    paper = np.dstack([plate, np.full((H, W), 255.0, np.float32)]).astype(np.float32)
    return sp, paper


if __name__ == "__main__":
    sp, paper = build()
    for k, v in sp.items():
        print(f"{k:10s} {v.kind:8s} x={v.x:6.0f} y={v.y:6.0f} {v.w}x{v.h}")
