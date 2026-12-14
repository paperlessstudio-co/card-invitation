from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math

import os
S = os.path.dirname(os.path.abspath(__file__)) + '/'
F = S + 'fonts/'

NAVY = (38, 47, 92)
INK = (46, 46, 72)
GOLD = (168, 137, 78)
OLIVE = (118, 112, 70)
BROWN = (96, 78, 56)

_cache = {}


def font(kind, size, weight=None):
    key = (kind, size, weight)
    if key in _cache:
        return _cache[key]
    path = {
        'script': 'GreatVibes-Regular.ttf',
        'cinzel': 'Cinzel[wght].ttf',
        'serif': 'CormorantGaramond[wght].ttf',
        'serif_i': 'CormorantGaramond-Italic[wght].ttf',
    }[kind]
    f = ImageFont.truetype(F + path, size)
    if isinstance(weight, (int, float)):
        f.set_variation_by_axes([weight])
    elif weight:
        f.set_variation_by_name(weight)
    _cache[key] = f
    return f


def text_width(txt, f, tracking=0):
    if not tracking:
        return f.getlength(txt)
    return sum(f.getlength(c) for c in txt) + tracking * (len(txt) - 1)


def draw_text(layer, cx, y, txt, f, fill, tracking=0, anchor='ms', features=None, word_gap=0):
    """Draw centred text at baseline y on an RGBA layer."""
    d = ImageDraw.Draw(layer)
    if word_gap and not tracking:
        words = txt.split(' ')
        ws = [f.getlength(w, features=features) for w in words]
        sp = f.getlength(' ') + word_gap
        x = cx - (sum(ws) + sp * (len(words) - 1)) / 2
        for w, wl in zip(words, ws):
            d.text((x, y), w, font=f, fill=fill, anchor='ls', features=features)
            x += wl + sp
        return
    if not tracking:
        d.text((cx, y), txt, font=f, fill=fill, anchor=anchor, features=features)
        return
    w = text_width(txt, f, tracking)
    x = cx - w / 2
    for c in txt:
        d.text((x, y), c, font=f, fill=fill, anchor='ls')
        x += f.getlength(c) + tracking


def star(layer, cx, cy, r, fill):
    """Small four-point sparkle ornament like the template's."""
    d = ImageDraw.Draw(layer)
    pts = []
    for i in range(8):
        a = math.pi / 4 * i - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.28
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d.polygon(pts, fill=fill)


def hline(layer, cx, y, w, fill, width=2):
    d = ImageDraw.Draw(layer)
    d.line([(cx - w / 2, y), (cx + w / 2, y)], fill=fill, width=width)


def divider(layer, cx, y, w, fill):
    """Thin line - sparkle - thin line."""
    hline(layer, cx - w / 4 - 10, y, w / 2 - 20, fill + (200,), 2)
    hline(layer, cx + w / 4 + 10, y, w / 2 - 20, fill + (200,), 2)
    star(layer, cx, y, 9, fill)


def wrap(txt, f, maxw, tracking=0):
    words = txt.split()
    lines, cur = [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if text_width(t, f, tracking) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def new_layer(w=1080, h=1920):
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))
