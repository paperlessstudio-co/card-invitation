# Compose real botanical cut-outs into arrangements (transparent PNG assets)
import numpy as np, cv2, os
from PIL import Image, ImageFilter
CUT = os.path.join(os.path.dirname(__file__), 'cut')
_cache = {}
def clean(im):
    a = np.array(im)[..., 3]
    m = (a > 100).astype(np.uint8)
    n, lb, st, _ = cv2.connectedComponentsWithStats(m, 8)
    if n <= 2: return im
    tot = st[1:, 4].sum(); big = st[1:, 4].max()
    drop = [i for i in range(1, n) if st[i, 4] < 0.03 * tot]
    if drop:
        arr = np.array(im); mask = np.isin(lb, drop)
        mask = cv2.dilate(mask.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
        keepzone = cv2.dilate((~np.isin(lb, [0] + drop) & (lb > 0)).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        arr[..., 3][mask & ~keepzone] = 0; im = Image.fromarray(arr)
    return im
def load(i):
    if i not in _cache: _cache[i] = clean(Image.open(f'{CUT}/{i}.png').convert('RGBA'))
    return _cache[i]
def heads(i, n=3, minfrac=0.004):
    """centres+radii of bloom blobs (non-green, saturated) in cut-out i"""
    im = np.array(load(i)); a = im[..., 3]
    hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_RGB2HSV)
    H, S, V = hsv[..., 0].astype(int) * 2, hsv[..., 1] / 255, hsv[..., 2] / 255
    green = (H > 50) & (H < 190)
    bloom = (a > 150) & (~green | (S < 0.12)) & ((S > 0.18) | (V > 0.85))
    bloom = cv2.morphologyEx(bloom.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    bloom = cv2.morphologyEx(bloom, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    nn, lb, st, cen = cv2.connectedComponentsWithStats(bloom, 8)
    tot = a.size; out = []
    for k in range(1, nn):
        if st[k, 4] < minfrac * tot: continue
        r = 0.5 * max(st[k, 2], st[k, 3])
        out.append((st[k, 4], cen[k][0], cen[k][1], r))
    out.sort(reverse=True)
    return [(x, y, r) for _, x, y, r in out[:n]]
def head(i, k=0, grow=1.7, feather=0.28):
    """soft circular crop around bloom k, with a bit of foliage"""
    hs = heads(i, 8)
    if not hs: return load(i)
    x, y, r = hs[min(k, len(hs) - 1)]; R = int(r * grow)
    im = load(i); W, H = im.size
    box = (int(x - R), int(y - R), int(x + R), int(y + R))
    c = Image.new('RGBA', (2 * R, 2 * R), (0, 0, 0, 0)); c.paste(im.crop(box), (0, 0))
    yy, xx = np.mgrid[0:2 * R, 0:2 * R]; d = np.sqrt((xx - R) ** 2 + (yy - R) ** 2) / R
    f = np.clip((1 - d) / feather, 0, 1); f = f * f * (3 - 2 * f)
    arr = np.array(c).astype(np.float32); arr[..., 3] *= f
    return Image.fromarray(arr.astype(np.uint8))
def shadow(im, blur=10, op=0.38, col=(10, 14, 6)):
    a = im.split()[3].filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * op))
    s = Image.new('RGBA', im.size, col + (0,)); s.putalpha(a); return s
class Canvas:
    def __init__(s, w, h): s.w, s.h = w, h; s.im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    def put(s, src, x, y, h=None, w=None, rot=0, flip=False, anchor='bottom', sh=True, bright=1.0, sat=1.0):
        im = src if isinstance(src, Image.Image) else load(src)
        if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        if h: sc = h / im.height
        else: sc = w / im.width
        im = im.resize((max(1, int(im.width * sc)), max(1, int(im.height * sc))), Image.LANCZOS)
        if bright != 1 or sat != 1:
            from PIL import ImageEnhance
            a = im.split()[3]; rgb = im.convert('RGB')
            rgb = ImageEnhance.Brightness(rgb).enhance(bright); rgb = ImageEnhance.Color(rgb).enhance(sat)
            im = rgb.convert('RGBA'); im.putalpha(a)
        W, H = im.size
        ax, ay = (W / 2, H) if anchor == 'bottom' else (W / 2, H / 2) if anchor == 'center' else (W / 2, 0)
        P = int(np.hypot(W, H)) + 4
        pad = Image.new('RGBA', (2 * P, 2 * P), (0, 0, 0, 0)); pad.paste(im, (int(P - ax), int(P - ay)), im)
        pad = pad.rotate(-rot, resample=Image.BICUBIC, center=(P, P))
        ox, oy = int(x - P), int(y - P)
        if sh:
            sd = shadow(pad, blur=max(4, int(H * 0.012)), op=0.42)
            s.im.alpha_composite(sd, (0, 0), (max(0, -ox - 6), max(0, -oy - 10))) if False else s._comp(sd, ox + int(H * 0.006), oy + int(H * 0.012))
        s._comp(pad, ox, oy)
    def _comp(s, layer, ox, oy):
        L = Image.new('RGBA', (s.w, s.h), (0, 0, 0, 0))
        L.paste(layer, (ox, oy), layer) if False else None
        # crop the part of layer that lands on canvas
        x0, y0 = max(0, ox), max(0, oy); x1, y1 = min(s.w, ox + layer.width), min(s.h, oy + layer.height)
        if x1 <= x0 or y1 <= y0: return
        part = layer.crop((x0 - ox, y0 - oy, x1 - ox, y1 - oy))
        s.im.alpha_composite(part, (x0, y0))
    def save(s, p, fade=60, edges='tblr'):
        a = np.array(s.im).astype(np.float32); H, W = a.shape[:2]
        def ramp(n): t = np.clip(np.arange(n) / fade, 0, 1); return t * t * (3 - 2 * t)
        if 't' in edges: a[:, :, 3] *= ramp(H)[:, None]
        if 'b' in edges: a[:, :, 3] *= ramp(H)[::-1][:, None]
        if 'l' in edges: a[:, :, 3] *= ramp(W)[None, :]
        if 'r' in edges: a[:, :, 3] *= ramp(W)[::-1][None, :]
        Image.fromarray(a.astype(np.uint8)).save(p, optimize=True)
def preview(path, out, bg=(40, 60, 34), maxs=900):
    im = Image.open(path); b = Image.new('RGBA', im.size, bg + (255,)); b.alpha_composite(im)
    b = b.convert('RGB'); b.thumbnail((maxs, maxs)); b.save(out, quality=85)
