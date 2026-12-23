# Mocha & Ivory -> Teal green, Cream & Purple (keeps every pixel's lightness and shading; only hue/chroma move)
#   python3 recolour.py in.png out.png [scale]   (scale: 1 = 1080x1920 coordinates, 2/3 = 720x1280 video frames)
import sys, numpy as np, cv2
from PIL import Image
from lch import to_lab, to_rgb
src, dst = sys.argv[1], sys.argv[2]
s = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(np.float64) / 255
H, W = a.shape[:2]
lab = to_lab(a); L = lab[..., 0]; C = np.hypot(lab[..., 1], lab[..., 2]); h = np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360
def band(h0, w):  # soft hue band
    d = np.abs((h - h0 + 180) % 360 - 180); return np.clip(1 - (d - w) / 12, 0, 1)
def smooth(x, lo, hi): return np.clip((x - lo) / (hi - lo), 0, 1)
# flower boxes (1080x1920 coords) where warm pinks/terracotta become purple
fl = np.zeros((H, W), np.float32)
boxes = [(0, 170, 150, 450), (330, 0, 450, 110), (540, 1600, 730, 1820), (950, 1610, 1080, 1800), (160, 0, 260, 60)] if 'arch' in sys.argv[4:] else []
for x0, y0, x1, y1 in [tuple(int(v * s) for v in b) for b in boxes]:
    fl[y0:y1, x0:x1] = 1
fl = cv2.GaussianBlur(fl, (0, 0), 6 * s)
# all flower clusters (white ones too): inside them only the leather-coloured darks are background
fr = np.zeros((H, W), np.float32)
regions = [(0, 0, 640, 250), (0, 0, 150, 432), (840, 1300, 1080, 1920), (520, 1480, 1080, 1920)] if 'arch' in sys.argv[4:] else []
for x0, y0, x1, y1 in [tuple(int(v * s) for v in b) for b in regions]:
    fr[y0:y1, x0:x1] = 1
fr = cv2.GaussianBlur(fr, (0, 0), 4 * s)
yy, xx = np.mgrid[0:H, 0:W] / s
arch = np.zeros((H, W), np.float32)
if 'arch' in sys.argv[4:]:
    arch = (((yy >= 594) & (xx >= 108) & (xx <= 972) & (yy <= 1757)) | ((yy < 594) & ((xx - 540) ** 2 + (yy - 594) ** 2 <= 432 ** 2))).astype(np.float32)
    arch = cv2.GaussianBlur(arch, (0, 0), 1.2 * s) * (1 - np.clip(fl * 1.5, 0, 1))
leatherish = band(47, 16) * smooth(C, 0.03, 0.045) * np.clip((0.40 - L) / 0.05, 0, 1)
open_bg = band(50, 26) * smooth(C, 0.015, 0.03) * np.clip((0.60 - L) / 0.06, 0, 1)
if 'arch' in sys.argv[4:]:
    # light specks (bokeh) too, but not the gold dashed stitching around the edge
    stitch = ((np.abs(xx - 37.5) < 5) | (np.abs(xx - 1042) < 6) | (np.abs(yy - 37.5) < 5) | (np.abs(yy - 1881.5) < 5)).astype(np.float32)
    open_bg = np.maximum(open_bg, band(50, 26) * smooth(C, 0.015, 0.03) * np.clip((0.85 - L) / 0.06, 0, 1) * (1 - stitch))
leather = (open_bg * (1 - fr) + leatherish * fr) * (1 - arch)
# bottom-right cluster: champagne instead of purple (owner, rev 1), so it blends with the white blooms and the arch
bt = np.zeros((H, W), np.float32)
for x0, y0, x1, y1 in [tuple(int(v * s) for v in b) for b in ([(540, 1600, 730, 1820), (950, 1610, 1080, 1800)] if 'arch' in sys.argv[4:] else [])]:
    bt[y0:y1, x0:x1] = 1
bt = cv2.GaussianBlur(bt, (0, 0), 6 * s)
# the flowers' own silhouette (light warm petals, holes and crevices filled), so the leather around them stays teal
core = ((L > 0.38) & (band(42, 18) > 0.5) & (C > 0.03) & (bt > 0.5)).astype(np.uint8)
core = cv2.morphologyEx(core, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(11 * s) | 1,) * 2))
cnts, _ = cv2.findContours(core, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
sil = np.zeros_like(core); cv2.drawContours(sil, [c for c in cnts if cv2.contourArea(c) > 400 * s * s], -1, 1, -1)
sil = cv2.GaussianBlur(sil.astype(np.float32), (0, 0), 1.5 * s)
leatherlike = band(52, 6) * smooth(C, 0.05, 0.06) * np.clip((0.37 - L) / 0.04, 0, 1)
champ = band(42, 24) * smooth(C, 0.02, 0.035) * sil * bt * (1 - leatherlike)
leather = leather * (1 - champ)
flower = band(44, 14) * smooth(C, 0.03, 0.045) * smooth(L, 0.33, 0.40) * fl * (1 - bt) * (1 - leather) * (1 - arch)
# targets
def move(hue, cmul, lmul=1.0, lshift=0.0):
    r = np.radians(hue); c = C * cmul
    return np.stack([L * lmul + lshift, c * np.cos(r), c * np.sin(r)], -1)
teal = move(190, 0.95, 1.06, 0.01)
lightfl = smooth(L, 0.62, 0.75)
purple = move(305, 1.35) * (1 - lightfl[..., None]) + move(308, 1.0) * lightfl[..., None]
out = lab.copy()
out = out * (1 - leather[..., None]) + teal * leather[..., None]
out = out * (1 - flower[..., None]) + purple * flower[..., None]
cc = np.maximum(C * 0.75, 0.04)
champagne = np.stack([0.42 + 0.56 * L, cc * np.cos(np.radians(76)), cc * np.sin(np.radians(76))], -1)
out = out * (1 - champ[..., None]) + champagne * champ[..., None]
Image.fromarray((np.clip(to_rgb(out), 0, 1) * 255 + .5).astype(np.uint8)).save(dst)
