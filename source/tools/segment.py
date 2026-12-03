"""Build alpha masks (original 941x1672 space) for the parallax layers.
  frame_mask.png : gold arch, crown, scroll ornaments and the two thin gold rods
  roses_mask.png : foreground rose clusters (bottom-left / bottom-right)"""
import sys, cv2, numpy as np
src, outdir = sys.argv[1], sys.argv[2]
im = cv2.imread(src); H, W = im.shape[:2]
lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); L, A, B = lab[...,0], lab[...,1]-128, lab[...,2]-128
def poly(pts):
    m = np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array(pts,np.int32)],255); return m
def fill_holes(m, max_hole=2500):
    # fill only small enclosed holes (never the big arch interior)
    inv = cv2.bitwise_not(m); n, lbl, st, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    out = m.copy()
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < max_hole: out[lbl == i] = 255
    return out
# ---------- gold frame ----------
gold = ((B > 15) & (B > A + 4)).astype(np.uint8)*255
region = np.zeros((H,W),np.uint8); region[0:640,:] = 255          # arch + ornaments
region[560:985, 38:56] = 255; region[560:885, 888:904] = 255     # rods
gold &= region
gold = cv2.morphologyEx(gold, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
# keep components that are big (arch is one piece, crown/rods connect)
n, lbl, st, _ = cv2.connectedComponentsWithStats(gold)
keep = np.zeros_like(gold)
for i in range(1,n):
    if st[i, cv2.CC_STAT_AREA] > 400: keep[lbl==i] = 255
keep = fill_holes(keep, 250)
keep = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3)))
cv2.imwrite(f'{outdir}/frame_mask_raw.png', keep)
# ---------- roses (hand-traced silhouettes, traced on a 2x crop at y>=1380) ----------
def tr(pts, x0): return [(x0 + X/2 if x0 == 0 else 620 + (X-720)/2, 1380 + Y/2) for X, Y in pts]
L_pts = [(0,38),(30,42),(48,52),(62,50),(80,68),(84,108),(70,128),(85,140),(112,146),(162,148),(198,190),(232,196),(236,214),
         (204,250),(196,292),(214,304),(300,316),(330,336),(408,338),(404,390),(372,420),(386,438),(452,436),(496,476),
         (520,516),(600,522),(614,560),(604,600),(0,600)]
R_pts = [(1362,28),(1336,32),(1296,40),(1284,80),(1302,106),(1262,134),(1210,144),(1204,176),(1180,200),(1126,258),
         (1110,330),(1080,342),(1000,344),(964,356),(984,402),(958,410),(914,440),(904,500),(800,504),(764,540),(758,600),(1362,600)]
k2 = poly(tr(L_pts, 0)) | poly(tr(R_pts, 1))
k2 = cv2.erode(k2, np.ones((3,3),np.uint8))
cv2.imwrite(f'{outdir}/roses_mask_raw.png', k2)
print('ok')
