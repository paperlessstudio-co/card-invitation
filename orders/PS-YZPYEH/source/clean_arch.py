# Removes the sample text from the E02 arch (1080x1920 website still) -> plates/arch_clean.png
import numpy as np, cv2
from PIL import Image
a = np.asarray(Image.open('plates/e02_orig.png').convert('RGB')).astype(np.float32)
H, W = a.shape[:2]
yy, xx = np.mgrid[0:H, 0:W]
cx, cy, r = 540, 594, 379
region = ((yy >= cy) & (xx >= 161) & (xx <= 919) & (yy <= 1560)) | ((yy < cy) & ((xx - cx) ** 2 + (yy - cy) ** 2 <= r * r))
region &= ~((xx > 846) & (yy > 1320))   # white rose, bottom right
region &= ~((xx > 760) & (yy > 1505))   # big flower
g = a.mean(2)
# local background: lightest nearby (closing removes thin dark strokes), then smooth
bg = cv2.morphologyEx(a, cv2.MORPH_DILATE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
bg = cv2.GaussianBlur(bg, (0, 0), 18)
txt = region & (g < bg.mean(2) - 6)
txt = cv2.dilate(txt.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
txt &= region
# fill: large-scale smooth cream estimated from non-text pixels of the region
m = (region & ~txt).astype(np.float32)
num = cv2.GaussianBlur(a * m[..., None], (0, 0), 25)
den = cv2.GaussianBlur(m, (0, 0), 25)[..., None] + 1e-6
fill = num / den
rng = np.random.default_rng(1)
fill += rng.normal(0, 1.2, fill.shape).astype(np.float32)
soft = cv2.GaussianBlur(txt.astype(np.float32), (0, 0), 2)[..., None]
soft = np.clip(soft * 1.6, 0, 1) * region[..., None]
out = a * (1 - soft) + fill * soft
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save('plates/arch_clean.png')
Image.fromarray((txt * 255).astype(np.uint8)).save('/tmp/claude-0/s/926865753071/scratchpad/e02/txtmask.png')
