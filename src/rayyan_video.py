"""Animated 9:16 invitation: Majlis Aqiqah & Cukur Jambul, Muhammad Rayyan.

  python3 src/rayyan_video.py [--fps 60] [--still t1,t2,..] [--pages]

  0.0 - 5.0   Pembukaan     green backdrop, the arch card rises in, its gold line glints,
                            the moon and stars lower on their strings and swing, bismillah
  4.6 - 19.2  Kad utama     the card as designed, title written in, illustration settles in
                            (baby breathing, lantern glowing, leaves swaying), name shimmers
  20.0 - 28.4 Simpan Tarikh February 2027 calendar, the 6th circled, date + time, two lanterns
  29.2 - 36.4 Lokasi        pin, "Kediaman kami, Bangi", date line, the mosque rises in
  37.2 - 47.0 Penutup       "Terima Kasih", name, illustration returns, sparkles gather
                            along the gold line, zoom out over the green, glow fade
"""
import os
import sys
import argparse
import subprocess
import multiprocessing as mp
import numpy as np
import cv2
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import layers as L  # noqa: E402
import rayyan_layers as RL  # noqa: E402
import render_video as R  # noqa: E402
from layers import Sprite, make_font, scaled, text_sprite  # noqa: E402
from compose import affine, translate, draw, to_uint8  # noqa: E402
from render_video import (Item, sway, bob, put, put_at, prog, smooth, ease_out, ease_io,  # noqa: E402
                          cam_matrix, shifted, _CircleItem)

W, H = L.W, L.H
CX, CY = W / 2.0, H / 2.0
DURATION = 47.0
GREEN = np.array([189, 191, 161], np.float32)
CREAM = np.array([253, 246, 232], np.float32)
OLIVE, OLIVE_HI, SAGE, GOLD = RL.OLIVE, RL.OLIVE_HI, RL.SAGE, RL.GOLD

T_MAIN_OUT = 19.2
T_CAL_IN, T_CAL_OUT = 20.0, 27.6
T_LOK_IN, T_LOK_OUT = 28.8, 35.6
T_END_IN = 36.6
T_GATHER = 40.2
MAIN_ONLY_SPARKS = {11, 12, 13}
T_ZOOM = 41.8

R.T_ZOOM = T_ZOOM
R.CAM_KEYS = [
    (0.0, 1.08, 540, 960),
    (4.6, 1.00, 540, 960),
    (5.4, 1.00, 540, 960),
    (7.4, 1.09, 540, 640),
    (9.4, 1.07, 540, 1440),
    (10.8, 1.07, 540, 1420),
    (12.4, 1.08, 540, 1060),
    (15.4, 1.06, 540, 1200),
    (17.8, 1.00, 540, 960),
    (20.2, 1.00, 540, 960),
    (27.2, 1.04, 540, 930),
    (29.0, 1.00, 540, 960),
    (35.4, 1.04, 540, 990),
    (37.0, 1.00, 540, 960),
    (T_ZOOM, 1.03, 540, 960),
    (T_ZOOM + 2.8, 0.86, 540, 960),
    (DURATION, 0.845, 540, 960),
]


# --------------------------------------------------------- motion helpers ---
def vwipe(img, k, feather=40.0):
    """Reveal from the top down (a string being lowered)."""
    h = img.shape[0]
    y = np.arange(h, dtype=np.float32)
    pos = -feather + k * (h + 2 * feather)
    m = np.clip((pos - y) / feather, 0, 1)
    m = m * m * (3 - 2 * m)
    return img * m[:, None, None]


def hang_swing(t0, period, amp, phase=0.0, drop=1.6):
    """Lowered on its string, swings wide as it lands, settles into a gentle sway."""
    def f(t):
        k = prog(t, t0, drop)
        land = prog(t, t0 + drop * 0.7, 3.2)
        a = amp + 0.16 * np.exp(-3.0 * land) * (land > 0)
        rot = a * np.sin(2 * np.pi * (t - t0) / period + phase) * smooth(prog(t, t0 + drop * 0.5, 0.6))
        out = {"rot": rot}
        if k < 1:
            out["img_fn"] = lambda im, k=k: vwipe(im, ease_io(k))
        return out
    return f


def feathered(s, left=0, right=0, top=0, bottom=0, name=None):
    """Copy of a sprite with its alpha faded towards the given edges (for crops that cut through scenery)."""
    img = s.img.copy()
    h, w = img.shape[:2]
    m = np.ones((h, w), np.float32)
    x = np.arange(w, dtype=np.float32)
    y = np.arange(h, dtype=np.float32)
    if left:
        m *= np.clip(x / left, 0, 1)[None, :]
    if right:
        m *= np.clip((w - 1 - x) / right, 0, 1)[None, :]
    if top:
        m *= np.clip(y / top, 0, 1)[:, None]
    if bottom:
        m *= np.clip((h - 1 - y) / bottom, 0, 1)[:, None]
    m = m * m * (3 - 2 * m)
    return Sprite(name or s.name, img * m[..., None], s.x, s.y, s.kind)


def breathe(start, period=3.8, amp=0.008):
    def f(t):
        w = smooth(prog(t, start, 1.0))
        return {"sy": 1 + amp * np.sin(2 * np.pi * t / period) * w, "sx": 1 + amp * 0.35 * np.sin(2 * np.pi * t / period) * w}
    return f


def combine(*fs):
    def f(t):
        out = {}
        for g in fs:
            for k, v in g(t).items():
                if k == "img_fn":
                    prev = out.get("img_fn")
                    out[k] = v if prev is None else (lambda im, a=prev, b=v: b(a(im)))
                elif k in ("sx", "sy", "opacity"):
                    out[k] = out.get(k, 1.0) * v
                else:
                    out[k] = out.get(k, 0.0) + v
        return out
    return f


def gold_line(arch):
    """Points along the arch's gold line, from the top centre down each side."""
    d = cv2.distanceTransform(arch, cv2.DIST_L2, 5)
    m = (d > 20).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)[:, 0, :].astype(np.float32)
    top = np.argmin(c[:, 1] + 0.02 * np.abs(c[:, 0] - CX))
    c = np.roll(c, -top, axis=0)
    sides = {}
    for side, seq in ((-1, c), (1, np.roll(c[::-1], 1, axis=0))):
        # walk until the bottom (above the cloud bank)
        stop = np.nonzero(seq[:, 1] > 1700)[0]
        seq = seq[:stop[0]] if len(stop) else seq
        seg = np.r_[0, np.cumsum(np.hypot(*np.diff(seq, axis=0).T))]
        sides[side] = (seq, seg / seg[-1])
    # the contour starts at the top and runs one way: make side -1 the left one
    if sides[-1][0][len(sides[-1][0]) // 2, 0] > CX:
        sides[-1], sides[1] = sides[1], sides[-1]
    return sides


# ------------------------------------------------------------------ scene ---
class Scene:
    def __init__(self):
        self.sp, card, back, self.arch = RL.build()
        # fade the card out at the frame edges (clouds) so the zoom-out shows no hard cut
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        edge = np.clip(np.minimum.reduce([xx, W - 1 - xx, H - 1 - yy]) / 70.0, 0, 1)
        edge = np.where(yy < 1600, 1.0, edge).astype(np.float32)
        self.card = card * edge[..., None]
        self.back = back
        sh = cv2.GaussianBlur(cv2.copyMakeBorder((self.card[..., 3] / 255.0).astype(np.float32), 120, 120, 120, 120,
                                                 cv2.BORDER_CONSTANT, 0), (0, 0), 30) * 0.32
        self.shadow = np.dstack([sh[..., None] * np.array([70, 80, 52], np.float32), sh * 255.0]).astype(np.float32)
        self.line = gold_line(self.arch)
        self.star_mid = L.star_sprite(11)
        self.star_small = L.star_sprite(7)
        self.star_sage = L.star_sprite(9, colour=(170, 182, 136), core=(250, 252, 236))
        self.glow = {r: R.Scene._glow(r) for r in (10, 18, 30, 46, 70)}
        self.sageglow = {r: R.Scene._glow(r, col=(214, 222, 186), strength=0.5) for r in (18, 30)}
        self.mote = {r: R.Scene._glow(r * 0.8, col=(255, 240, 206), strength=0.42) for r in (10, 18)}
        self.items = []
        self._persistent()
        self._main()
        self._calendar()
        self._lokasi()
        self._closing()
        self._particles()
        self._vignette()

    def line_point(self, k, side):
        pts, u = self.line[side]
        i = int(np.clip(np.searchsorted(u, k), 0, len(u) - 1))
        return float(pts[i, 0]), float(pts[i, 1])

    # -- text helpers -------------------------------------------------------
    def heading(self, name, text, top, size=112):
        f = make_font("GreatVibes-Regular.ttf", size)
        return text_sprite(name, text, f, OLIVE_HI, CX, top, stroke=1.1, colour2=(74, 84, 54))

    def caps(self, name, text, top, size=30, colour=OLIVE, tracking=0.28):
        return text_sprite(name, text, make_font("CormorantGaramond[wght].ttf", size, 650), colour, CX, top, tracking=tracking)

    def serif(self, name, text, top, size=56, colour=OLIVE, wght=560, italic=False):
        fn = "CormorantGaramond-Italic[wght].ttf" if italic else "CormorantGaramond[wght].ttf"
        return text_sprite(name, text, make_font(fn, size, wght), colour, CX, top)

    def divider(self, y, t0, out, f=1.0, kind="star"):
        """A divider from the card: the small star (or the mosque) with hairlines drawing outwards."""
        sp = self.sp
        if kind == "star":
            st, l, r = sp["div2_star"], sp["div2_l"], sp["div2_r"]
        else:
            st, l, r = sp["mosque_div"], sp["div1_l"], sp["div1_r"]
        ly = l.y - st.y
        st2 = scaled(st, f, CX - st.w * f / 2, y, name=st.name + "_c")
        l2 = scaled(l, f, CX - (CX - l.x) * f, y + ly * f, name=l.name + "_c")
        r2 = scaled(r, f, CX + (r.x - CX) * f, y + (r.y - st.y) * f, name=r.name + "_c")
        if kind == "star":
            def amb(t):
                k = ease_out(prog(t, t0, 1.1))
                return {"rot": -2.4 * (1 - k) + 0.12 * np.sin(2 * np.pi * t / 3.0) * smooth(prog(t, t0 + 1.2, 1.0))}
            first = Item(st2, t0, 1.0, rise=0, scale_from=0.2, blur=0, t_out=out, amb=amb)
        else:
            first = Item(st2, t0, 1.3, rise=26, scale_from=0.8, blur=3, t_out=out, anchor=(st2.w / 2, st2.h))
        return [first,
                Item(l2, t0 + 0.25, 1.2, style="rl", feather=60, t_out=out),
                Item(r2, t0 + 0.25, 1.2, style="lr", feather=60, t_out=out)]

    def glint(self, s, t0, dur, glow=None, wave=0.15):
        """A gold glint travelling along a line of writing as it is revealed."""
        g = glow or self.glow[30]

        def f(dst, t, k, op):
            kn = ease_io(prog(t, t0, dur))
            if 0 < kn < 1:
                x = s.x - 30 + kn * (s.w + 60)
                y = s.y + s.h * (0.5 - wave * np.sin(kn * 18))
                put_at(dst, t, g, x, y, opacity=0.85 * np.sin(np.pi * kn) ** 0.5)
                put_at(dst, t, self.star_mid, x, y, opacity=np.sin(np.pi * kn) ** 0.5, rot=t * 2.5)
        return f

    # -- things that stay all the way through ------------------------------
    def _persistent(self):
        sp, it = self.sp, self.items
        for i, (nm, *_rest) in enumerate(RL.HANGING):
            s = sp[nm]
            t0 = 1.5 + [0.5, 0.25, 0.0, 0.35, 0.6][i]
            per = [3.4, 3.0, 4.2, 3.1, 3.6][i]
            amp = 0.022 if nm == "moon" else 0.045
            extra = None
            if nm == "moon":
                c = (s.x + s.w * 0.45, s.y + s.h * 0.72)

                def extra(dst, t, k, op, c=c):
                    pulse = 0.5 + 0.5 * np.sin(2 * np.pi * t / 3.3)
                    put_at(dst, t, self.glow[46], c[0], c[1], opacity=op * (0.25 + 0.25 * pulse) * smooth(prog(t, 2.6, 1.0)))
            it.append(Item(s, t0, 0.1, rise=0, blur=0, amb=hang_swing(t0, per, amp, phase=i * 0.9),
                           anchor=s.pivot, extra=extra))
        bis = sp["bismillah"]
        it.append(Item(bis, 3.3, 1.8, style="rl", feather=80, extra=self.glint_rl(bis, 3.3, 1.8)))

    def glint_rl(self, s, t0, dur):
        def f(dst, t, k, op):
            kn = ease_io(prog(t, t0, dur))
            if 0 < kn < 1:
                x = s.x + s.w + 30 - kn * (s.w + 60)
                y = s.y + s.h * (0.5 - 0.12 * np.sin(kn * 16))
                put_at(dst, t, self.glow[30], x, y, opacity=0.85 * np.sin(np.pi * kn) ** 0.5)
                put_at(dst, t, self.star_mid, x, y, opacity=np.sin(np.pi * kn) ** 0.5, rot=-t * 2.5)
        return f

    def lantern_extra(self, s, start):
        """Warm candle glow breathing inside the lantern glass."""
        gx, gy = s.w * 0.52, s.h * 0.58

        def f(dst, t, k, op):
            w = smooth(prog(t, start, 1.2)) * op
            if w <= 0:
                return
            n = 0.55 * np.sin(t * 7.3) + 0.3 * np.sin(t * 12.9 + 1.0) + 0.15 * np.sin(t * 23.0)
            put_at(dst, t, self.glow[70], s.x + gx, s.y + gy, opacity=w * (0.42 + 0.1 * n))
            put_at(dst, t, self.glow[30], s.x + gx, s.y + gy, opacity=w * (0.5 + 0.18 * n))
        return f

    def illustration(self, t0, out, dy=0.0, order=(0.0, 0.3, 0.5, 0.75, 0.95, 1.1)):
        sp, res = self.sp, []
        o = dict(zip(("bed", "sleep", "mosque", "lantern", "leaves_l", "leaves_r"), order))
        bed = shifted(sp["bed"], 0, dy)
        res.append(Item(bed, t0 + o["bed"], 1.6, rise=24, blur=4, p=1.03, t_out=out))
        mq = shifted(sp["mosque"], 0, dy)
        res.append(Item(mq, t0 + o["mosque"], 1.8, rise=60, blur=5, p=0.985, t_out=out,
                        amb=bob(6.0, 2.0, 0.5, start=t0 + 2.4)))
        for nm, rot0 in (("leaves_l", 0.022), ("leaves_r", 0.03)):
            lv = shifted(sp[nm], 0, dy)
            res.append(Item(lv, t0 + o[nm], 1.4, rise=18, blur=3, p=1.05, t_out=out,
                            amb=sway(4.6 if nm == "leaves_l" else 4.0, rot0, phase=1.3 if nm == "leaves_r" else 0.0, start=t0 + o[nm] + 1.0),
                            anchor=(lv.w * 0.5, lv.h)))
        sl = shifted(sp["sleep"], 0, dy)
        res.append(Item(sl, t0 + o["sleep"], 1.7, rise=34, blur=4, p=1.03, t_out=out,
                        amb=breathe(t0 + o["sleep"] + 1.6), anchor=(sl.w * 0.45, sl.h * 0.95)))
        ln = shifted(sp["lantern"], 0, dy)

        def lamp(t, s=t0 + o["lantern"]):
            k = prog(t, s, 1.4)
            return {"dy": -40 * (1 - ease_out(k)) + 1.6 * np.sin(2 * np.pi * t / 4.4) * smooth(prog(t, s + 1.4, 1.0))}
        res.append(Item(ln, t0 + o["lantern"], 1.3, rise=0, blur=3, p=1.04, t_out=out, amb=lamp,
                        extra=self.lantern_extra(ln, t0 + o["lantern"] + 1.0)))
        return res

    # -- scene 1: the card --------------------------------------------------
    def _main(self):
        sp, it, out = self.sp, self.items, T_MAIN_OUT
        it.append(Item(sp["majlis"], 4.8, 1.2, rise=16, t_out=out))
        it.append(Item(sp["majlis_l"], 5.1, 1.2, style="rl", feather=60, t_out=out))
        it.append(Item(sp["majlis_r"], 5.1, 1.2, style="lr", feather=60, t_out=out))
        aq = sp["aqiqah"]
        it.append(Item(aq, 5.4, 1.8, style="lr", feather=90, t_out=out, extra=self.glint(aq, 5.4, 1.8)))
        amp = sp["amp"]

        def amp_amb(t):
            k = prog(t, 6.6, 1.0)
            return {"rot": 0.5 * (1 - ease_out(k)) * np.cos(k * 8)}
        it.append(Item(amp, 6.6, 0.9, rise=0, scale_from=0.3, blur=2, t_out=out, amb=amp_amb))
        ck = sp["cukur"]

        def ck_amb(t):
            return {"img_fn": lambda im: R.shimmer(im, prog(t, 16.4, 1.6), strength=0.3) if t > 16.2 else im}
        it.append(Item(ck, 6.9, 2.0, style="lr", feather=100, t_out=out, amb=ck_amb, extra=self.glint(ck, 6.9, 2.0)))
        it += self.divider(sp["mosque_div"].y, 8.2, out, kind="mosque")
        # camera is down at the illustration by now
        it += self.illustration(8.6, out)
        it.append(Item(sp["dengan1"], 11.0, 1.3, t_out=out))
        it.append(Item(sp["dengan2"], 11.35, 1.3, t_out=out))
        name = sp["name"]

        def name_amb(t):
            return {"img_fn": lambda im: R.shimmer(im, prog(t, 14.6, 1.6)) if t > 14.4 else im}
        it.append(Item(name, 11.9, 2.4, style="lr", feather=90, t_out=out, amb=name_amb,
                       extra=self.glint(name, 11.9, 2.4)))
        it += self.divider(sp["div2_star"].y, 13.7, out)
        it.append(Item(sp["putera"], 14.1, 1.4, style="center", feather=120, t_out=out))
        it.append(Item(sp["sabtu"], 14.7, 1.2, t_out=out))
        it.append(Item(sp["time"], 15.1, 1.2, t_out=out))
        it.append(Item(sp["kediaman"], 15.5, 1.2, t_out=out))
        it.append(Item(sp["semoga"], 16.0, 1.6, style="lr", feather=80, t_out=out))
        it.append(Item(sp["end_star"], 16.5, 1.0, rise=0, scale_from=0.2, blur=0, t_out=out,
                       amb=lambda t: {"rot": -2.4 * (1 - ease_out(prog(t, 16.5, 1.1)))}))
        it.append(Item(sp["end_l"], 16.7, 1.1, style="rl", feather=50, t_out=out))
        it.append(Item(sp["end_r"], 16.7, 1.1, style="lr", feather=50, t_out=out))

    # -- scene 2: Simpan Tarikh ---------------------------------------------
    def _calendar(self):
        sp, t0, out, it = self.sp, T_CAL_IN, T_CAL_OUT, self.items
        title = self.heading("cal_title", "Simpan Tarikh", 412)
        it.append(Item(title, t0, 1.7, style="lr", feather=80, t_out=out, extra=self.glint(title, t0, 1.7)))
        it += self.divider(title.y + title.h + 2, t0 + 0.8, out, f=0.85)
        month = self.caps("cal_month", "FEBRUARI", title.y + title.h + 70, size=44, colour=OLIVE, tracking=0.32)
        year = self.caps("cal_year", "2027", month.y + month.h + 10, size=32, colour=GOLD)
        it.append(Item(month, t0 + 1.3, 1.1, t_out=out))
        it.append(Item(year, t0 + 1.5, 1.1, t_out=out))
        colw, rowh = 96, 86
        hy = year.y + year.h + 36
        wk = make_font("CormorantGaramond[wght].ttf", 27, 700)
        for c, ch in enumerate("AISRKJS"):  # Ahad, Isnin, Selasa, Rabu, Khamis, Jumaat, Sabtu
            s = text_sprite(f"wk{c}", ch, wk, SAGE if c not in (0, 6) else GOLD, CX + (c - 3) * colw, hy)
            it.append(Item(s, t0 + 1.8 + c * 0.05, 0.8, rise=10, blur=2, t_out=out))
        line = np.zeros((6, 640, 4), np.float32)
        ramp = np.clip(np.minimum(np.arange(640), 639 - np.arange(640)) / 60.0, 0, 1) * 0.7
        line[2:4, :, 3] = ramp * 255
        line[2:4, :, :3] = ramp[:, None] * np.array(GOLD, np.float32)
        it.append(Item(Sprite("cal_line", line, CX - 320, hy + 42, "content"), t0 + 2.0, 1.2, style="center", feather=80, t_out=out))
        num = make_font("CormorantGaramond[wght].ttf", 46, 560)
        gy0 = hy + 64
        target = None
        for d in range(1, 29):
            idx = d  # 1 February 2027 is a Monday (Isnin)
            r, c = idx // 7, idx % 7
            cx, cy = CX + (c - 3) * colw, gy0 + r * rowh + rowh / 2
            s = text_sprite(f"d{d}", str(d), num, OLIVE, cx, 0)
            s.y = cy - s.h / 2
            it.append(Item(s, t0 + 2.2 + r * 0.16 + c * 0.05, 0.8, rise=12, blur=2, t_out=out))
            if d == 6:
                target = (cx, cy)
        tc = t0 + 4.0
        it.append(_CircleItem(self, target, tc, out, colour=(176, 136, 76), blush=(232, 236, 208)))
        st = sp["spark0"]
        gs = Sprite("cal_star", st.img, target[0] + 30, target[1] - 80, "content")
        it.append(Item(gs, tc + 1.0, 0.9, rise=10, scale_from=0.3, blur=0, t_out=out,
                       amb=lambda t: {"rot": -1.5 * (1 - ease_out(prog(t, tc + 1.0, 0.9))) + 0.1 * np.sin(2 * np.pi * t / 2.4)}))
        by = gy0 + 5 * rowh + 22
        it += self.divider(by, t0 + 4.4, out, f=0.9, kind="mosque")
        sat = self.caps("cal_sat", "SABTU", by + 128, size=32, colour=GOLD, tracking=0.4)
        dt = self.serif("cal_date", "6 Februari 2027", sat.y + sat.h + 12, size=62)
        tm = self.serif("cal_time", RL.TIME, dt.y + dt.h + 10, size=46, italic=True, wght=520)
        it.append(Item(sat, t0 + 4.9, 1.1, t_out=out))
        it.append(Item(dt, t0 + 5.2, 1.2, t_out=out))
        it.append(Item(tm, t0 + 5.6, 1.2, t_out=out))
        # two lanterns, one either side, lowered in and glowing
        ln = feathered(sp["lantern"], bottom=70, left=20)
        f = 0.78
        for side in (-1, 1):
            img = ln.img if side < 0 else ln.img[:, ::-1].copy()
            x = 74 if side < 0 else W - 74 - ln.w * f
            s = scaled(Sprite("cal_lantern", img, 0, 0, "content"), f, x, by + 200, name=f"cal_lantern{side}")
            ts = t0 + 3.2 + (0.3 if side > 0 else 0)

            def amb(t, ts=ts, side=side):
                k = prog(t, ts, 1.6)
                return {"dy": -90 * (1 - ease_out(k)), "rot": side * 0.03 * np.sin(2 * np.pi * t / 4.2 + side) * smooth(prog(t, ts + 1.0, 1.0))}
            it.append(Item(s, ts, 1.2, rise=0, blur=2, t_out=out, amb=amb, anchor=(s.w * 0.5, 0),
                           extra=self.lantern_extra(s, ts + 1.2)))

    # -- scene 3: Lokasi -----------------------------------------------------
    def _lokasi(self):
        sp, t0, out, it = self.sp, T_LOK_IN, T_LOK_OUT, self.items
        title = self.heading("lk_title", "Lokasi", 412, size=120)
        it.append(Item(title, t0, 1.4, style="lr", feather=80, t_out=out, extra=self.glint(title, t0, 1.4)))
        it += self.divider(title.y + title.h + 2, t0 + 0.7, out, f=0.85)
        pin = R.Scene._pin(colour=OLIVE_HI)
        ps = Sprite("pin", pin, CX - pin.shape[1] / 2, title.y + title.h + 120, "content")

        def pin_amb(t):
            k = prog(t, t0 + 1.2, 0.9)
            return {"dy": -60 * (1 - ease_out(k)) + 3.5 * np.sin(2 * np.pi * t / 2.6) * smooth(prog(t, t0 + 2.1, 1.0))}

        def pin_ring(dst, t, k, op):
            for j in range(2):
                kr = ((t - t0 - 2.1) / 2.2 + j * 0.5) % 1.0
                if t < t0 + 2.1:
                    return
                r = 12 + 46 * kr
                ring = self._ring(r)
                put_at(dst, t, ring, CX, ps.y + ps.h - 2, opacity=op * (1 - kr) * 0.7)
        it.append(Item(ps, t0 + 1.2, 0.5, rise=0, blur=0, t_out=out, amb=pin_amb, extra=pin_ring))
        venue = self.serif("lk_name", RL.VENUE, ps.y + ps.h + 30, size=78, italic=True, wght=580)
        it.append(Item(venue, t0 + 1.6, 1.6, style="lr", feather=90, t_out=out, extra=self.glint(venue, t0 + 1.6, 1.6)))
        when = self.caps("lk_when", "SABTU  ·  6 FEBRUARI 2027", venue.y + venue.h + 36, size=31, colour=GOLD, tracking=0.16)
        tm = self.serif("lk_time", RL.TIME, when.y + when.h + 16, size=48, italic=True, wght=520)
        it.append(Item(when, t0 + 2.3, 1.1, t_out=out))
        it.append(Item(tm, t0 + 2.6, 1.1, t_out=out))
        sm = sp["semoga"]
        sm2 = scaled(sm, 1.15, CX - sm.w * 1.15 / 2, tm.y + tm.h + 56, name="lk_semoga")
        it.append(Item(sm2, t0 + 3.0, 1.6, style="lr", feather=80, t_out=out))
        # the mosque rises in large, leaves sway either side
        mq = feathered(sp["mosque"], left=40, right=30, bottom=60)
        f = 1.4
        m2 = scaled(mq, f, CX - mq.w * f / 2, 1650 - mq.h * f, name="lk_mosque")

        def mq_amb(t):
            return {"dy": 1.8 * np.sin(2 * np.pi * t / 6.0) * smooth(prog(t, t0 + 4.0, 1.0))}

        def mq_glow(dst, t, k, op):
            w = smooth(prog(t, t0 + 3.0, 1.6)) * op
            put_at(dst, t, self.sageglow[30], m2.x + m2.w * 0.46, m2.y + m2.h * 0.42, opacity=w * (0.55 + 0.15 * np.sin(t * 1.7)), p=0.98, scale=3.0)
        it.append(Item(m2, t0 + 2.6, 2.0, rise=90, blur=6, p=0.985, t_out=out, amb=mq_amb, extra=mq_glow))
        for nm, rot0, dl in (("leaves_l", 0.022, 3.2), ("leaves_r", 0.03, 3.4)):
            lv = sp[nm]
            l2 = Sprite("lk_" + nm, lv.img, lv.x, lv.y + 40, "content")
            it.append(Item(l2, t0 + dl, 1.4, rise=24, blur=3, p=1.05, t_out=out,
                           amb=sway(4.4, rot0, phase=dl, start=t0 + dl + 1.0), anchor=(l2.w * 0.5, l2.h)))

    @staticmethod
    def _ring(r, ss=3):
        n = int(r * 2 + 12)
        yy, xx = (np.mgrid[0:n * ss, 0:n * ss].astype(np.float32) + 0.5) / ss - n / 2
        d = np.hypot(xx, yy * 2.6)
        a = np.clip(1.6 - np.abs(d - r), 0, 1)
        a = cv2.resize(a, (n, n), interpolation=cv2.INTER_AREA)
        return np.dstack([a[..., None] * np.array(OLIVE_HI, np.float32), a * 255]).astype(np.float32)

    # -- scene 4: Penutup ----------------------------------------------------
    def _closing(self):
        sp, t0, it = self.sp, T_END_IN, self.items
        hd = self.heading("end_title", "Terima Kasih", 420, size=124)
        it.append(Item(hd, t0 + 0.2, 1.8, style="lr", feather=90, extra=self.glint(hd, t0 + 0.2, 1.8)))
        it += self.divider(hd.y + hd.h + 4, t0 + 1.1, None, f=0.85)
        sub = self.caps("end_sub", "MAJLIS AQIQAH & CUKUR JAMBUL", hd.y + hd.h + 78, size=27, colour=OLIVE, tracking=0.2)
        it.append(Item(sub, t0 + 1.5, 1.1))
        nm = sp["name"]
        f = 0.82
        n2 = scaled(nm, f, CX - nm.w * f / 2, sub.y + sub.h + 18, name="end_name")

        def n_amb(t):
            return {"img_fn": lambda im: R.shimmer(im, prog(t, t0 + 4.4, 1.6)) if t > t0 + 4.2 else im}
        it.append(Item(n2, t0 + 1.8, 2.0, style="lr", feather=90, amb=n_amb, extra=self.glint(n2, t0 + 1.8, 2.0)))
        dt = self.caps("end_date", "06 . 02 . 2027", n2.y + n2.h + 10, size=32, colour=GOLD, tracking=0.22)
        it.append(Item(dt, t0 + 2.6, 1.1))
        it += self.illustration(t0 + 2.4, None, order=(0.0, 0.35, 0.2, 0.55, 0.7, 0.8))
        it.append(Item(sp["semoga"], t0 + 3.4, 1.6, style="lr", feather=80))
        it.append(Item(sp["end_star"], t0 + 3.8, 1.0, rise=0, scale_from=0.2, blur=0,
                       amb=lambda t: {"rot": -2.4 * (1 - ease_out(prog(t, t0 + 3.8, 1.1)))}))
        it.append(Item(sp["end_l"], t0 + 4.0, 1.1, style="rl", feather=50))
        it.append(Item(sp["end_r"], t0 + 4.0, 1.1, style="lr", feather=50))

    # -- ambience ----------------------------------------------------------
    def _particles(self):
        rng = np.random.default_rng(11)
        n = 36
        self.motes = dict(x=rng.uniform(60, W - 60, n), y=rng.uniform(0, H, n), vy=rng.uniform(9, 20, n),
                          amp=rng.uniform(8, 24, n), per=rng.uniform(4, 9, n), ph=rng.uniform(0, 2 * np.pi, n),
                          r=rng.choice([10, 10, 10, 18], n), tw=rng.uniform(2.0, 4.5, n), start=rng.uniform(0.6, 3.4, n))
        busy = np.zeros((H, W), np.uint8)
        for k, s in self.sp.items():
            if k in RL.ILLUSTRATION or k in ("name", "cukur", "aqiqah", "dengan2", "putera", "bismillah") or s.kind == "sparkle":
                x0, y0 = int(s.x), int(s.y)
                busy[max(y0, 0):y0 + s.h, max(x0, 0):x0 + s.w] = 1
        busy = cv2.dilate(busy, np.ones((31, 31), np.uint8))
        inner = cv2.distanceTransform(self.arch, cv2.DIST_L2, 5) > 55
        cands = []
        while len(cands) < 36:
            x = rng.choice([rng.uniform(80, 220), rng.uniform(860, 1000)])
            y = rng.uniform(330, 1250)
            if not busy[int(y), int(x)] and inner[int(y), int(x)]:
                cands.append((x, y))
        times = np.arange(3.0, T_GATHER + 1.0, 0.6)
        times = times + rng.uniform(-0.2, 0.2, len(times))
        self.pops = [(tt, cands[i % len(cands)], rng.uniform(0.6, 1.0), rng.uniform(-0.4, 0.4), i % 3 == 0) for i, tt in enumerate(times)]
        # star dust falling from the moon now and then
        self.dust = []
        mx, my = self.sp["moon"].center
        for tt in np.arange(4.2, DURATION - 3.0, 2.6):
            for j in range(4):
                self.dust.append((tt + j * 0.22 + rng.uniform(0, 0.15), mx + rng.normal(0, 40), my + 50 + rng.normal(0, 14),
                                  rng.normal(0, 18), rng.uniform(0.5, 0.9)))
        self.sweeps = []
        for ts in (T_MAIN_OUT + 0.2, T_CAL_OUT + 0.2, T_LOK_OUT + 0.2):
            for j in range(16):
                self.sweeps.append((ts + j * 0.07 + rng.uniform(0, 0.1), rng.uniform(180, 900), rng.uniform(420, 1600),
                                    rng.uniform(0.5, 1.0), j % 2 == 0))
        m = 64
        tgt, src = [], []
        for i in range(m):
            if i < 46:
                x, y = self.line_point(rng.uniform(0.0, 1.0), 1 if i % 2 else -1)
                x += rng.normal(0, 8)
                y += rng.normal(0, 14)
            else:
                ang = rng.uniform(0, 2 * np.pi)
                x, y = CX + np.cos(ang) * rng.uniform(330, 420), 490 + np.sin(ang) * rng.uniform(100, 150)
            tgt.append((x, y))
            ang = rng.uniform(0, 2 * np.pi)
            src.append((CX + np.cos(ang) * rng.uniform(250, 900), CY + np.sin(ang) * rng.uniform(400, 1300)))
        self.gather = dict(src=np.array(src), tgt=np.array(tgt), t0=rng.uniform(T_GATHER, T_GATHER + 1.8, m),
                           bend=rng.normal(0, 160, (m, 2)), size=rng.choice([0, 1, 1, 2], m),
                           ph=rng.uniform(0, 2 * np.pi, m), sage=rng.random(m) < 0.35)

    def _vignette(self):
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - CX) / CX) ** 2 * 0.9 + ((yy - CY) / CY) ** 2)
        self.vig = (1.0 - 0.06 * np.clip(r - 0.55, 0, None) ** 1.6).astype(np.float32)[..., None]
        self.light = np.exp(-(((xx - CX) / 520) ** 2 + ((yy - 300) / 700) ** 2)).astype(np.float32)[..., None]


SC = None


def back_matrix(t):
    """The green backdrop moves at half the camera's zoom and never shrinks below the frame."""
    z, fx, fy = R.camera(t)
    zb = max(1.0, 1.0 + (z - 1.0) * 0.5)
    w = min(1.0, max(0.0, (z - 1.0) / 0.02))
    fx = CX + (fx - CX) * 0.5 * w
    fy = CY + (fy - CY) * 0.5 * w
    return np.array([[zb, 0, CX - zb * fx], [0, zb, CY - zb * fy], [0, 0, 1]], np.float64)


def frame(t):
    S = SC
    sp = S.sp
    dst = S.back.copy()
    Mb = back_matrix(t)
    if abs(Mb[0, 0] - 1) > 1e-4 or abs(Mb[0, 2]) > 0.01 or abs(Mb[1, 2]) > 0.01:
        dst[...] = 0
        draw(dst, S.back, Mb)

    # the arch card rises in, then the camera carries it
    k = prog(t, 0.3, 2.2)
    if k > 0:
        e = ease_out(k)
        z, _, _ = R.camera(t)
        if z < 0.999:
            put_at(dst, t, S.shadow, CX, CY + 22, opacity=smooth((1 - z) / 0.1))
        sc = 0.94 + 0.06 * e
        Mc = cam_matrix(t, 1.0) @ affine(sc, sc, 0, 0, 70 * (1 - e), CX, CY)
        draw(dst, S.card, Mc, smooth(k * 1.3))

    # a glint runs down the gold line from the top of the arch
    dk = ease_io(prog(t, 1.4, 2.8))
    if 0 < dk < 1:
        fade = smooth(prog(t, 1.4, 0.4)) * (1 - smooth(prog(t, 3.8, 0.4)))
        for side in (-1, 1):
            for lag, sc_ in ((0.0, 1.0), (0.035, 0.7), (0.07, 0.45)):
                x, y = S.line_point(max(dk - lag, 0.0), side)
                put_at(dst, t, S.glow[30], x, y, opacity=0.8 * fade * sc_)
                put_at(dst, t, S.star_mid, x, y, opacity=fade * sc_, scale=sc_, rot=t * 2.0)

    # drawn sparkles: twinkle in, then keep twinkling
    stars = [k_ for k_ in sp if sp[k_].kind == "sparkle"]
    for i, nm in enumerate(stars):
        s = sp[nm]
        a = ease_out(prog(t, 0.9 + (i * 0.37) % 2.6, 0.9))
        if a <= 0:
            continue
        vis = 1.0
        if i in MAIN_ONLY_SPARKS:  # these sit among the illustration / page text
            vis = (1 - ease_io(prog(t, T_MAIN_OUT + 0.4, 0.8))) + ease_io(prog(t, T_END_IN + 2.4, 1.0))
            if vis <= 0.001:
                continue
        ph = i * 1.91
        tw = 0.5 + 0.5 * np.sin(2 * np.pi * t / (2.4 + (i % 5) * 0.35) + ph)
        cx, cy = s.center
        put_at(dst, t, S.glow[18], cx, cy, p=0.97, opacity=vis * ((0.2 + 0.4 * tw) * a + 0.6 * (1 - a)))
        put(dst, t, s, p=0.97, opacity=vis * smooth(a * 1.4), sx=(0.4 + 0.6 * a) * (0.88 + 0.18 * tw),
            rot=0.12 * np.sin(2 * np.pi * t / 4.0 + ph) + 1.2 * (1 - a))

    for it in S.items:
        it.render(dst, t)

    fade_all = 1.0 - smooth(prog(t, DURATION - 2.0, 1.2))
    for (ts, x, y, vx, sc) in S.dust:
        k = prog(t, ts, 2.4)
        if 0 < k < 1:
            e = np.sin(np.pi * k)
            px, py = x + vx * k, y + 120 * k
            put_at(dst, t, S.glow[10], px, py, opacity=0.6 * e * fade_all)
            put_at(dst, t, S.star_small, px, py, opacity=e * fade_all, scale=sc * (0.5 + 0.5 * e), rot=k * 2)

    for (ts, x, y, sc, sage) in S.sweeps:
        k = prog(t, ts, 1.3)
        if 0 < k < 1:
            e = np.sin(np.pi * k)
            put_at(dst, t, (S.sageglow if sage else S.glow)[18], x, y - 60 * k, p=1.1, opacity=0.5 * e)
            put_at(dst, t, S.star_sage if sage else S.star_mid, x, y - 60 * k, p=1.1, opacity=e, scale=sc * (0.3 + 0.7 * e), rot=k)

    m = S.motes
    for i in range(len(m["x"])):
        a = smooth(prog(t, m["start"][i], 1.5)) * fade_all
        if a <= 0:
            continue
        y = (m["y"][i] - m["vy"][i] * t) % (H + 80) - 40
        x = m["x"][i] + m["amp"][i] * np.sin(2 * np.pi * t / m["per"][i] + m["ph"][i])
        tw = 0.5 + 0.5 * np.sin(2 * np.pi * t / m["tw"][i] + m["ph"][i] * 2)
        put_at(dst, t, S.mote[int(m["r"][i])], x, y, p=1.2, opacity=a * (0.25 + 0.55 * tw))
        if m["r"][i] > 10:
            put_at(dst, t, S.star_small, x, y, p=1.2, opacity=a * tw * 0.9, scale=0.5 + 0.4 * tw)

    for (tt, (x, y), sc, rot, sage) in S.pops:
        k = prog(t, tt, 1.5)
        if 0 < k < 1:
            e = np.sin(np.pi * k)
            put_at(dst, t, (S.sageglow if sage else S.glow)[18], x, y, p=1.1, opacity=0.6 * e)
            put_at(dst, t, S.star_sage if sage else S.star_mid, x, y, p=1.1, opacity=e, scale=sc * (0.3 + 0.7 * e), rot=rot + k * 0.8)

    G = S.gather
    for i in range(len(G["t0"])):
        k = prog(t, G["t0"][i], 2.4)
        if k <= 0:
            continue
        e = ease_io(k)
        p0, p2 = G["src"][i], G["tgt"][i]
        pos = (1 - e) ** 2 * p0 + 2 * (1 - e) * e * ((p0 + p2) / 2 + G["bend"][i]) + e ** 2 * p2
        tw = 0.5 + 0.5 * np.sin(t * 5.0 + G["ph"][i])
        op = smooth(k * 3) * fade_all
        arrive = smooth(prog(t, G["t0"][i] + 2.0, 0.6))
        gl = S.sageglow if G["sage"][i] else S.glow
        put_at(dst, t, gl[18 if G["size"][i] < 2 else 30], *pos, opacity=op * (0.45 + 0.35 * arrive * tw))
        star = S.star_sage if G["sage"][i] else [S.star_small, S.star_small, S.star_mid][G["size"][i]]
        put_at(dst, t, star, *pos, opacity=op * (0.7 + 0.3 * tw), scale=0.7 + 0.35 * arrive * tw, rot=t * 0.8 + G["ph"][i])

    out = dst[..., :3]
    out *= S.vig
    warm = 0.5 + 0.5 * np.sin(2 * np.pi * t / 12.0)
    out += S.light * np.array([1.6, 1.4, 0.8], np.float32) * (0.6 + 0.4 * warm)
    bloom = smooth(prog(t, DURATION - 3.1, 1.6))
    if bloom > 0:
        out += S.light * np.array([12.0, 12.0, 12.0], np.float32) * bloom
        out[...] = out * (1 - 0.35 * bloom) + np.array([250, 250, 240], np.float32) * 0.35 * bloom
    fo = smooth(prog(t, DURATION - 1.8, 1.5))
    if fo > 0:
        out[...] = out * (1 - fo) + CREAM * fo
    intro = smooth(prog(t, 0.0, 1.2))
    if intro < 1:
        out[...] = out * intro + np.array([236, 238, 224], np.float32) * (1 - intro)
    return to_uint8(dst)


def _work(i_fps):
    i, fps = i_fps
    return frame(i / fps).tobytes()


def main():
    global SC
    ap = argparse.ArgumentParser()
    ap.add_argument("--fps", type=int, default=60)
    ap.add_argument("--still", type=str, default=None)
    ap.add_argument("--pages", action="store_true", help="save the calendar and location pages as PNGs")
    ap.add_argument("--out", type=str, default=os.path.join(L.ROOT, "output", "rayyan", "invitation_video.mp4"))
    ap.add_argument("--music", type=str, default=os.path.join(RL.ASSETS, "music.m4a"))
    ap.add_argument("--procs", type=int, default=os.cpu_count())
    args = ap.parse_args()
    SC = Scene()
    od = os.path.dirname(args.out)
    os.makedirs(od, exist_ok=True)
    if args.still or args.pages:
        if args.still:
            d = os.path.join(od, "stills")
            os.makedirs(d, exist_ok=True)
            for ts in args.still.split(","):
                Image.fromarray(frame(float(ts))).save(os.path.join(d, f"t{float(ts):05.2f}.png"))
        if args.pages:
            for nm, ts in (("page_simpan_tarikh.png", T_CAL_OUT - 0.3), ("page_lokasi.png", T_LOK_OUT - 0.3)):
                Image.fromarray(frame(ts)).save(os.path.join(od, nm), optimize=True)
        return
    n = int(round(DURATION * args.fps))
    silent = args.out.replace(".mp4", "_silent.mp4")
    enc = subprocess.Popen([
        "ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(args.fps), "-i", "-",
        "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
        "-profile:v", "high", "-tune", "animation", "-movflags", "+faststart", silent,
    ], stdin=subprocess.PIPE)
    with mp.get_context("fork").Pool(args.procs) as pool:
        for j, buf in enumerate(pool.imap(_work, [(i, args.fps) for i in range(n)], chunksize=4)):
            enc.stdin.write(buf)
            if j % 120 == 0:
                print(f"frame {j}/{n}", flush=True)
    enc.stdin.close()
    enc.wait()
    if os.path.exists(args.music):
        fade_st = DURATION - 2.5
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", args.music,
            "-filter_complex", f"[1:a]atrim=0:{DURATION},afade=t=in:d=0.6,afade=t=out:st={fade_st}:d=2.5,asetpts=N/SR/TB[a]",
            "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
            "-shortest", "-dn", "-map_chapters", "-1", "-map_metadata", "-1", "-movflags", "+faststart", args.out,
        ], check=True)
        os.remove(silent)
    else:
        os.replace(silent, args.out)
        print("music not found; wrote silent video")
    print("done", args.out)


if __name__ == "__main__":
    main()
