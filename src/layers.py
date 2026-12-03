"""Split the reference illustration into animatable layers.

Everything is expressed in final card coordinates (1080 x 1920, 9:16).
The reference (1024 x 1536, 2:3) is upscaled to 1080 wide; the ribbon
border is stretched only along its long vertical sides so the frame fills
9:16 without redrawing anything, and the freed space at the bottom holds
the dress-code and venue lines.

Each layer is stored premultiplied: P = alpha * colour, float32 0..255.
"""
import os
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")
FONTS = os.path.join(ASSETS, "fonts")

W, H = 1080, 1920
SCALE = W / 1024.0
UP_H = round(1536 * SCALE)  # 1620
EXTRA = H - UP_H            # 300 px of new height
PAPER = np.array([253.0, 242.0, 236.0], np.float32)

# ---- invitation details (edit here and re-run) ----------------------------
DRESS_CODE = "Nude, Champagne or White"
VENUE = "XXXX"

BROWN = (133, 69, 55)      # date / time ink
ROSE = (200, 96, 104)      # name / "Turns" ink
GOLD = (214, 168, 112)     # gold line work

# Component ids from cv2.connectedComponentsWithStats on the dilated mask of
# the reference (see segment()).  Grouped by hand from their bounding boxes.
GROUPS = {
    "invited": [2, 3, 4, 5],
    "crown": [7, 9],
    "name": [14, 15, 17],          # 16 = stray tick between the two names: dropped
    "flourish": [19, 20],
    "flourish_bow": [18],
    "turns": [22],
    "three": [24],
    "dashes": [26, 27],
    "heart_l": [28],
    "heart_r": [29],
    "girl": [30],
    "cakebear": [31, 35],
    "divider_bow": [36],
    "divider_l": [37],
    "divider_r": [38],
    "date": [41, 42, 43],
    "time": [44, 45],
}
SPARKLES = [6, 8, 10, 11, 12, 13, 21, 23, 25, 32, 33, 34, 39, 40]
SOLID = {"girl", "cake", "bear"}

# vertical offset (final px) applied to content below the illustration
LOW_SHIFT = 6


def _load_ref():
    ref = np.array(Image.open(os.path.join(ASSETS, "reference.png")).convert("RGB"))
    return ref


def segment(ref):
    d = np.abs(ref.astype(int) - np.array([253, 242, 236])).sum(2)
    m = (d > 14).astype(np.uint8)
    m = cv2.dilate(m, np.ones((7, 7), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    return lab


def _alpha(C, region, solid=False):
    """Un-composite colour C (float, HxWx3) from the flat paper colour."""
    diff = C - PAPER
    amin = np.max(np.maximum(-diff / PAPER, diff / (255.0 - PAPER + 1e-3)), axis=2)
    d = np.abs(diff).sum(2)
    a = np.clip((d - 6.0) / 50.0, 0, 1)
    w = np.clip((d - 5.0) / 6.0, 0, 1)
    a = w * np.maximum(a, np.clip(amin, 0, 1))
    if solid:
        core = (d > 14)
        core = ndimage.binary_closing(core, iterations=3)
        core = ndimage.binary_fill_holes(core)
        core = ndimage.binary_erosion(core, iterations=2)
        core = cv2.GaussianBlur(core.astype(np.float32), (0, 0), 1.2)
        a = np.maximum(a, core)
    a = a * region
    P = np.clip(C - (1.0 - a[..., None]) * PAPER, 0, None)
    P = np.minimum(P, a[..., None] * 255.0)
    return np.dstack([P, a * 255.0]).astype(np.float32)  # premultiplied, alpha 0..255


class Sprite:
    def __init__(self, name, img, x, y, kind="content"):
        self.name, self.img, self.x, self.y, self.kind = name, img, float(x), float(y), kind

    @property
    def w(self):
        return self.img.shape[1]

    @property
    def h(self):
        return self.img.shape[0]

    @property
    def center(self):
        return (self.x + self.w / 2.0, self.y + self.h / 2.0)


def _crop_sprite(name, full, dy=0, pad=4, kind="content"):
    a = full[..., 3]
    ys, xs = np.nonzero(a > 0.5)
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad + 1, full.shape[0])
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad + 1, full.shape[1])
    return Sprite(name, full[y0:y1, x0:x1].copy(), x0, y0 + dy, kind)


def _stretch_map():
    """y_old (in the 1620-tall upscaled image) for every y_new in 0..1919."""
    a0, a1 = 243.0, 1371.0  # old-coordinate band holding only the side ribbons
    y = np.arange(H, dtype=np.float64)
    ramp = 90.0

    def rate(rmid):
        # smooth plateau over the band, expressed in new coordinates
        b0, b1 = a0, a0 + (a1 - a0) / rmid
        up = np.clip((y - b0) / ramp, 0, 1)
        dn = np.clip((b1 - y) / ramp, 0, 1)
        bump = (up * up * (3 - 2 * up)) * (dn * dn * (3 - 2 * dn))
        return 1.0 - (1.0 - rmid) * bump

    lo, hi = 0.5, 1.0
    for _ in range(60):  # solve so that the stretched image ends exactly at 1620
        mid = (lo + hi) / 2
        total = rate(mid).sum()
        if total > UP_H:
            hi = mid
        else:
            lo = mid
    r = rate((lo + hi) / 2)
    yo = np.concatenate([[0.0], np.cumsum(r)[:-1]])
    return yo.astype(np.float32)


def border_param():
    """Arc-length parameter (0 top centre -> 1 bottom centre) along the frame,
    used to let the ribbons draw themselves on symmetrically."""
    L, R, T, B = 52.0, 1028.0, 62.0, 1852.0
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xm = np.where(xx < W / 2, W - xx, xx)  # mirror left half onto right
    half = R - W / 2
    # distances to the three edges of the right half path
    d_top = np.abs(yy - T) + np.maximum(0, xm - R)
    d_right = np.abs(xm - R) + np.maximum(0, T - yy) + np.maximum(0, yy - B)
    d_bot = np.abs(yy - B) + np.maximum(0, xm - R)
    s_top = np.clip(xm - W / 2, 0, half)
    s_right = half + np.clip(yy - T, 0, B - T)
    s_bot = half + (B - T) + np.clip(R - xm, 0, half)
    s = np.where(d_top <= np.minimum(d_right, d_bot), s_top,
                 np.where(d_right <= d_bot, s_right, s_bot))
    P = half + (B - T) + half
    return (s / P).astype(np.float32), (L, R, T, B)


def border_point(t, side):
    """Screen position of the drawing tip at parameter t on the right(+1)/left(-1)."""
    L, R, T, B = 52.0, 1028.0, 62.0, 1852.0
    half = R - W / 2
    P = half + (B - T) + half
    s = t * P
    if s < half:
        x, y = W / 2 + s, T
    elif s < half + (B - T):
        x, y = R, T + (s - half)
    else:
        x, y = R - (s - half - (B - T)), B
    if side < 0:
        x = W - x
    return x, y


def _font(path, size, wght):
    f = ImageFont.truetype(os.path.join(FONTS, path), size)
    try:
        f.set_variation_by_axes([wght])
    except Exception:
        pass
    return f


def text_sprite(name, text, font, colour, cx, top, tracking=0.0, ss=3, stroke=0.0, colour2=None):
    """Render centred text (supersampled) as a premultiplied sprite.
    colour2 gives a soft top-to-bottom gradient; stroke thickens the letters."""
    fs = ImageFont.truetype(font.path, font.size * ss)
    try:
        fs.set_variation_by_axes([font._wght])
    except Exception:
        pass
    sw = int(round(stroke * ss))
    asc, desc = fs.getmetrics()
    pad = 30 * ss
    if tracking:
        widths = [fs.getlength(ch) for ch in text]
        track = tracking * font.size * ss
        tw = sum(widths) + track * (len(text) - 1)
    else:
        tw = fs.getlength(text)
    img = Image.new("L", (int(tw + 2 * pad), asc + desc + 2 * pad), 0)
    dr = ImageDraw.Draw(img)
    if tracking:
        x = pad
        for ch, wch in zip(text, widths):
            dr.text((x, pad), ch, font=fs, fill=255, stroke_width=sw, stroke_fill=255)
            x += wch + track
    else:
        dr.text((pad, pad), text, font=fs, fill=255, stroke_width=sw, stroke_fill=255)
    a = np.array(img, np.float32) / 255.0
    nh, nw = a.shape[0] // ss, a.shape[1] // ss
    a = cv2.resize(a[: nh * ss, : nw * ss], (nw, nh), interpolation=cv2.INTER_AREA)
    ys, xs = np.nonzero(a > 0.003)
    a = a[ys.min() - 2: ys.max() + 3, xs.min() - 2: xs.max() + 3]
    col = np.array(colour, np.float32)[None, None, :]
    if colour2 is not None:
        g = np.linspace(0, 1, a.shape[0], dtype=np.float32)[:, None, None]
        col = col * (1 - g) + np.array(colour2, np.float32)[None, None, :] * g
    img = np.dstack([a[..., None] * col, a * 255.0]).astype(np.float32)
    return Sprite(name, img, cx - a.shape[1] / 2.0, top, "content")


def make_font(path, size, wght=None):
    f = ImageFont.truetype(os.path.join(FONTS, path), size)
    f._wght = wght
    if wght is not None:
        try:
            f.set_variation_by_axes([wght])
        except Exception:
            pass
    return f


def scaled(sprite, f, x, y, name=None):
    """Resized copy of a sprite placed with its top-left at (x, y)."""
    h, w = sprite.img.shape[:2]
    nw, nh = max(1, int(round(w * f))), max(1, int(round(h * f)))
    interp = cv2.INTER_AREA if f < 1 else cv2.INTER_CUBIC
    img = np.clip(cv2.resize(sprite.img, (nw, nh), interpolation=interp), 0, None)
    img[..., :3] = np.minimum(img[..., :3], img[..., 3:4])
    return Sprite(name or sprite.name, img, x, y, sprite.kind)


def star_sprite(r, colour=GOLD, core=(255, 246, 228), glow=0.0, ss=4, sharp=7.0):
    """Four-point sparkle in the same spirit as the drawn ones."""
    n = int(np.ceil(r * 2 + 6))
    N = n * ss
    yy, xx = (np.mgrid[0:N, 0:N].astype(np.float32) + 0.5) / ss - n / 2.0
    rad = np.hypot(xx, yy) + 1e-6
    th = np.arctan2(yy, xx)
    rr = r * (0.16 + 0.84 * np.abs(np.cos(2 * th)) ** sharp)
    inside = np.clip((rr - rad) * ss * 0.5 + 0.5, 0, 1)
    inside = cv2.resize(inside, (n, n), interpolation=cv2.INTER_AREA)
    yy2, xx2 = np.mgrid[0:n, 0:n].astype(np.float32) - n / 2.0 + 0.5
    c = np.exp(-(xx2 ** 2 + yy2 ** 2) / (2 * (r * 0.22) ** 2))
    col = (1 - c[..., None]) * np.array(colour, np.float32) + c[..., None] * np.array(core, np.float32)
    return np.dstack([inside[..., None] * col, inside * 255.0]).astype(np.float32)


def glow_sprite(r, colour=(255, 226, 170)):
    n = int(r * 6) | 1
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) - n // 2
    g = np.exp(-(xx ** 2 + yy ** 2) / (2 * r * r))
    return (g[..., None] * np.array(colour, np.float32)).astype(np.float32)  # additive


def paper(seed=3, texture=1.0):
    rng = np.random.default_rng(seed)
    n1 = cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), 1.0)
    n2 = cv2.GaussianBlur(rng.standard_normal((H // 8, W // 8)).astype(np.float32), (0, 0), 3)
    n2 = cv2.resize(n2, (W, H), interpolation=cv2.INTER_CUBIC)
    n = (n1 * 1.1 + n2 * 2.2) * texture
    img = PAPER[None, None, :] + n[..., None] * np.array([0.6, 0.8, 0.9], np.float32)
    return np.dstack([img, np.full((H, W), 255.0, np.float32)]).astype(np.float32)


def build():
    ref = _load_ref()
    lab_small = segment(ref)
    C = cv2.resize(ref, (W, UP_H), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
    C = np.clip(C, 0, 255)
    lab = cv2.resize(lab_small.astype(np.int32).astype(np.float32), (W, UP_H),
                     interpolation=cv2.INTER_NEAREST).astype(np.int32)

    def region(ids):
        r = np.isin(lab, ids).astype(np.float32)
        return cv2.GaussianBlur(r, (0, 0), 1.0)

    sprites = {}

    # ---------------- border (ribbons + bows), stretched to 9:16 ----------
    bfull = _alpha(C, region([1]))
    yo = _stretch_map()
    map_y = np.repeat(yo[:, None], W, axis=1)
    map_x = np.repeat(np.arange(W, dtype=np.float32)[None, :], H, axis=0)
    border = cv2.remap(bfull, map_x, map_y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
    border = np.clip(border, 0, None)
    border[..., :3] = np.minimum(border[..., :3], border[..., 3:4])
    sprites["border"] = Sprite("border", border, 0, 0, "border")

    # ---------------- content groups --------------------------------------
    low = {"divider_bow", "divider_l", "divider_r", "date", "time"}
    for name, ids in GROUPS.items():
        if name == "cakebear":
            continue
        full = _alpha(C, region(ids), solid=name in SOLID)
        sprites[name] = _crop_sprite(name, full, dy=LOW_SHIFT if name in low else 0)

    # cake / bear share one component through the ground shadow: split them
    cb_reg = region(GROUPS["cakebear"])
    yy, xx = np.mgrid[0:UP_H, 0:W]
    split_x = np.where(yy < 1120 * SCALE, 700 * SCALE, 662 * SCALE)
    cake_reg = cb_reg * (xx < split_x)
    bear_reg = cb_reg * (xx >= split_x)
    flame_cut = 899 * SCALE
    flame_reg = cake_reg * (yy < flame_cut)
    cake_reg = cake_reg * (yy >= flame_cut - 1)
    sprites["cake"] = _crop_sprite("cake", _alpha(C, cake_reg, solid=True))
    sprites["bear"] = _crop_sprite("bear", _alpha(C, bear_reg, solid=True))
    flames = _alpha(C, flame_reg)
    for i, (x0, x1) in enumerate([(515, 552), (555, 592), (595, 632)]):
        f = flames.copy()
        f[:, : int(x0 * SCALE)] = 0
        f[:, int(x1 * SCALE):] = 0
        sprites[f"flame{i}"] = _crop_sprite(f"flame{i}", f, pad=6)

    for i, cid in enumerate(SPARKLES):
        full = _alpha(C, region([cid]))
        sp = _crop_sprite(f"sparkle{i}", full, pad=3)
        sp.kind = "sparkle"
        sprites[sp.name] = sp

    # ---------------- new lines: dress code + venue -----------------------
    serif = _font("CormorantGaramond[wght].ttf", 27, 650)
    serif._wght = 650
    ital = _font("CormorantGaramond-Italic[wght].ttf", 47, 560)
    ital._wght = 560
    t = sprites["time"]
    y = t.y + t.h + 52
    # small ornament: two gold hairlines with a sparkle between
    orn = np.zeros((14, 260, 4), np.float32)
    line = np.zeros((14, 260), np.float32)
    line[6:8, 0:104] = 1.0
    line[6:8, 156:260] = 1.0
    fade = np.clip(np.minimum(np.arange(260), 259 - np.arange(260)) / 40.0, 0, 1)
    line *= fade[None, :] * 0.85
    line = cv2.GaussianBlur(line, (0, 0), 0.6)
    orn[..., :3] = line[..., None] * np.array(GOLD, np.float32)
    orn[..., 3] = line * 255
    sprites["ornament"] = Sprite("ornament", orn, W / 2 - 130, y, "content")
    st = star_sprite(13)
    sprites["ornament_star"] = Sprite("ornament_star", st, W / 2 - st.shape[1] / 2, y + 7 - st.shape[0] / 2, "sparkle")
    y += 48
    s1 = text_sprite("dress_label", "DRESS CODE", serif, ROSE, W / 2, y, tracking=0.24)
    sprites[s1.name] = s1
    y = s1.y + s1.h + 12
    s2 = text_sprite("dress", DRESS_CODE, ital, BROWN, W / 2, y)
    sprites[s2.name] = s2
    y = s2.y + s2.h + 34
    s3 = text_sprite("venue_label", "VENUE", serif, ROSE, W / 2, y, tracking=0.24)
    sprites[s3.name] = s3
    y = s3.y + s3.h + 12
    s4 = text_sprite("venue", VENUE, ital, BROWN, W / 2, y)
    sprites[s4.name] = s4

    # two extra sparkles (copies of the drawn ones) for the taller lower sides
    for i, (src, cx, cy) in enumerate([("sparkle12", 128, 1560), ("sparkle13", 952, 1500)]):
        sp = sprites[src]
        sprites[f"sparkle_x{i}"] = Sprite(f"sparkle_x{i}", sp.img.copy(), cx - sp.w / 2, cy - sp.h / 2, "sparkle")

    return sprites


if __name__ == "__main__":
    sp = build()
    for k, v in sp.items():
        print(f"{k:14s} {v.kind:8s} x={v.x:7.1f} y={v.y:7.1f} {v.w}x{v.h}")
