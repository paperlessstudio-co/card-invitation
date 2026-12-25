#!/usr/bin/env python3
"""
Colour-theme previews for catalogue designs: the SAME artwork with only its colours changed.

For each design and colour theme in scripts/colour-themes.json, every pixel whose hue falls in a rule's band
is moved to the theme's hue/chroma (OKLCH), keeping the pixel's own lightness and shading. Creams, whites and
any colour outside the bands are untouched. Nothing is redrawn, moved or retyped.

  python3 scripts/recolour.py                 # all designs
  python3 scripts/recolour.py W01 E05         # only these
  python3 scripts/recolour.py --hues W01      # print the colour families of a design (to write rules)

Writes public/portfolio/<CODE>/themes/<slug>/invitation.webp (+ -sm, + page-N for multi-page designs).
The original files are never changed.
"""
import json, re, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / 'public'

# ---------- sRGB <-> OKLab ----------
def srgb_to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def lin_to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)
def rgb_to_oklab(rgb):
    r, g, b = np.moveaxis(srgb_to_lin(rgb), -1, 0)
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l, m, s = np.cbrt(l), np.cbrt(m), np.cbrt(s)
    return np.stack([0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
                     1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
                     0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s], -1)
def oklab_to_rgb(lab):
    L, a, b = np.moveaxis(lab, -1, 0)
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    return lin_to_srgb(np.stack([4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
                                 -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
                                 -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s], -1))
def hex_lch(h):
    rgb = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
    L, a, b = rgb_to_oklab(rgb)
    return L, float(np.hypot(a, b)), float(np.degrees(np.arctan2(b, a)) % 360)

def hue_diff(a, b):
    return (a - b + 180) % 360 - 180

def border_connected(mask):
    """Part of `mask` joined to the image edge (the background), not shapes enclosed by something else (text)."""
    h, w = mask.shape
    small = Image.fromarray((mask * 255).astype(np.uint8)).resize((w // 2, h // 2), Image.NEAREST)
    m = np.asarray(small) > 127
    seed = np.zeros_like(m); seed[0, :] = m[0, :]; seed[-1, :] = m[-1, :]; seed[:, 0] = m[:, 0]; seed[:, -1] = m[:, -1]
    img = Image.fromarray((seed * 255).astype(np.uint8))
    allowed = Image.fromarray((m * 255).astype(np.uint8))
    from PIL import ImageChops
    prev = -1
    while True:
        for _ in range(20):
            img = ImageChops.darker(img.filter(ImageFilter.MaxFilter(3)), allowed)
        n = int(np.asarray(img).sum())
        if n == prev: break
        prev = n
    # back to full size with soft edges (no blocky steps), limited to the original mask
    big = np.asarray(img.filter(ImageFilter.MaxFilter(3)).resize((w, h), Image.BILINEAR).filter(ImageFilter.GaussianBlur(1.5)), float) / 255
    return big * mask

def polygon_mask(size, polys, soften=3):
    """Hand-marked areas (polygons in % of width/height), softened at the edges. Used where an object and the
    background share exactly the same colour (E04: satin shine and the pink ribbons), so colour alone can't tell them apart."""
    from PIL import ImageDraw
    w, h = size
    m = Image.new('L', size, 0); d = ImageDraw.Draw(m)
    for poly in polys:
        d.polygon([(x * w / 100, y * h / 100) for x, y in poly], fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(soften)), float) / 255

def unmix(rgb, r, size):
    """`mixWith` rules: pixels that are a blend of the `from` colour and a line colour (e.g. thin gold lines on a
    dark border) have only their `from` share recoloured, so the lines keep clean edges instead of dark halos."""
    A = np.array([int(r['from'][i:i + 2], 16) for i in (1, 3, 5)], float) / 255
    B = np.array([int(r['mixWith'][i:i + 2], 16) for i in (1, 3, 5)], float) / 255
    d = A - B
    t = np.clip(((rgb - B) @ d) / (d @ d), 0, 1)                           # share of the `from` colour
    resid = np.linalg.norm(rgb - (B + t[..., None] * d), axis=-1)       # distance from the from–line mix
    w = np.clip((r.get('mixTolerance', 0.12) - resid) / 0.04, 0, 1) * np.clip(t / 0.05, 0, 1)
    for hx in r.get('mixAvoid', []):                                      # other colours that also touch the lines
        X = np.array([int(hx[i:i + 2], 16) for i in (1, 3, 5)], float) / 255; e = X - B
        u = np.clip(((rgb - B) @ e) / (e @ e), 0, 1)
        w *= np.clip((np.linalg.norm(rgb - (B + u[..., None] * e), axis=-1) - resid) / 0.03, 0, 1)
    if 'only' in r: w *= polygon_mask(size, r['only'])
    if 'except' in r: w *= 1 - polygon_mask(size, r['except'])
    pure = np.clip(B + (rgb - B) / np.maximum(t, 0.05)[..., None], 0, 1)  # the `from` part of each pixel
    lab = rgb_to_oklab(pure)
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(a, b); H = np.degrees(np.arctan2(b, a)) % 360
    fL, fC, fH = hex_lch(r['from']); tL, tC, tH = hex_lch(r['to'])
    H2 = np.radians(H + hue_diff(tH, fH)); C2 = C * r.get('chroma', tC / max(fC, 1e-3))
    if 'lightnessMap' in r:
        a0, a1, b0, b1 = r['lightnessMap']; L2 = b0 + (L - a0) * (b1 - b0) / (a1 - a0)
    else:
        L2 = L + (tL - fL) * r.get('lightnessShift', 0.35)
    new = oklab_to_rgb(np.stack([L2, C2 * np.cos(H2), C2 * np.sin(H2)], -1))
    out = rgb + t[..., None] * (new - pure)                              # swap only the `from` share
    return rgb * (1 - w[..., None]) + np.clip(out, 0, 1) * w[..., None]

def recolour(img, rules):
    """Move each rule's colour family to its new hue/chroma; keep every pixel's own lightness and shading."""
    rgb = np.asarray(img.convert('RGB'), float) / 255
    for r in [r for r in rules if 'mixWith' in r]:                       # blend-aware rules run first
        rgb = unmix(rgb, r, img.size)
    rules = [r for r in rules if 'mixWith' not in r]
    lab = rgb_to_oklab(rgb)
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(a, b); H = np.degrees(np.arctan2(b, a)) % 360
    total = np.zeros_like(L); acc = np.zeros_like(lab)
    background = np.zeros_like(L, bool)
    for r in rules:
        fL, fC, fH = hex_lch(r['from']); tL, tC, tH = hex_lch(r['to'])
        fH = r.get('hue', fH)                                             # optional exact hue centre of the band
        width = r.get('width', 35); cmin = r.get('minChroma', 0.02)
        lo, hi = r.get('lightness', [0, 1])
        d = np.abs(hue_diff(H, fH))
        w = np.clip((width - d) / (width * 0.45), 0, 1)                   # hue band with soft edges
        w *= np.clip((C - cmin) / (cmin * 1.5 + 1e-6), 0, 1)              # leave near-neutrals alone
        w *= np.clip((L - lo) / 0.04 + 1, 0, 1) * np.clip((hi - L) / 0.04 + 1, 0, 1)
        if 'only' in r: w *= polygon_mask(img.size, r['only'])           # only inside these marked areas
        if 'except' in r: w *= 1 - polygon_mask(img.size, r['except'])   # never inside these marked areas
        if r.get('connected'):                                            # background only: keep enclosed text as is
            allowed = w > 0.05
            if 'smooth' in r:                                             # grow only through smooth areas (satin),
                Lb = np.asarray(Image.fromarray((L * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)), float) / 255
                gy, gx = np.gradient(Lb)                                  # not across the edges of ribbons/flowers
                grown = border_connected(allowed & (np.hypot(gx, gy) < r['smooth']))
                allowed = allowed * (np.asarray(Image.fromarray((np.clip(grown, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)), float) / 255)
            else:
                allowed = border_connected(allowed)
            w *= allowed
            background |= allowed > 0.5
        if r.get('outsideBackground'):                                    # only objects, not the background above
            w *= ~background
        # The fully recoloured pixel: same lightness (plus a gentle nudge), new hue, scaled chroma.
        H2 = np.radians(H + hue_diff(tH, fH))
        C2 = C * r.get('chroma', tC / max(fC, 1e-3))
        if 'lightnessMap' in r:                                           # [from lo, from hi, to lo, to hi]: keeps texture
            a0, a1, b0, b1 = r['lightnessMap']; L2 = b0 + (L - a0) * (b1 - b0) / (a1 - a0)
        else:
            L2 = L + (tL - fL) * r.get('lightnessShift', 0.35)
        acc += w[..., None] * np.stack([L2, C2 * np.cos(H2), C2 * np.sin(H2)], -1)
        total += w
    wsum = np.clip(total, 0, 1)[..., None]
    target = np.where(total[..., None] > 1e-6, acc / np.maximum(total, 1e-6)[..., None], lab)
    # Partly-affected pixels are blended toward the recoloured colour (never rotated through other hues).
    out = lab * (1 - wsum) + target * wsum
    return Image.fromarray((oklab_to_rgb(out) * 255 + 0.5).astype(np.uint8))

def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower().replace('&', 'and')).strip('-')

def hues(code):
    rgb = np.asarray(Image.open(PUB / f'portfolio/{code}/invitation.webp').convert('RGB').resize((270, 480)), float) / 255
    lab = rgb_to_oklab(rgb).reshape(-1, 3)
    C = np.hypot(lab[:, 1], lab[:, 2]); H = np.degrees(np.arctan2(lab[:, 2], lab[:, 1])) % 360
    m = C > 0.02
    hist, edges = np.histogram(H[m], bins=24, range=(0, 360), weights=C[m])
    tot = hist.sum()
    print(code, 'colourful pixels', f'{m.mean() * 100:.0f}%')
    for i in np.argsort(-hist)[:7]:
        sel = m & (H >= edges[i]) & (H < edges[i + 1])
        if not sel.any(): continue
        Lm = lab[sel, 0]
        print(f'  hue {edges[i]:3.0f}-{edges[i + 1]:3.0f}: {hist[i] / tot * 100:4.1f}%  L {Lm.min():.2f}-{Lm.max():.2f}  C max {C[sel].max():.3f}')

def main():
    args = sys.argv[1:]
    if args and args[0] == '--hues':
        for c in args[1:]: hues(c)
        return
    cfg = json.loads((ROOT / 'scripts/colour-themes.json').read_text())
    designs = {d['code']: d for d in json.loads((ROOT / 'src/data/designs.json').read_text())}
    for code, themes in cfg.items():
        if args and code not in args: continue
        d = designs[code]
        sources = [('invitation', d['colourways'][0]['image'])] + [(Path(p['image']).stem, p['image']) for p in d.get('pages', [])]
        for name, rules in themes.items():
            out = PUB / f'portfolio/{code}/themes/{slug(name)}'
            out.mkdir(parents=True, exist_ok=True)
            for stem, src in sources:
                im = recolour(Image.open(PUB / src), rules)
                im.save(out / f'{stem}.webp', quality=88, method=6)
                sm = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
                sm.save(out / f'{stem}-sm.webp', quality=84, method=6)
            print(f'{code} · {name} → {out.relative_to(ROOT)}')

if __name__ == '__main__':
    main()
