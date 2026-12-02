# Extract layered RGBA assets from the (4x upscaled) master card.
import sys, json, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
src, outdir = sys.argv[1], sys.argv[2]
K = 4  # master->x4 scale
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
H, W, _ = im.shape
# --- paper estimate (low-res normalised convolution) ---
small = np.asarray(Image.open(src).convert('RGB').resize((W//K, H//K), Image.LANCZOS)).astype(np.float32)
ref = np.array([251, 243, 233], np.float32)
paper_m = (np.abs(small - ref).max(2) < 10).astype(np.float32)
num = np.stack([ndi.gaussian_filter(small[..., i]*paper_m, 30) for i in range(3)], -1)
den = ndi.gaussian_filter(paper_m, 30)[..., None] + 1e-4
bg_small = num/den
# where very few paper pixels, fall back to ref
bg_small = np.where(den > 0.05, bg_small, ref)
bg = np.asarray(Image.fromarray(np.clip(bg_small, 0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32)
np.save(f'{outdir}/paper_mean.npy', bg_small.reshape(-1, 3).mean(0))
# --- colour-to-alpha against local paper ---
a_dark = np.clip((bg - im)/np.maximum(bg, 1), 0, 1)
a_light = np.clip((im - bg)/np.maximum(255 - bg, 1), 0, 1)
alpha = np.maximum(a_dark, a_light).max(2)
# silhouette at master resolution: fill flower interiors, drop paper mottling
bgs = bg_small
ds = np.abs(small - bgs).max(2)
sil = ds > 11
sil = ndi.binary_closing(sil, structure=np.ones((5,5)), iterations=1)
sil_nofill = sil.copy()
sil = ndi.binary_fill_holes(sil)
lab, n = ndi.label(sil); sizes = ndi.sum(sil, lab, range(1, n+1))
sil = np.isin(lab, 1 + np.where(sizes >= 12)[0])
def up(m, grow):
    m2 = ndi.binary_dilation(m, iterations=grow) if grow > 0 else (ndi.binary_erosion(m, iterations=-grow) if grow < 0 else m)
    f = Image.fromarray((m2*255).astype(np.uint8)).resize((W, H), Image.BILINEAR)
    return ndi.gaussian_filter(np.asarray(f).astype(np.float32)/255, 3)
inner = up(sil, -1)   # solid interior
outer = up(sil, 1)    # clip mask for anti-aliased edges
A = np.maximum(alpha, inner) * outer
A = np.where(A < 0.02, 0, A)
thin = ndi.binary_opening(ds > 11, iterations=0) if False else (ds > 11)
A_thin = alpha * up(thin, 1)
A_thin = np.where(A_thin < 0.03, 0, A_thin)
def fg_of(A):
    Ae = np.maximum(A, 1e-3)[..., None]
    return np.clip((im - (1 - Ae)*bg)/Ae, 0, 255)
FG = fg_of(A)
# --- region masks (master coords) ---
Y, X = np.mgrid[0:H, 0:W] / K
text_zone = (X > 172) & (X < 772) & (Y > 345) & ((Y < 1452) & (X < 600) | (Y < 1405))
# keep TL floral bits left of the Bismillah inside the text zone rectangle
text_zone &= ~((X < 283) & (Y < 420))
# frame lines to erase (re-drawn as vectors)
lines = ((X > 25) & (X < 95) & (Y > 597) & (Y < 975)) | ((X > 54) & (X < 66) & (Y > 531) & (Y < 600)) | ((X > 870) & (X < 898) & (Y > 790) & (Y < 1192))
keep = ~(text_zone | lines)
regions = {
  'tl': (Y < 600) & (X < 770),
  'tr': (Y < 480) & (X >= 770),
  'rmid': (Y >= 480) & (Y < 905) & (X >= 700),
  'lmid': (Y >= 600) & (Y < 1350) & (X < 300),
  'bl': (Y >= 1350) & (X < 300),
  'br': ((Y >= 905) & (X >= 700)) | ((Y >= 1440) & (X >= 300)),
}
meta = {'scale': K, 'size': [W, H], 'layers': {}}
def save(name, mask, Ause=A, FGuse=FG, despeckle=False):
    a = (Ause*mask)
    if despeckle:   # drop small fragments of neighbouring glyphs cut by the region edge
        on = a > 0.05
        lab, n = ndi.label(on, structure=np.ones((3, 3)))
        edge = ndi.binary_dilation(on, iterations=1) & ~ndi.binary_erosion(mask, iterations=2)
        sizes = ndi.sum(on, lab, range(1, n + 1))
        touch = ndi.maximum(edge, lab, range(1, n + 1))
        bad = [i + 1 for i in range(n) if touch[i] and sizes[i] < 6000]
        if bad:
            kill = ndi.binary_dilation(np.isin(lab, bad), iterations=3)
            a = a * ~kill
    ys, xs = np.where(a > 0.01)
    y0, y1, x0, x1 = ys.min(), ys.max()+1, xs.min(), xs.max()+1
    rgba = np.dstack([FGuse[y0:y1, x0:x1], a[y0:y1, x0:x1, None]*255]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(f'{outdir}/{name}.png')
    meta['layers'][name] = {'box': [int(x0), int(y0), int(x1), int(y1)]}
    print(name, x0, y0, x1, y1)
# Assign whole connected clusters (not rectangles) to layers, so no leaf or
# flower is ever split between two independently-moving layers.
ys_, xs_ = np.mgrid[0:H//K, 0:W//K]
keep_s = ~(((xs_ > 172) & (xs_ < 772) & (ys_ > 345) & ((ys_ < 1452) & (xs_ < 600) | (ys_ < 1405)) & ~((xs_ < 283) & (ys_ < 420)))
           | ((xs_ > 25) & (xs_ < 95) & (ys_ > 597) & (ys_ < 975)) | ((xs_ > 54) & (xs_ < 66) & (ys_ > 531) & (ys_ < 600)) | ((xs_ > 870) & (xs_ < 898) & (ys_ > 790) & (ys_ < 1192)))
comp = ndi.binary_dilation(sil_nofill | sil, iterations=2) & keep_s
lab, n = ndi.label(comp)
cents = ndi.center_of_mass(comp, lab, range(1, n + 1))
def region_of(cy, cx):
    for k, m in regions.items():
        if m[int(cy) * K, int(cx) * K]:
            return k
    return None
owner = {k: np.zeros(n + 1, bool) for k in regions}
for i, (cy, cx) in enumerate(cents):
    r = region_of(cy, cx)
    if r: owner[r][i + 1] = True
for k in regions:
    ms = owner[k][lab]
    mk = np.asarray(Image.fromarray((ms * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)) > 127
    save(k, mk & keep)
# Bismillah & rings: pure colour-to-alpha (thin artwork, no solid fill)
FG2 = fg_of(A_thin)
save('bismillah', (X > 283) & (X < 664) & (Y > 352) & (Y < 436), A_thin, FG2)
save('rings', (X > 418) & (X < 527) & (Y > 1192) & (Y < 1262), A_thin, FG2)
# couple names — the client's own lettering
amp_box = (X > 445) & (X < 532) & (Y < 892)
save('name_bride', (X > 262) & (X < 682) & (Y > 556) & (Y < 739), A_thin, FG2, True)
save('name_groom', (X > 212) & (X < 762) & (Y > 864) & ((Y < 1058) | ((X < 388) & (Y < 1080))) & ~amp_box, A_thin, FG2, True)
save('name_bride_ar', (X > 430) & (X < 540) & (Y > 736) & (Y < 795), A_thin, FG2, True)
save('name_groom_ar', (X > 385) & (X < 560) & (Y > 1058) & (Y < 1110), A_thin, FG2, True)
json.dump(meta, open(f'{outdir}/meta.json', 'w'), indent=1)

# downscale every layer to card resolution (2160 px wide) for the renderer
if len(sys.argv) > 3:
    layer_dir = sys.argv[3]; k = 2160 / W
    out = {'note': 'positions in 2160x3840 card pixels', 'layers': {}}
    for name, v in meta['layers'].items():
        x0, y0, x1, y1 = v['box']
        im = Image.open(f'{outdir}/{name}.png')
        w, h = round((x1 - x0) * k), round((y1 - y0) * k)
        im.resize((w, h), Image.LANCZOS).save(f'{layer_dir}/{name}.png', optimize=True)
        out['layers'][name] = {'x': x0 * k, 'y': y0 * k, 'w': w, 'h': h}
    json.dump(out, open(f'{layer_dir}/layers.json', 'w'), indent=1)
