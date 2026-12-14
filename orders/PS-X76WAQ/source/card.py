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
    (448, 'star'),
    (494, 'text', 'Assalamualaikum w.b.t. & Salam Sejahtera', ('serif_i', 28, b'Medium Italic'), INK, 0),
    (548, 'text', 'MAJLIS TAHLIL, KESYUKURAN', ('cinzel', 33, 600), NAVY, 4),
    (592, 'text', '& DOA SELAMAT', ('cinzel', 33, 600), NAVY, 4),
    (622, 'star'),
    (662, 'text', 'Dengan penuh kesyukuran kehadrat Allah SWT, dengan', ('serif', 27, b'Medium'), INK, 0),
    (695, 'text', 'keredhaan dan keizinanNya, kami', ('serif', 27, b'Medium'), INK, 0),
    (757, 'text', 'Abdul Karim Bin Abdul Rafar', ('script', 58), NAVY, 0),
    (803, 'text', '&', ('script', 48), OLIVE, 0),
    (852, 'text', 'Norsiah Binti Abu Bakar', ('script', 58), NAVY, 0),
    (897, 'text', 'menjemput tuan/puan seisi keluarga untuk hadir', ('serif', 27, b'Medium'), INK, 0),
    (930, 'text', 'ke Majlis Tahlil dan Kesyukuran kami.', ('serif', 27, b'Medium'), INK, 0),
    (962, 'divider'),
    (1004, 'text', 'AHAD · 3 JANUARI 2027', ('cinzel', 31, 600), NAVY, 3),
    (1038, 'text', '11.00 PAGI – 5.00 PETANG', ('cinzel', 21, 500), INK, 3),
    (1076, 'text', 'Lot 14702, Jalan Expo Luar Kamunting Baru Tambahan,', ('serif', 26, b'SemiBold'), INK, 0),
    (1106, 'text', '34600 Kamunting Perak.', ('serif', 26, b'SemiBold'), INK, 0),
    (1148, 'text', 'TENTATIF MAJLIS', ('cinzel', 21, 600), GOLD, 5),
    (1180, 'text', '11.00 pagi – Majlis Tahlil Bermula', ('serif', 26, b'Medium'), INK, 0),
    (1209, 'text', '12.00 tengah hari – Jamuan Makan', ('serif', 26, b'Medium'), INK, 0),
    (1238, 'text', '2.00 petang – Ketibaan Rombongan Meminang', ('serif', 26, b'Medium'), INK, 0),
    (1267, 'text', '5.00 petang – Majlis Bersurai', ('serif', 26, b'Medium'), INK, 0),
    (1305, 'text', 'Semoga kehadiran tuan/puan dapat menyerikan majlis serta', ('serif_i', 25, b'Medium Italic'), INK, 0),
    (1334, 'text', 'mendapat keberkatan dan rahmat daripada Allah SWT.', ('serif_i', 25, b'Medium Italic'), INK, 0),
    (1372, 'text', 'Sebarang pertanyaan, sila hubungi:', ('serif', 23, b'SemiBold'), BROWN, 0),
    (1405, 'contacts'),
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
