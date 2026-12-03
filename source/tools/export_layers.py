"""Build final 2160x3840 parallax layers + ornament assets from the 4x upscales.
python export_layers.py master_x4.png back_x4.png segdir outdir"""
import sys, cv2, numpy as np
from PIL import Image
mx, bx, segdir, out = sys.argv[1:5]
W, H = 2160, 3840; sx = W / 941; sy = H / 1672
rs = lambda im: cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)
M = rs(cv2.imread(mx)); B = rs(cv2.imread(bx))
cv2.imwrite(f'{out}/layer_back.jpg', B, [cv2.IMWRITE_JPEG_QUALITY, 94])
lab = cv2.cvtColor(M, cv2.COLOR_BGR2LAB).astype(np.float32); A_, B_ = lab[..., 1] - 128, lab[..., 2] - 128
def up(m): return cv2.resize(m, (W, H), interpolation=cv2.INTER_LINEAR)
def rgba(img, a, name):
    al = (np.clip(a, 0, 1) * 255).astype(np.uint8); img = img.copy(); img[al == 0] = 0
    cv2.imwrite(f'{out}/{name}', np.dstack([img, al]), [cv2.IMWRITE_PNG_COMPRESSION, 9])
# ---- frame: colour-refined gold at full res ----
fl = up(cv2.imread(f'{segdir}/frame_mask_raw.png', 0))
near = cv2.dilate(fl, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))) > 127
core = cv2.erode(fl, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) > 127
gold = (B_ > 12) & (B_ > A_ + 3)
# dark outline strokes of the ornament (brown) next to gold
dark = lab[..., 0] < 150
fm = ((gold | dark) & near) | core
fm = cv2.morphologyEx(fm.astype(np.uint8) * 255, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
fa = cv2.GaussianBlur(fm, (0, 0), 0.9).astype(np.float32) / 255
rgba(M, fa, 'layer_frame.png')
# ---- roses ----
rl = up(cv2.imread(f'{segdir}/roses_mask_raw.png', 0))
ra = cv2.GaussianBlur(rl, (0, 0), 2.2).astype(np.float32) / 255
rgba(M, ra, 'layer_roses.png')
# ---- ornaments cut from the artwork by difference matting against the clean plate ----
def cut(box, name, thr=(6, 28)):
    x0, y0, x1, y1 = [int(v) for v in (box[0] * sx, box[1] * sy, box[2] * sx, box[3] * sy)]
    I = M[y0:y1, x0:x1].astype(np.float32); Bk = B[y0:y1, x0:x1].astype(np.float32)
    li = cv2.cvtColor(M[y0:y1, x0:x1], cv2.COLOR_BGR2LAB).astype(np.float32); lb = cv2.cvtColor(B[y0:y1, x0:x1], cv2.COLOR_BGR2LAB).astype(np.float32)
    d = np.sqrt(((li - lb) ** 2).sum(2)); a = np.clip((d - thr[0]) / (thr[1] - thr[0]), 0, 1)
    a = cv2.GaussianBlur(a, (0, 0), 0.6)
    F = Bk + (I - Bk) / np.maximum(a[..., None], 0.08)
    rgba(np.clip(F, 0, 255).astype(np.uint8), a, name)
cut((405, 485, 527, 557), 'crown_small.png')
cut((148, 678, 196, 734), 'sparkle.png')
print('layers exported')
