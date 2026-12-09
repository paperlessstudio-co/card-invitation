# Cut the florals out of the Canva plate.
#  - background (plaster) model by normalized convolution
#  - flower matte from chroma + "brighter than plaster" + "much darker than plaster" (leaves/stems)
#  - plaster shadows become a real semi-transparent shadow layer (falls naturally on cards)
#  - enclosed petal holes filled; colour decontaminated at edges
# Outputs: florals_fg.png (RGBA) and plaster_bg.png (clean plate without flowers)
import sys, numpy as np, cv2
src, out_fg, out_bg = sys.argv[1:4]
img = cv2.imread(src).astype(np.float32) / 255
lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
H, W = img.shape[:2]
ref = lab[700:1200, 40:400].reshape(-1, 3)
mu, sd = ref.mean(0), ref.std(0)

def metric(lab, bg):
    d = lab - bg
    bright = np.maximum(d[..., 0], 0)               # petals brighter than plaster
    dark = np.maximum(-d[..., 0] - 22, 0)            # leaves / stems far darker than any plaster shadow
    chroma = np.hypot(d[..., 1], d[..., 2]) * 2.4    # green foliage, golden orchid lips, warm rose centres
    return np.sqrt(bright ** 2 + dark ** 2 + chroma ** 2)

mask = (np.linalg.norm((lab - mu) / np.maximum(sd, 1e-3) * [.6, 1.6, 1.6], axis=2) < 3.2).astype(np.float32)
for _ in range(3):
    num = cv2.GaussianBlur(lab * mask[..., None], (0, 0), 45); den = cv2.GaussianBlur(mask, (0, 0), 45)[..., None]
    bg = num / np.maximum(den, 1e-4)
    m = metric(lab, bg)
    mask = ((m < 6) & (lab[..., 0] > bg[..., 0] - 22)).astype(np.float32)
# the plaster model in shadowed areas is darker than the true lit plaster; use a lit reference for L
bgL = np.maximum(bg[..., 0], cv2.GaussianBlur(bg[..., 0], (0, 0), 120))
bg_lit = bg.copy(); bg_lit[..., 0] = bgL

fa = np.clip((m - 6) / 8, 0, 1)
hard = (fa > .5).astype(np.uint8)
n, lbl, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(hard, cv2.MORPH_CLOSE, np.ones((21, 21), np.uint8)))
keep = np.zeros_like(hard)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] > 700: keep[lbl == i] = 1
fa *= keep
# fill only enclosed holes (shaded petals that read like plaster)
big = cv2.morphologyEx((fa > .5).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
inv = (1 - big).astype(np.uint8); n2, l2, st2, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
holes = np.zeros_like(big)
for i in range(1, n2):
    if st2[i, cv2.CC_STAT_AREA] < 25000: holes[l2 == i] = 1
fa = np.maximum(fa, cv2.GaussianBlur((big | holes).astype(np.float32), (0, 0), 1.2))
fa = cv2.GaussianBlur(fa, (0, 0), .8); fa[fa < .03] = 0

# shadow layer: how much darker than lit plaster, only near the florals
near = cv2.GaussianBlur(cv2.dilate(keep, np.ones((61, 61), np.uint8)).astype(np.float32), (0, 0), 20)
sh = np.clip((bgL - lab[..., 0]) / bgL * 1.5, 0, .55) * near * (1 - fa)

bgr = cv2.cvtColor(bg_lit, cv2.COLOR_LAB2BGR)
fg = np.clip((img - (1 - fa[..., None]) * bgr) / np.maximum(fa[..., None], .05), 0, 1)
fg = np.where(fa[..., None] > .9, img, fg)
shadow_col = np.array([36, 47, 61], np.float32) / 255  # BGR deep warm brown
A = fa + sh * (1 - fa)
C = (fg * fa[..., None] + shadow_col * (sh * (1 - fa))[..., None]) / np.maximum(A[..., None], 1e-4)
cv2.imwrite(out_fg, np.dstack([(np.clip(C, 0, 1) * 255).astype(np.uint8), (np.clip(A, 0, 1) * 255).astype(np.uint8)]))

# clean plate
tex = img[700:1200, 40:400]; tex = tex - cv2.GaussianBlur(tex, (0, 0), 25)
tile = np.tile(tex, (H // tex.shape[0] + 2, W // tex.shape[1] + 2, 1))[:H, :W]
plate = np.clip(bgr + tile, 0, 1)
mm = cv2.GaussianBlur(cv2.dilate(np.maximum(fa, (sh > .02).astype(np.float32)), np.ones((25, 25))), (0, 0), 10)[..., None]
cv2.imwrite(out_bg, (np.clip(img * (1 - mm) + plate * mm, 0, 1) * 255).astype(np.uint8))
print('flower coverage %.3f  shadow mean %.3f' % (fa.mean(), sh.mean()))
