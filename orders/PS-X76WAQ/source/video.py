"""Render the E03 Navy Satin & Cream video invitation for PS-X76WAQ.

usage: python3 video.py draft|final OUT.mp4 [--preview t1,t2,...]
"""
import sys, os, math, subprocess
import numpy as np
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFilter
from lib import *
from card import watermark

W, H, FPS = 1080, 1920, 30
DUR = 60.0
CX = 540
CREAM = (246, 238, 222)

MUSIC = S + 'work/music.m4a'


# ---------------------------------------------------------------- helpers
def ease(x):
    x = max(0.0, min(1.0, x))
    return 1 - (1 - x) ** 3


def ease_io(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


class El:
    """A pre-rendered sprite with entry animation."""

    def __init__(self, img, pos, delay=0.0, kind='rise'):
        self.img, self.pos, self.delay, self.kind = img, pos, delay, kind


def sprite(fn):
    lay = new_layer()
    fn(lay)
    bb = lay.getbbox()
    if bb is None:
        return None
    pad = 4
    bb = (max(0, bb[0] - pad), max(0, bb[1] - pad), min(W, bb[2] + pad), min(H, bb[3] + pad))
    return lay.crop(bb), (bb[0], bb[1])


class Page:
    def __init__(self, start, end, step=0.16):
        self.start, self.end, self.step = start, end, step
        self.els = []
        self._d = 0.35

    def add(self, fn, kind='rise', gap=None, delay=None):
        r = sprite(fn)
        if r is None:
            return
        d = self._d if delay is None else delay
        self.els.append(El(r[0], r[1], d, kind))
        self._d = d + (self.step if gap is None else gap)

    def text(self, y, txt, fs, col, tr=0, **kw):
        wg = 12 if fs[0] == 'script' else 0
        feats = kw.pop('features', None)
        self.add(lambda L: draw_text(L, CX, y, txt, font(*fs), col, tracking=tr, word_gap=wg, features=feats), **kw)

    def star(self, y, r=10, **kw):
        self.add(lambda L: star(L, CX, y, r, GOLD), kind='fade', **kw)

    def divider(self, y, w=300, **kw):
        self.add(lambda L: divider(L, CX, y, w, GOLD), kind='fade', **kw)

    def render(self, frame, t):
        if t < self.start or t > self.end:
            return
        out_a = 1.0 - ease_io((t - (self.end - 0.7)) / 0.7)
        for e in self.els:
            lt = t - self.start - e.delay
            if lt <= 0:
                continue
            a = ease(lt / 0.8) * out_a
            if a <= 0.004:
                continue
            img = e.img
            x, y = e.pos
            if e.kind == 'rise':
                y += int(round((1 - ease(lt / 0.9)) * 24))
            elif e.kind == 'pop':
                s = 0.6 + 0.4 * ease(lt / 0.6) + 0.06 * math.sin(min(lt / 0.6, 1) * math.pi)
                nw, nh = max(1, int(img.width * s)), max(1, int(img.height * s))
                cxp, cyp = x + img.width / 2, y + img.height / 2
                img = img.resize((nw, nh), Image.BICUBIC)
                x, y = int(cxp - nw / 2), int(cyp - nh / 2)
            if a < 0.999:
                img = img.copy()
                al = img.getchannel('A').point(lambda v: int(v * a))
                img.putalpha(al)
            frame.alpha_composite(img, (int(x), int(y)))


# ---------------------------------------------------------------- pages
def build_pages():
    pages = []
    bism = Image.open(S + 'work/bismillah.png')

    # P1 cover -------------------------------------------------------
    p = Page(6.4, 14.6)
    p.add(lambda L: L.alpha_composite(bism, (325, 318)), kind='fade')
    p.star(470)
    p.text(540, 'JEMPUTAN KE', ('cinzel', 26, 600), NAVY, 6)
    p.text(690, 'Majlis Tahlil', ('script', 116), NAVY, gap=0.3)
    p.text(780, '&', ('script', 84), OLIVE)
    p.text(905, 'Kesyukuran', ('script', 116), NAVY, gap=0.3)
    p.text(995, 'DAN DOA SELAMAT', ('cinzel', 31, 600), NAVY, 5)
    p.star(1062)
    p.text(1160, '3 / 1 / 2027', ('cinzel', 58, 400), INK, 10)
    p.text(1222, 'AHAD', ('cinzel', 24, 600), GOLD, 8)
    p.text(1266, '11.00 PAGI – 5.00 PETANG', ('cinzel', 22, 500), INK, 3)
    pages.append(p)

    # P2 wording -----------------------------------------------------
    p = Page(15.0, 23.4, step=0.14)
    o = 70
    p.text(425 + o, 'Assalamualaikum w.b.t.', ('serif_i', 34, b'Medium Italic'), INK)
    p.text(466 + o, '& Salam Sejahtera', ('serif_i', 34, b'Medium Italic'), INK)
    p.star(510 + o)
    body = ('serif', 32, b'Medium')
    p.text(572 + o, 'Dengan penuh kesyukuran kehadrat', body, INK)
    p.text(614 + o, 'Allah SWT, dengan keredhaan dan', body, INK)
    p.text(656 + o, 'keizinanNya, kami', body, INK)
    nm = ('cinzel', 25, 600)
    p.text(735 + o, 'ABDUL KARIM BIN ABDUL RAFAR', nm, NAVY, 2)
    p.text(783 + o, '&', ('script', 46), OLIVE)
    p.text(830 + o, 'NORSIAH BINTI ABU BAKAR', nm, NAVY, 2)
    p.text(905 + o, 'menjemput tuan/puan seisi keluarga', body, INK)
    p.text(947 + o, 'untuk hadir ke Majlis Tahlil', body, INK)
    p.text(989 + o, 'dan Kesyukuran kami.', body, INK)
    p.star(1035 + o)
    p.text(1080 + o, 'PADA', ('cinzel', 20, 600), GOLD, 6)
    p.text(1128 + o, 'AHAD \u00b7 3 JANUARI 2027', ('cinzel', 31, 600), NAVY, 3)
    pages.append(p)

    # P3 calendar ----------------------------------------------------
    p = Page(23.8, 31.6, step=0.12)
    p.text(468, 'SIMPAN TARIKH INI', ('cinzel', 22, 600), GOLD, 6)
    p.text(600, 'Januari', ('script', 124), NAVY, gap=0.25)
    p.text(662, '2027', ('cinzel', 30, 600), INK, 10)
    cw, x0 = 92, CX - 3 * 92
    hdr = ['A', 'I', 'S', 'R', 'K', 'J', 'S']

    def header(L):
        for i, h in enumerate(hdr):
            draw_text(L, x0 + i * cw, 740, h, font('cinzel', 22, 600), GOLD)
    p.add(header, kind='fade')
    hl = sprite(lambda L: ImageDraw.Draw(L).ellipse([x0 - 33, 878 - 33 - 10, x0 + 33, 878 + 33 - 10], fill=NAVY + (255,)))
    days = [None] * 5 + list(range(1, 32))
    rows = [days[i:i + 7] for i in range(0, len(days), 7)]
    for ri, row in enumerate(rows):
        yy = 810 + ri * 68

        def rowfn(L, row=row, yy=yy):
            for ci, dnum in enumerate(row):
                if dnum is None or dnum == 3:
                    continue
                draw_text(L, x0 + ci * cw, yy, str(dnum), font('serif', 32, b'SemiBold'), INK, features=['lnum'])
        p.add(rowfn, kind='fade', gap=0.1)
    p.els.append(El(hl[0], hl[1], p._d + 0.2, 'pop'))
    p.add(lambda L: draw_text(L, x0, 878, '3', font('serif', 34, b'Bold'), CREAM, features=['lnum']), kind='fade', delay=p._d + 0.45)
    p.divider(1196, 260)
    p.text(1250, 'AHAD · 03 . 01 . 2027', ('cinzel', 28, 600), NAVY, 3)
    p.text(1295, '11.00 PAGI – 5.00 PETANG', ('cinzel', 22, 500), INK, 3)
    pages.append(p)

    # P4 venue -------------------------------------------------------
    p = Page(32.0, 39.2)
    p.text(520, 'LOKASI', ('cinzel', 22, 600), GOLD, 8)
    p.text(645, 'Tempat Majlis', ('script', 106), NAVY, gap=0.3)
    p.star(718)
    p.add(lambda L: pin(L, CX, 790), kind='fade')
    fv = ('serif', 38, b'SemiBold')
    p.text(880, 'Lot 14702,', fv, NAVY)
    p.text(928, 'Jalan Expo Luar Kamunting', fv, NAVY)
    p.text(976, 'Baru Tambahan,', fv, NAVY)
    p.text(1024, '34600 Kamunting Perak.', fv, NAVY)
    p.divider(1098, 300)
    p.text(1170, 'AHAD · 3 JANUARI 2027', ('cinzel', 31, 600), NAVY, 3)
    p.text(1216, '11.00 PAGI – 5.00 PETANG', ('cinzel', 23, 500), INK, 3)
    pages.append(p)

    # P5 tentatif ----------------------------------------------------
    p = Page(39.6, 47.0)
    p.text(530, 'Tentatif Majlis', ('script', 104), NAVY, gap=0.3)
    p.star(600)
    items = [('11.00 PAGI', 'Majlis Tahlil Bermula'),
             ('12.00 TENGAH HARI', 'Jamuan Makan'),
             ('2.00 PETANG', 'Ketibaan Rombongan Meminang'),
             ('5.00 PETANG', 'Majlis Bersurai')]
    y = 690
    for i, (tm, ev) in enumerate(items):
        p.text(y, tm, ('cinzel', 25, 600), GOLD, 4, gap=0.1)
        p.text(y + 50, ev, ('serif', 38, b'SemiBold'), NAVY, gap=0.22)
        if i < len(items) - 1:
            p.star(y + 100, 7, gap=0.05)
        y += 160
    pages.append(p)

    # P6 closing -----------------------------------------------------
    p = Page(47.4, 54.6, step=0.14)
    fi = ('serif_i', 34, b'Medium Italic')
    p.text(470, 'Semoga kehadiran tuan/puan dapat', fi, INK)
    p.text(512, 'menyerikan majlis serta mendapat', fi, INK)
    p.text(554, 'keberkatan dan rahmat daripada', fi, INK)
    p.text(596, 'Allah SWT.', fi, INK)
    p.divider(660, 300)
    p.text(735, 'SEBARANG PERTANYAAN,', ('cinzel', 21, 600), GOLD, 5)
    p.text(840, 'Sila Hubungi', ('script', 100), NAVY, gap=0.3)
    y = 960
    for n, ph in [('Karim', '012-5243954'), ('Hidayah', '011-65483954'), ('Alisa', '013-2942877')]:
        p.text(y, n, ('script', 64), NAVY, gap=0.12)
        p.add(lambda L, y=y, ph=ph: (phone_icon(L, CX - text_width(ph, font('cinzel', 31, 600), 3) / 2 - 30, y + 38),
                                      draw_text(L, CX + 4, y + 50, ph, font('cinzel', 31, 600), INK, tracking=3)), gap=0.22)
        y += 135
    pages.append(p)
    return pages


def pin(L, cx, cy):
    d = ImageDraw.Draw(L)
    r = 15
    d.ellipse([cx - r, cy - r - 8, cx + r, cy + r - 8], fill=GOLD + (255,))
    d.polygon([(cx - r * 0.88, cy - 2), (cx + r * 0.88, cy - 2), (cx, cy + 24)], fill=GOLD + (255,))
    d.ellipse([cx - 6, cy - 14, cx + 6, cy - 2], fill=(233, 222, 200, 255))


def phone_icon(L, cx, cy):
    """Telephone glyph (gold)."""
    from PIL import ImageFont
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 30)
    ImageDraw.Draw(L).text((cx - 6, cy + 2), '\u260e', font=f, fill=GOLD + (255,), anchor='mm')


# ---------------------------------------------------------------- intro / outro
def mini_card(kind):
    card = Image.open(S + 'work/minicard.png').copy()   # 920x800 incl 40 pad, paper 840x720
    seal = Image.open(S + 'work/seal.png')
    lay = new_layer(card.width, card.height)
    cx = card.width // 2
    draw_text(lay, cx, 165, 'JEMPUTAN KE', font('cinzel', 25, 600), NAVY, tracking=6)
    star(lay, cx, 200, 8, GOLD)
    draw_text(lay, cx, 312, 'Majlis Tahlil', font('script', 98), NAVY)
    draw_text(lay, cx, 377, '&', font('script', 58), OLIVE)
    draw_text(lay, cx, 472, 'Kesyukuran', font('script', 98), NAVY)
    draw_text(lay, cx, 547, 'DAN DOA SELAMAT', font('cinzel', 26, 600), NAVY, tracking=5)
    draw_text(lay, cx, 592, '03 . 01 . 2027', font('cinzel', 25, 500), GOLD, tracking=6)
    card.alpha_composite(lay)
    # gold line + seal
    ln = new_layer(card.width + 200, card.height)
    d = ImageDraw.Draw(ln)
    ly = 700
    d.line([(60, ly), (card.width + 140, ly)], fill=(200, 170, 110, 255), width=2)
    d.line([(60, ly + 4), (card.width + 140, ly + 4)], fill=(170, 140, 85, 200), width=1)
    full = Image.new('RGBA', (card.width + 200, card.height + 60), (0, 0, 0, 0))
    full.alpha_composite(card, (100, 0))
    full.alpha_composite(ln)
    full.alpha_composite(seal, (full.width // 2 - seal.width // 2, ly - seal.height // 2))
    return full


def build_intro():
    satin = Image.open(S + 'work/satin.png').convert('RGBA')
    big = satin.resize((int(W * 1.08), int(H * 1.08)), Image.BICUBIC)
    card = mini_card('intro')
    t1 = sprite(lambda L: draw_text(L, CX, 300, 'ASSALAMUALAIKUM W.B.T.', font('cinzel', 26, 500), CREAM + (230,), tracking=6))
    t2 = sprite(lambda L: draw_text(L, CX, 420, 'Salam Sejahtera', font('script', 100), CREAM))
    t3 = sprite(lambda L: draw_text(L, CX, 400, 'Terima Kasih', font('script', 118), CREAM))
    t4 = sprite(lambda L: draw_text(L, CX, 1590, 'JUMPA ANDA PADA', font('cinzel', 24, 500), CREAM + (200,), tracking=6))
    t5 = sprite(lambda L: draw_text(L, CX, 1645, '03 . 01 . 2027', font('cinzel', 30, 500), CREAM + (220,), tracking=8))
    return dict(satin=big, card=card, t1=t1, t2=t2, t3=t3, t4=t4, t5=t5)


def with_alpha(img, a):
    if a >= 0.999:
        return img
    img = img.copy()
    img.putalpha(img.getchannel('A').point(lambda v: int(v * a)))
    return img


def scaled(img, s):
    if abs(s - 1) < 1e-3:
        return img
    return img.resize((max(1, int(img.width * s)), max(1, int(img.height * s))), Image.BICUBIC)


def satin_frame(I, t, t0):
    """Satin with slow drift."""
    big = I['satin']
    k = (t - t0) / 6.0
    ox = int((big.width - W) * (0.5 + 0.35 * math.sin(k)))
    oy = int((big.height - H) * (0.5 + 0.35 * math.cos(k * 0.8)))
    return big.crop((ox, oy, ox + W, oy + H))


def draw_card_scene(frame, I, t, a_card, s_card, t_title, title='intro', fade=1.0):
    card = I['card']
    if a_card > 0:
        c = with_alpha(scaled(card, s_card), a_card)
        frame.alpha_composite(c, (int(CX - c.width / 2), int(1000 - c.height / 2)))
    if title == 'intro':
        for key, dl in (('t1', 0.0), ('t2', 0.35)):
            img, pos = I[key]
            a = ease((t_title - dl) / 0.9)
            if a * fade > 0.004:
                frame.alpha_composite(with_alpha(img, a * fade), (pos[0], pos[1] + int((1 - a) * 18)))
    else:
        for key, dl in (('t3', 0.0), ('t4', 0.6), ('t5', 0.8)):
            img, pos = I[key]
            a = ease((t_title - dl) / 0.9)
            if a > 0:
                frame.alpha_composite(with_alpha(img, a), (pos[0], pos[1] + int((1 - a) * 18)))


# ---------------------------------------------------------------- petals
class Petals:
    def __init__(self, n=12, seed=11):
        r = np.random.default_rng(seed)
        self.p = []
        for i in range(n):
            self.p.append(dict(x=r.uniform(-100, W), y0=r.uniform(-300, H), sp=r.uniform(55, 95),
                               drift=r.uniform(15, 40), ph=r.uniform(0, 6.28), rot=r.uniform(0, 360),
                               vr=r.uniform(-50, 50), sz=r.uniform(0.7, 1.25), c=i % 3))
        self.sprites = []
        for col in [(214, 192, 146), (150, 166, 204), (238, 228, 206)]:
            im = new_layer(40, 26)
            d = ImageDraw.Draw(im)
            d.ellipse([3, 5, 37, 21], fill=col + (215,))
            d.ellipse([10, 8, 30, 15], fill=tuple(min(255, c + 18) for c in col) + (120,))
            self.sprites.append(im.filter(ImageFilter.GaussianBlur(0.8)))

    def render(self, frame, t, alpha=1.0):
        if alpha <= 0:
            return
        for q in self.p:
            y = (q['y0'] + q['sp'] * t) % (H + 200) - 100
            x = q['x'] + q['sp'] * 0.45 * t % (W + 200) + q['drift'] * math.sin(t * 0.9 + q['ph'])
            x = x % (W + 200) - 100
            spr = self.sprites[q['c']]
            spr = spr.resize((int(40 * q['sz']), int(26 * q['sz'] * (0.6 + 0.4 * abs(math.sin(t * 1.3 + q['ph']))))))
            spr = spr.rotate(q['rot'] + q['vr'] * t, expand=True, resample=Image.BICUBIC)
            frame.alpha_composite(with_alpha(spr, alpha * 0.7), (int(x), int(y)))


# ---------------------------------------------------------------- frame
G = {}


def init(draft):
    G['draft'] = draft
    G['base'] = Image.open(S + 'work/base_clean.png').convert('RGBA')
    G['pages'] = build_pages()
    G['I'] = build_intro()
    G['petals'] = Petals()


def make_frame(t):
    I = G['I']
    base = G['base']
    # --- intro 0-6.6 / outro 54.4-60 on satin
    if t < 6.6:
        frame = satin_frame(I, t, 0)
        a = ease((t - 0.2) / 1.2)
        s = 0.94 + 0.06 * ease((t - 0.2) / 1.4)
        out = ease_io((t - 4.7) / 0.9)
        draw_card_scene(frame, I, t, a * (1 - out), s + 0.12 * out, t - 1.0, fade=1 - out)
        bi = ease_io((t - 5.0) / 1.4)
        if bi > 0:
            sc = 1.08 - 0.08 * bi
            b = scaled(base, sc)
            b = b.crop(((b.width - W) // 2, (b.height - H) // 2, (b.width - W) // 2 + W, (b.height - H) // 2 + H))
            frame.alpha_composite(with_alpha(b, bi))
        G['petals'].render(frame, t, 0.8 * ease(t / 2))
    elif t < 54.4:
        frame = base.copy()
        for p in G['pages']:
            p.render(frame, t)
        G['petals'].render(frame, t, 0.8)
    else:
        frame = satin_frame(I, t, 54.4)
        bo = 1 - ease_io((t - 54.4) / 1.3)
        a = ease((t - 54.9) / 1.2)
        draw_card_scene(frame, I, t, a, 0.94 + 0.06 * a, t - 55.6, title='outro')
        if bo > 0:
            sc = 1.0 + 0.06 * (1 - bo)
            b = scaled(base, sc)
            b = b.crop(((b.width - W) // 2, (b.height - H) // 2, (b.width - W) // 2 + W, (b.height - H) // 2 + H))
            frame.alpha_composite(with_alpha(b, bo))
        G['petals'].render(frame, t, 0.8)
    # fade from / to black
    fb = max(1 - ease(t / 0.6), ease_io((t - (DUR - 1.2)) / 1.2))
    if G['draft']:
        frame = watermark(frame)
    if fb > 0:
        frame = Image.blend(frame, Image.new('RGBA', (W, H), (4, 7, 18, 255)), fb)
    return frame.convert('RGB')


def worker(args):
    draft, i0, i1, path = args
    init(draft)
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
           '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', path]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(i0, i1):
        pr.stdin.write(make_frame(i / FPS).tobytes())
    pr.stdin.close()
    pr.wait()
    return path


if __name__ == '__main__':
    mode, out = sys.argv[1], sys.argv[2]
    draft = mode == 'draft'
    if '--preview' in sys.argv:
        ts = [float(x) for x in sys.argv[sys.argv.index('--preview') + 1].split(',')]
        init(draft)
        for t in ts:
            make_frame(t).save(f'{out}_{t:05.1f}.png')
        sys.exit()
    N = int(DUR * FPS)
    tmp = S + 'work/seg_' + mode
    os.makedirs(tmp, exist_ok=True)
    k = 4
    chunks = [(draft, N * j // k, N * (j + 1) // k, f'{tmp}/s{j}.mp4') for j in range(k)]
    with Pool(k) as pool:
        segs = pool.map(worker, chunks)
    with open(f'{tmp}/list.txt', 'w') as f:
        for sgm in segs:
            f.write(f"file '{sgm}'\n")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/list.txt',
                    '-i', MUSIC, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                    '-af', f'afade=t=in:st=0:d=1.0,afade=t=out:st={DUR - 3.5}:d=3.5', '-t', str(DUR),
                    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], check=True)
    print('wrote', out)
