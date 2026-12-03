"""Step 0 — 2x super-resolution of the key art (EDSR) so the layers stay crisp at 1080x1920 and 2160x3840.
usage: python3 upscale.py <EDSR_x2.pb>   (model: github.com/Saafke/EDSR_Tensorflow)"""
import os, sys, cv2, numpy as np
ROOT = os.path.dirname(os.path.abspath(__file__))
im = cv2.imread(os.path.join(ROOT, "assets", "key_art_reference.png"))
sr = cv2.dnn_superres.DnnSuperResImpl_create()
sr.readModel(sys.argv[1]); sr.setModel("edsr", 2)
H, W = im.shape[:2]; T, P = 320, 12
out = np.zeros((H * 2, W * 2, 3), np.uint8)
for y in range(0, H, T):
    for x in range(0, W, T):
        y0, x0 = max(0, y - P), max(0, x - P)
        y1, x1 = min(H, y + T + P), min(W, x + T + P)
        u = sr.upsample(im[y0:y1, x0:x1])
        oy, ox = (y - y0) * 2, (x - x0) * 2
        h, w = (min(H, y + T) - y) * 2, (min(W, x + T) - x) * 2
        out[y * 2:y * 2 + h, x * 2:x * 2 + w] = u[oy:oy + h, ox:ox + w]
        print(y, x, flush=True)
os.makedirs(os.path.join(ROOT, "build"), exist_ok=True)
cv2.imwrite(os.path.join(ROOT, "build", "key_art_2x.png"), out)
