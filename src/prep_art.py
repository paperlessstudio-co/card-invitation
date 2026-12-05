"""Prepare illustration layers from the supplied reference card.

Outputs (assets/art/):
  plate_clean.png  - the card art with all printed text removed (inpainted)
  plate_bg.png     - sky + distant meadow only (trees/foreground filled in)
  layer_trees.png  - RGBA: the two framing trees + foliage (for parallax / sway)
  layer_front.png  - RGBA: bottom flowers and grass (closest layer)
"""
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "assets" / "art"

src = cv2.imread(str(ART / "reference_card.png"))
H, W = src.shape[:2]
gray = cv2.cvtColor(src, cv2.COLOR_BGR2GRAY).astype(np.float32)

# ---------- 1. text mask ----------
bg = cv2.medianBlur(gray.astype(np.uint8), 41).astype(np.float32)
diff = bg - gray
mask = np.zeros((H, W), np.uint8)
# text block region (title .. venue)
x0, x1, y0, y1 = 236, 792, 300, 1250
region = (diff > 9).astype(np.uint8) * 255
mask[y0:y1, x0:x1] = region[y0:y1, x0:x1]
# pills (MASA / VENUE) and divider lines are explicit shapes
for (a, b, c, d) in [(405, 990, 625, 1045), (400, 1135, 625, 1190)]:
    cv2.rectangle(mask, (a, b), (c, d), 255, -1)
for (a, b, c, d) in [(240, 372, 790, 388), (240, 852, 790, 866), (276, 1010, 750, 1024), (276, 1155, 750, 1169)]:
    cv2.rectangle(mask, (a, b), (c, d), 255, -1)
# remnant of the "l" of Daniyal just outside the text box
cv2.circle(mask, (798, 653), 13, 255, -1)
mask = cv2.dilate(mask, np.ones((7, 7), np.uint8), iterations=2)

clean = cv2.inpaint(src, mask, 9, cv2.INPAINT_TELEA)
# soften the inpainted area to remove streaks, then re-add paper grain
soft = cv2.GaussianBlur(clean, (0, 0), 14)
m3 = cv2.GaussianBlur(mask, (0, 0), 6).astype(np.float32)[..., None] / 255.0
clean = (clean * (1 - m3) + soft * m3)
rng = np.random.default_rng(7)
grain = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.2)[..., None] * 3.0
clean = np.clip(clean + grain * m3, 0, 255).astype(np.uint8)
cv2.imwrite(str(ART / "plate_clean.png"), clean)
cv2.imwrite(str(ROOT / "build" / "debug_textmask.png"), mask) if (ROOT / "build").exists() else None

# ---------- 2. tree / foreground masks ----------
hsv = cv2.cvtColor(clean, cv2.COLOR_BGR2HSV).astype(np.float32)
lab = cv2.cvtColor(clean, cv2.COLOR_BGR2LAB).astype(np.float32)
# "paper" colour of the sky
paper = np.median(lab[350:900, 380:650].reshape(-1, 3), axis=0)
dist = np.linalg.norm(lab - paper, axis=2)

yy, xx = np.mgrid[0:H, 0:W]
# trees: strongly coloured pixels in the side bands; the band narrows lower down
left_edge = np.interp(yy, [0, 300, 700, 1536], [470, 300, 230, 170])
right_edge = np.interp(yy, [0, 300, 700, 1536], [560, 700, 800, 860])
side = (xx < left_edge) | (xx > right_edge)
tree = ((dist > 22) & side & (yy < 1330)).astype(np.float32)
tree = cv2.morphologyEx(tree, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
tree = cv2.GaussianBlur(tree, (0, 0), 2.0)
tree = np.clip((tree - 0.15) / 0.6, 0, 1)

front = ((dist > 18) & (yy > 1240)).astype(np.float32)
front = cv2.morphologyEx(front, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
front = cv2.GaussianBlur(front, (0, 0), 2.0)
front = np.clip((front - 0.15) / 0.6, 0, 1) * np.clip((yy - 1240) / 60.0, 0, 1)


def fill_holes(m, max_area=4000):
    b = (m > 0.5).astype(np.uint8)
    inv = 1 - b
    n, lab_, stats, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    for i in range(1, n):
        x, y, w, h, area = stats[i]
        if area < max_area and x > 0 and x + w < W:
            b[lab_ == i] = 1
    return np.maximum(m, cv2.GaussianBlur(b.astype(np.float32), (0, 0), 1.5))


tree = fill_holes(tree)
front = fill_holes(front) * np.clip((yy - 1240) / 60.0, 0, 1)


def rgba(img, a):
    out = np.dstack([img, (a * 255).astype(np.uint8)])
    return out


cv2.imwrite(str(ART / "layer_trees.png"), rgba(clean, tree))
cv2.imwrite(str(ART / "layer_front.png"), rgba(clean, front))

# ---------- 3. background plate: fill the trees with sky-coloured paint ----------
hole = (np.maximum(tree, front) > 0.05).astype(np.uint8) * 255
hole = cv2.dilate(hole, np.ones((5, 5), np.uint8), iterations=3)
# a softly blurred copy of the art itself: layer edges vanish, and the small sway
# of the trees only ever reveals a soft echo of the same foliage
fill = cv2.GaussianBlur(clean.astype(np.float32), (0, 0), 6)
hm = cv2.GaussianBlur(hole, (0, 0), 4).astype(np.float32)[..., None] / 255.0
bgp = (clean * (1 - hm) + fill * hm)
bgp = np.clip(bgp + grain * hm, 0, 255).astype(np.uint8)
cv2.imwrite(str(ART / "plate_bg.png"), bgp)
print("done", W, H)
