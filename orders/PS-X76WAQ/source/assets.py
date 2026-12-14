"""Build reusable assets for the video: satin backdrop, torn mini card, wax seal."""
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
from lib import *

W, H = 1080, 1920
rng = np.random.default_rng(7)


def satin(w=W, h=H, seed=1):
    r = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # rotated coordinate for diagonal folds (rising to the right)
    ang = np.deg2rad(-32)
    u = xx * np.cos(ang) - yy * np.sin(ang)
    v = xx * np.sin(ang) + yy * np.cos(ang)
    warp = cv2.GaussianBlur(r.normal(0, 1, (h, w)).astype(np.float32), (0, 0), 220) * 2600
    ampmod = cv2.GaussianBlur(r.normal(0, 1, (h, w)).astype(np.float32), (0, 0), 260) * 260 + 0.85
    hgt = np.zeros((h, w), np.float32)
    for amp, per, ph, k in [(1.0, 760, 0.3, 1.0), (0.5, 430, 1.7, 0.6), (0.22, 250, 2.9, 1.4)]:
        hgt += amp * np.clip(ampmod, 0.2, 1.6) * np.sin((v + warp * k + u * 0.12 * k) / per * 2 * np.pi + ph)
    gy, gx = np.gradient(hgt)
    light = (gx * 0.4 - gy * 0.9)
    light = (light - light.mean()) / (light.std() + 1e-6)
    shade = 0.46 + 0.17 * light + 0.10 * hgt / 2
    shade = cv2.GaussianBlur(shade, (0, 0), 12)
    # vignette
    d = np.sqrt(((xx - w / 2) / w) ** 2 + ((yy - h / 2) / h) ** 2)
    shade *= 1.05 - 0.55 * d
    shade = np.clip(shade, 0, 1)
    dark = np.array([9, 15, 36], np.float32)
    mid = np.array([26, 42, 84], np.float32)
    hi = np.array([70, 92, 140], np.float32)
    s = shade[..., None]
    col = np.where(s < 0.5, dark + (mid - dark) * (s / 0.5), mid + (hi - mid) * ((s - 0.5) / 0.5))
    # fine moire contour lines like the template's satin weave
    lines = np.sin(hgt * 38 + (u + v) * 0.002) * 0.5 + 0.5
    col *= (0.97 + 0.03 * lines[..., None])
    col += r.normal(0, 1.4, col.shape)
    img = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).convert('RGBA')
    # thin rose-gold circle outlines
    ov = new_layer(w, h)
    dd = ImageDraw.Draw(ov)
    for cx, cy, rad in [(1060, 260, 360), (-80, 1080, 420), (900, 1750, 330)]:
        dd.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], outline=(196, 160, 132, 110), width=2)
    img.alpha_composite(ov)
    return img


def torn_mask(w, h, amp=7, side_amp=3, seed=3):
    r = np.random.default_rng(seed)
    m = np.zeros((h, w), np.float32)

    def edge(n, a):
        e = np.cumsum(r.normal(0, 1, n))
        e = e - np.convolve(e, np.ones(61) / 61, mode='same')
        e = e / (np.abs(e).max() + 1e-6) * a
        e += r.normal(0, a * 0.25, n)
        return e

    top = edge(w, amp) + amp
    bot = h - amp - edge(w, amp)
    left = edge(h, side_amp) + side_amp
    right = w - side_amp - edge(h, side_amp)
    yy, xx = np.mgrid[0:h, 0:w]
    m = (yy > top[None, :]) & (yy < bot[None, :]) & (xx > left[:, None]) & (xx < right[:, None])
    return m.astype(np.float32)


def torn_card(w, h, seed=3):
    """Cream torn-edge paper with white fibre rim and drop shadow; returns RGBA with padding."""
    base = Image.open(S + 'work/base_clean.png').convert('RGB')
    tex = base.crop((200, 480, 880, 1440)).resize((w, h), Image.BICUBIC)
    tex = np.array(tex).astype(np.float32)
    outer = torn_mask(w, h, seed=seed)
    inner = torn_mask(w, h, amp=7, side_amp=3, seed=seed)
    inner = ndimage.binary_erosion(inner > 0.5, iterations=3).astype(np.float32)
    # jitter the inner edge so the white rim is fibrous
    jit = (rng.random((h, w)) > 0.55).astype(np.float32)
    rim = np.clip(outer - inner, 0, 1) * (0.55 + 0.45 * jit)
    col = tex * (1 - rim[..., None]) + np.array([248, 244, 234], np.float32) * rim[..., None]
    a = cv2.GaussianBlur(outer, (0, 0), 0.6)
    card = np.dstack([np.clip(col, 0, 255), a * 255]).astype(np.uint8)
    pad = 40
    out = Image.new('RGBA', (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    sh = np.zeros((h + pad * 2, w + pad * 2), np.float32)
    sh[pad + 10:pad + 10 + h, pad + 4:pad + 4 + w] = outer
    sh = cv2.GaussianBlur(sh, (0, 0), 12) * 0.55
    shadow = np.dstack([np.full_like(sh, 5), np.full_like(sh, 8), np.full_like(sh, 20), sh * 255]).astype(np.uint8)
    out.alpha_composite(Image.fromarray(shadow, 'RGBA'))
    out.alpha_composite(Image.fromarray(card, 'RGBA'), (pad, pad))
    return out, pad


def seal_sprite():
    base = np.array(Image.open(S + 'work/base_clean.png').convert('RGB')).astype(np.float32)
    x0, y0, x1, y1 = 455, 1475, 625, 1650
    c = base[y0:y1, x0:x1]
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    blue = (b - r) > 6
    blue = ndimage.binary_fill_holes(ndimage.binary_closing(blue, iterations=3))
    lab, n = ndimage.label(blue)
    sizes = ndimage.sum(blue, lab, range(1, n + 1))
    blue = lab == (np.argmax(sizes) + 1)
    blue = ndimage.binary_fill_holes(blue)
    a = cv2.GaussianBlur(blue.astype(np.float32), (0, 0), 1.0)
    ys, xs = np.nonzero(blue)
    print('seal bbox', xs.min() + x0, xs.max() + x0, ys.min() + y0, ys.max() + y0)
    spr = np.dstack([c, a * 255]).astype(np.uint8)
    return Image.fromarray(spr, 'RGBA')


if __name__ == '__main__':
    satin().convert('RGB').save(S + 'work/satin.png')
    seal_sprite().save(S + 'work/seal.png')
    card, pad = torn_card(840, 720)
    card.save(S + 'work/minicard.png')
    print('pad', pad)
