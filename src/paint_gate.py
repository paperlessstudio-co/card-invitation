"""Give the baked gate PNGs a watercolour finish: pigment blooms, paper grain, soft edges."""
import glob
from pathlib import Path

import cv2
import numpy as np

ART = Path(__file__).resolve().parent.parent / "assets" / "art"
rng = np.random.default_rng(3)
for f in sorted(glob.glob(str(ART / "gate_*.png"))):
    if f.endswith("_raw.png"):
        continue
    raw = f.replace(".png", "_raw.png")
    if not Path(raw).exists():
        Path(f).rename(raw)
    im = cv2.imread(raw, cv2.IMREAD_UNCHANGED).astype(np.float32)
    h, w = im.shape[:2]
    rgb, a = im[..., :3], im[..., 3:] / 255.0

    def noise(scale, sigma):
        n = rng.normal(0, 1, (h // scale + 2, w // scale + 2)).astype(np.float32)
        n = cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC)
        return cv2.GaussianBlur(n, (0, 0), sigma)

    bloom = noise(40, 8)
    bloom /= (np.abs(bloom).max() + 1e-6)
    grain = noise(2, 0.8)
    grain /= (np.abs(grain).max() + 1e-6)
    # pigment variation (blotchy light/dark washes) + fine paper granulation
    rgb = rgb * (1 + 0.13 * bloom[..., None]) * (1 + 0.05 * grain[..., None])
    # slightly lift toward warm paper so it matches the meadow art
    paper = np.array([214, 233, 244], np.float32)  # BGR of #f4e9d6
    rgb = rgb * 0.88 + paper * 0.12
    # soft painterly blur, edge darkening where alpha changes
    rgb = cv2.GaussianBlur(rgb, (0, 0), 0.9)
    edge = cv2.morphologyEx(a[..., 0], cv2.MORPH_GRADIENT, np.ones((5, 5), np.uint8))
    rgb = rgb * (1 - 0.18 * cv2.GaussianBlur(edge, (0, 0), 1.5)[..., None])
    a2 = cv2.GaussianBlur(a, (0, 0), 0.7)[..., None] if a.ndim == 2 else cv2.GaussianBlur(a[..., 0], (0, 0), 0.7)[..., None]
    out = np.dstack([np.clip(rgb, 0, 255), np.clip(a2 * 255, 0, 255)]).astype(np.uint8)
    cv2.imwrite(f, out)
    print("painted", Path(f).name)
