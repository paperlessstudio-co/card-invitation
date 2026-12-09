# Run a salient-object matte on overlapping crops and merge with max(): each crop has one dominant floral group
import sys, numpy as np
from rembg import remove, new_session
from PIL import Image
src, out, model = sys.argv[1:4]
im = Image.open(src).convert('RGB'); W, H = im.size
s = new_session(model)
A = np.zeros((H, W), np.float32)
tiles = [(250, 0, 1080, 520), (520, 250, 1080, 800), (600, 600, 1080, 1150), (600, 950, 1080, 1500), (600, 1300, 1080, 1800),
         (0, 1220, 760, 1920), (0, 1500, 520, 1920), (80, 0, 640, 420)]
for (x0, y0, x1, y1) in tiles:
    m = remove(im.crop((x0, y0, x1, y1)), session=s, only_mask=True)
    a = np.asarray(m, np.float32) / 255
    # feather the crop border so seams don't show
    fy = np.minimum(np.arange(y1 - y0), np.arange(y1 - y0)[::-1]); fx = np.minimum(np.arange(x1 - x0), np.arange(x1 - x0)[::-1])
    w = np.clip(np.minimum.outer(fy, fx) / 30.0, 0, 1)
    if x1 == W: w = np.clip(np.minimum.outer(fy, np.arange(x1 - x0)) / 30.0, 0, 1)
    A[y0:y1, x0:x1] = np.maximum(A[y0:y1, x0:x1], a * w)
    print('tile', (x0, y0, x1, y1), a.mean().round(3))
np.save(out, A)
