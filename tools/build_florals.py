# Build the floral foreground cut-outs and the clean plaster plate from assets/florals_plate.png
#   build/fg_roses.png, build/fg_cluster.png  (AI matte via rembg isnet-general-use, per floral group)
#   build/plaster_clean.jpg                   (soft-lit plaster with texture borrowed from a clean patch)
import numpy as np, cv2
from rembg import remove, new_session
from PIL import Image
im = Image.open('assets/florals_plate.png').convert('RGB'); W, H = im.size; arr = np.asarray(im)
s = new_session('isnet-general-use')
def tile(box, inner_edges):
    x0, y0, x1, y1 = box
    a = np.asarray(remove(im.crop(box), session=s, only_mask=True), np.float32) / 255
    a = np.clip((a - .12) / .7, 0, 1); h, w = a.shape; yy, xx = np.mgrid[0:h, 0:w]; f = np.ones_like(a)
    for side in inner_edges:
        d = {'l': xx, 'r': w - 1 - xx, 't': yy, 'b': h - 1 - yy}[side]; f = np.minimum(f, np.clip(d / 40, 0, 1))
    A = np.zeros((H, W), np.float32); A[y0:y1, x0:x1] = a * f; return A
roses = tile((380, 0, 1080, 560), 'lb')
cluster = np.maximum(tile((0, 1220, 760, 1920), 'tr'), tile((0, 1500, 520, 1920), 'tr'))
for name, A in [('fg_roses', roses), ('fg_cluster', cluster)]:
    Image.fromarray(np.dstack([arr, (A * 255).astype(np.uint8)]), 'RGBA').save(f'build/{name}.png')
img = arr[..., ::-1].astype(np.float32) / 255
patch = img[700:1200, 40:400]; base = patch.reshape(-1, 3).mean(0)
def layer(scale, sig, shift):
    hp = patch - cv2.GaussianBlur(patch, (0, 0), sig)
    t = np.concatenate([hp, hp[:, ::-1]], 1); t = np.concatenate([t, t[::-1]], 0)
    t = np.roll(cv2.resize(t, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC), shift, (0, 1))
    return np.tile(t, (H // t.shape[0] + 1, W // t.shape[1] + 1, 1))[:H, :W]
tex = cv2.GaussianBlur(.4 * layer(1.35, 18, (0, 0)) + .35 * layer(2.1, 30, (217, 143)), (0, 0), .7)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
light = 1.04 - 0.09 * np.hypot((xx - 330) / 1100, (yy - 520) / 1500)
cv2.imwrite('build/plaster_clean.jpg', (np.clip(base * light[..., None] + tex, 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
print('florals + plaster built')
