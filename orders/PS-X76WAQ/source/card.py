import sys
from PIL import Image, ImageDraw, ImageFilter
from lib import *

ORDER = 'PS-X76WAQ'
CX = 540
MAXW = 660


def watermark(img, alpha=1.0):
    """Small, subtle watermark: PREVIEW • paperlessstudio.co"""
    txt = 'PREVIEW • paperlessstudio.co'
    f = font('serif', 25, b'SemiBold')
    lay = new_layer(img.width, img.height)
    sh = new_layer(img.width, img.height)
    y = img.height - 34
    draw_text(sh, CX, y + 1, txt, f, (10, 16, 36, int(200 * alpha)), tracking=1)
    sh = sh.filter(ImageFilter.GaussianBlur(3))
    draw_text(lay, CX, y, txt, f, (246, 238, 222, int(185 * alpha)), tracking=1)
    img.alpha_composite(sh)
    img.alpha_composite(lay)
    return img


BODY = lambda: font('serif', 27, b'Medium')
ITAL = lambda: font('serif_i', 26, b'Medium Italic')

LAYOUT = [
    (468, 'star'),
    (532, 'text', 'JEMPUTAN KE', ('cinzel', 26, 600), NAVY, 6),
    (672, 'text', 'Majlis Tahlil', ('script', 120), NAVY, 0),
    (760, 'text', '&', ('script', 84), OLIVE, 0),
    (885, 'text', 'Kesyukuran', ('script', 120), NAVY, 0),
    (975, 'text', 'DAN DOA SELAMAT', ('cinzel', 33, 600), NAVY, 5),
    (1036, 'star'),
    (1094, 'text', 'ABDUL KARIM BIN ABDUL RAFAR', ('cinzel', 23, 600), INK, 2),
    (1134, 'text', '&', ('script', 40), OLIVE, 0),
    (1172, 'text', 'NORSIAH BINTI ABU BAKAR', ('cinzel', 23, 600), INK, 2),
    (1236, 'text', 'AHAD', ('cinzel', 24, 600), GOLD, 8),
    (1300, 'text', '3 / 1 / 2027', ('cinzel', 54, 400), INK, 10),
    (1362, 'text', 'Lot 14702, Jalan Expo Luar Kamunting Baru Tambahan,', ('serif', 27, b'SemiBold'), BROWN, 0),
    (1396, 'text', '34600 Kamunting Perak.', ('serif', 27, b'SemiBold'), BROWN, 0),
]

CONTACTS = [('Karim', '012-5243954'), ('Hidayah', '011-65483954'), ('Alisa', '013-2942877')]


def render_item(lay, y, kind, *a, cx=CX):
    if kind == 'star':
        star(lay, cx, y, 10, GOLD)
    elif kind == 'divider':
        divider(lay, cx, y, 300, GOLD)
    elif kind == 'text':
        txt, fs, col, tr = a
        wg = 12 if fs[0] == 'script' else 0
        draw_text(lay, cx, y, txt, font(*fs), col, tracking=tr, word_gap=wg)
    elif kind == 'contacts':
        for i, (n, p) in enumerate(CONTACTS):
            x = cx + (i - 1) * 215
            draw_text(lay, x, y, p, font('serif', 27, b'Bold'), NAVY, features=['lnum'])
            draw_text(lay, x, y + 25, n.upper(), font('cinzel', 15, 600), BROWN, tracking=3)


def build_card():
    base = Image.open(S + 'work/base_clean.png').convert('RGBA')
    lay = new_layer()
    bism = Image.open(S + 'work/bismillah.png')
    lay.alpha_composite(bism, (325, 318))
    for y, kind, *a in LAYOUT:
        render_item(lay, y, kind, *a)
    base.alpha_composite(lay)
    return base


if __name__ == '__main__':
    draft = sys.argv[1] == 'draft'
    img = build_card()
    if draft:
        img = watermark(img)
    out = sys.argv[2]
    img.convert('RGB').save(out, quality=95) if out.endswith('.jpg') else img.convert('RGB').save(out)
