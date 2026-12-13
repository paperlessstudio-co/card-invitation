"""Shared helpers for cutting W04 art plates out of the template preview video."""
import os, subprocess, functools
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src', 'preview.mp4')
OUT = os.path.join(HERE, 'plates')

@functools.lru_cache(maxsize=None)
def frame(t):
    """BGR float32 frame of the template video at time t (seconds)."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t:.4f}', '-i', SRC, '-frames:v', '1',
                          '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(1280, 720, 3).astype(np.float32)

def gray(a):
    return cv2.cvtColor(a.astype(np.float32), cv2.COLOR_BGR2GRAY)

def ecc(ref, img, mask=None, motion=cv2.MOTION_AFFINE):
    """Warp W such that img(W·x) ≈ ref(x)."""
    W = np.eye(2, 3, dtype=np.float32)
    _, W = cv2.findTransformECC(gray(ref), gray(img), W, motion,
                                (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-7), mask, 5)
    return W

def warp_to(img, W):
    """Resample img into ref coordinates using W from ecc(ref,img)."""
    return cv2.warpAffine(img, W, (720, 1280), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                          borderMode=cv2.BORDER_REFLECT)

def warp_from(ref_img, W):
    """Resample a ref-coordinate image into img coordinates."""
    return cv2.warpAffine(ref_img, W, (720, 1280), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

def save_rgba(name, rgb, alpha, box=None):
    """Save BGR+alpha(0..1) png, optionally cropped to box=(x0,y0,x1,y1). Returns placement dict."""
    a = np.clip(alpha * 255, 0, 255).astype(np.uint8)
    img = np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), a])
    if box is None:
        ys, xs = np.nonzero(a > 3)
        box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    x0, y0, x1, y1 = box
    cv2.imwrite(os.path.join(OUT, name), img[y0:y1, x0:x1])
    return dict(file=name, x=x0, y=y0, w=x1 - x0, h=y1 - y0)

def save_rgb(name, rgb, box=None, quality=None):
    if box:
        x0, y0, x1, y1 = box; rgb = rgb[y0:y1, x0:x1]
    p = os.path.join(OUT, name)
    if name.endswith('.jpg'):
        cv2.imwrite(p, np.clip(rgb, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, quality or 93])
    else:
        cv2.imwrite(p, np.clip(rgb, 0, 255).astype(np.uint8))
    return dict(file=name) if not box else dict(file=name, x=box[0], y=box[1], w=box[2]-box[0], h=box[3]-box[1])

def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

_BG = None
def bgplate():
    global _BG
    if _BG is None:
        _BG = cv2.imread(os.path.join(OUT, 'bg.png')).astype(np.float32)
    return _BG

def register_bg(F, mask=None):
    """Return the bg plate resampled + gain-matched into frame F's coordinates."""
    bg = bgplate()
    if mask is None:
        mask = np.zeros((1280, 720), np.uint8); mask[:110, :] = 255; mask[:, :50] = 255; mask[:, 670:] = 255
    best = None
    for s in np.arange(0.90, 1.101, 0.005):
        W = cv2.invertAffineTransform(np.float32([[s, 0, (1 - s) * 360], [0, s, (1 - s) * 640]]))
        B = warp_from(bg, W)
        r = np.abs(cv2.GaussianBlur(F, (0, 0), 1.5) - cv2.GaussianBlur(B, (0, 0), 1.5)).max(2)[mask > 0].mean()
        if best is None or r < best[0]:
            best = (r, W)
    B = warp_from(bg, best[1])
    try:
        Wr = ecc(B, F, mask)
    except cv2.error:
        Wr = np.eye(2, 3, dtype=np.float32)
    B = cv2.warpAffine(B, Wr, (720, 1280), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    # gain map from pixels that look like background
    d = np.abs(cv2.GaussianBlur(F, (0, 0), 2) - cv2.GaussianBlur(B, (0, 0), 2)).max(2)
    for it in range(2):
        w = ((d < 18) & (cv2.GaussianBlur(B, (0, 0), 2).mean(2) > 5)).astype(np.float32)
        lf = cv2.GaussianBlur(F * w[..., None], (0, 0), 40); lb = cv2.GaussianBlur(B * w[..., None], (0, 0), 40)
        g = np.clip((lf + 1) / (lb + 1), 0.6, 1.6)
        Bg = B * g
        d = np.abs(cv2.GaussianBlur(F, (0, 0), 1.2) - cv2.GaussianBlur(Bg, (0, 0), 1.2)).max(2)
    return Bg, d

def matte(F, B, d, lo=16, hi=48):
    """Alpha from difference to background, and un-premultiplied colour."""
    a = smooth(d, lo, hi)
    a3 = np.maximum(a, 1e-3)[..., None]
    C = (F - (1 - a[..., None]) * B) / a3
    C = np.where(a[..., None] > 0.02, C, F)
    return np.clip(C, 0, 255), a
