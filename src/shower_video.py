"""Animated 9:16 "oh baby" Baby Shower invitation (Hannah).

  python3 src/shower_video.py [--fps 60] [--still t1,t2,..] [--pages]

  0.0 - 4.4   Intro         clouds drift in from the sides and rise from below, stars twinkle,
                            the sleepy moon rises from behind its cloud, its rays glint, zzz
  4.0 - 17.2  Main card     the card as designed: "oh baby" is written with a glint, the title
                            rises, "for Hannah" shimmers, the heart beats, a shower of tiny
                            hearts and stars starts falling
  18.0 - 25.2 Save the Date March 2027 calendar, the 14th circled, Sunday · 2 pm
  26.0 - 32.8 The Venue     pin drops, The Nest Café, Subang, date line, the invitation words
  33.6 - 44.0 Closing       "See you there!", a heart shower, sparkles gather, zoom out, fade
Throughout: clouds float, the moon rocks and sleeps, shooting stars cross the sky.
The song (26 s) is looped once with a crossfade to cover the 44 s.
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
import shower_layers as GL  # noqa: E402
import render_video as R  # noqa: E402
from layers import Sprite, make_font, scaled, text_sprite  # noqa: E402
from compose import affine, translate, draw, to_uint8  # noqa: E402
from render_video import (Item, put, put_at, prog, smooth, ease_out, ease_io,  # noqa: E402
                          cam_matrix, shifted, _CircleItem)

W, H = L.W, L.H
CX, CY = W / 2.0, H / 2.0
S = GL.S
DURATION = 44.0
BACKDROP = np.array([226, 234, 244], np.float32)
CREAM = np.array([240, 246, 252], np.float32)
NAVY, NAVY_HI, GOLD = GL.NAVY, GL.NAVY_HI, GL.GOLD

T_MAIN_OUT = 17.2
T_CAL_IN, T_CAL_OUT = 18.0, 25.2
T_VEN_IN, T_VEN_OUT = 26.0, 32.8
T_END_IN = 33.6
T_BURST = 36.0
T_GATHER = 37.0
T_ZOOM = 38.6
SONG_LOOP = 24.5

R.T_ZOOM = T_ZOOM
R.CAM_KEYS = [
    (0.0, 1.07, 540, 960),
    (4.0, 1.00, 540, 960),
    (4.6, 1.00, 540, 960),
    (6.4, 1.08, 540, 600),
    (9.0, 1.07, 540, 920),
    (11.8, 1.07, 540, 1260),
    (14.6, 1.03, 540, 1000),
    (16.6, 1.00, 540, 960),
    (18.2, 1.00, 540, 960),
    (24.8, 1.04, 540, 1000),
    (26.2, 1.00, 540, 960),
    (32.4, 1.04, 540, 960),
    (33.8, 1.00, 540, 960),
    (T_ZOOM, 1.03, 540, 960),
    (T_ZOOM + 2.8, 0.86, 540, 960),
    (DURATION, 0.845, 540, 960),
]
MOON_PIVOT = (478 * S, 392 * S)
MOON_FACE = (452 * S, 330 * S)


# --------------------------------------------------------- motion helpers ---
def heartbeat(start, period=1.3, amp=0.13):
    def f(t):
        if t < start:
            return {}
        ph = ((t - start) % period) / period
        p = np.exp(-((ph - 0.08) / 0.05) ** 2) + 0.6 * np.exp(-((ph - 0.26) / 0.05) ** 2)
        return {"sx": 1 + amp * p, "sy": 1 + amp * p}
    return f


def heart_sprite(size, colour, ss=4):
    n = int(size * 1.3) + 4
    N = n * ss
    yy, xx = (np.mgrid[0:N, 0:N].astype(np.float32) + 0.5) / ss - n / 2
    x, y = xx / (size * 0.5), -(yy + size * 0.08) / (size * 0.5)
    f = (x ** 2 + y ** 2 - 1) ** 3 - x ** 2 * y ** 3
    a = (f < 0).astype(np.float32)
    a = cv2.resize(a, (n, n), interpolation=cv2.INTER_AREA)
    return np.dstack([a[..., None] * np.array(colour, np.float32), a * 255]).astype(np.float32)


class Shower:
    """Tiny hearts and stars drifting down like a soft shower."""

    def __init__(self, rng, t0, t1, rate, sprites, burst=None):
        times = np.arange(t0, t1, 1.0 / rate)
        times = times + rng.uniform(0, 1.0 / rate, len(times))
        n = len(times)
        self.t0 = times
        self.x0 = rng.uniform(60, W - 60, n)
        self.y0 = rng.uniform(-60, 120, n)
        self.vy = rng.uniform(110, 190, n)
        self.vx = rng.normal(0, 10, n)
        if burst is not None:  # a burst from a point, then the same gentle fall
            bt, (bx, by), m = burst
            self.t0 = np.concatenate([self.t0, bt + rng.uniform(0, 0.3, m)])
            self.x0 = np.concatenate([self.x0, bx + rng.normal(0, 40, m)])
            self.y0 = np.concatenate([self.y0, by + rng.normal(0, 30, m)])
            self.vy = np.concatenate([self.vy, rng.uniform(110, 190, m)])
            ang = rng.uniform(0, 2 * np.pi, m)
            sp = rng.uniform(300, 900, m)
            self.bvx = np.concatenate([np.zeros(n), np.cos(ang) * sp])
            self.bvy = np.concatenate([np.zeros(n), np.sin(ang) * sp - 300])
            self.vx = np.concatenate([self.vx, rng.normal(0, 10, m)])
            n += m
        else:
            self.bvx = np.zeros(n)
            self.bvy = np.zeros(n)
        self.n = n
        self.kind = rng.integers(0, len(sprites), n)
        self.amp = rng.uniform(14, 40, n)
        self.per = rng.uniform(2.4, 4.4, n)
        self.ph = rng.uniform(0, 2 * np.pi, n)
        self.sc = rng.uniform(0.6, 1.15, n)
        self.sprites = sprites

    def render(self, dst, t, fade=1.0):
        for i in range(self.n):
            tt = t - self.t0[i]
            if tt <= 0 or tt > 14:
                continue
            k = 1.6
            ek = 1 - np.exp(-k * tt)
            x = self.x0[i] + self.vx[i] * tt + self.bvx[i] / k * ek + self.amp[i] * np.sin(2 * np.pi * tt / self.per[i] + self.ph[i])
            y = self.y0[i] + self.vy[i] * tt + self.bvy[i] / k * ek
            if y > H + 40:
                continue
            op = smooth(tt / 0.6) * fade * (0.75 + 0.25 * np.sin(tt * 3 + self.ph[i]))
            img = self.sprites[self.kind[i]]
            rot = 0.35 * np.sin(2 * np.pi * tt / self.per[i] + self.ph[i] + 1)
            put_at(dst, t, img, x, y, p=1.1, opacity=op, scale=self.sc[i], rot=rot)


# ------------------------------------------------------------------ scene ---
class Scene:
    def __init__(self):
        self.sp, self.paper = GL.build()
        self.star_mid = L.star_sprite(11)
        self.star_small = L.star_sprite(7)
        self.star_blue = L.star_sprite(9, colour=(150, 182, 222), core=(244, 248, 255))
        self.glow = {r: R.Scene._glow(r) for r in (10, 18, 30, 46, 70)}
        self.blueglow = {r: R.Scene._glow(r, col=(206, 222, 246), strength=0.5) for r in (18, 30)}
        self.whiteglow = {r: R.Scene._glow(r, col=(255, 255, 252), strength=0.55) for r in (18, 30, 46)}
        self.mote = {r: R.Scene._glow(r * 0.8, col=(255, 250, 240), strength=0.42) for r in (10, 18)}
        self.zs = [text_sprite("z", "z", make_font("CormorantGaramond-Italic[wght].ttf", sz, 600), NAVY_HI, 0, 0)
                   for sz in (26, 34, 44)]
        self.items = []
        self.page_boxes = []
        self._main()
        self._calendar()
        self._venue()
        self._closing()
        self._particles()
        self._shadow()
        self._vignette()
        self._star_windows()

    # -- text helpers -------------------------------------------------------
    def heading(self, name, text, top, size=124):
        f = make_font("GreatVibes-Regular.ttf", size)
        return text_sprite(name, text, f, NAVY_HI, CX, top, stroke=1.1, colour2=(44, 66, 102))

    def caps(self, name, text, top, size=30, colour=NAVY, tracking=0.28):
        return text_sprite(name, text, make_font("CormorantGaramond[wght].ttf", size, 650), colour, CX, top, tracking=tracking)

    def serif(self, name, text, top, size=56, colour=NAVY, wght=600, italic=False):
        fn = "CormorantGaramond-Italic[wght].ttf" if italic else "CormorantGaramond[wght].ttf"
        return text_sprite(name, text, make_font(fn, size, wght), colour, CX, top)

    def glint(self, s, t0, dur, wave=0.15):
        def f(dst, t, k, op):
            kn = ease_io(prog(t, t0, dur))
            if 0 < kn < 1:
                x = s.x - 30 + kn * (s.w + 60)
                y = s.y + s.h * (0.5 - wave * np.sin(kn * 18))
                put_at(dst, t, self.glow[30], x, y, opacity=0.85 * np.sin(np.pi * kn) ** 0.5)
                put_at(dst, t, self.star_mid, x, y, opacity=np.sin(np.pi * kn) ** 0.5, rot=t * 2.5)
        return f

    def divider(self, y, t0, out, f=1.0):
        sp = self.sp
        hs, l, r = sp["heart"], sp["line_l"], sp["line_r"]
        h2 = scaled(hs, f, CX - hs.w * f / 2, y, name="heart_c")
        l2 = scaled(l, f, CX - (CX - l.x) * f, y + (l.y - hs.y) * f, name="line_l_c")
        r2 = scaled(r, f, CX + (r.x - CX) * f, y + (r.y - hs.y) * f, name="line_r_c")
        return [Item(h2, t0, 0.8, rise=0, scale_from=0.2, blur=0, t_out=out, amb=heartbeat(t0 + 0.9)),
                Item(l2, t0 + 0.2, 1.2, style="rl", feather=60, t_out=out),
                Item(r2, t0 + 0.2, 1.2, style="lr", feather=60, t_out=out)]

    def page(self, items, t_in, t_out):
        """Register a page's text boxes so drawn stars underneath can step aside."""
        for it in items:
            if isinstance(it, Item):
                s = it.s
                self.page_boxes.append((t_in, t_out, (s.x - 24, s.y - 24, s.x + s.w + 24, s.y + s.h + 24)))
        self.items += items

    # -- scene 1: the card --------------------------------------------------
    def _main(self):
        sp, it, out = self.sp, self.items, T_MAIN_OUT
        ob = sp["ohbaby"]
        it.append(Item(ob, 4.4, 2.6, style="lr", feather=110, t_out=out, extra=self.glint(ob, 4.4, 2.6, wave=0.22)))
        t1 = sp["title1"]
        it.append(Item(t1, 6.8, 1.4, rise=22, scale_from=0.96, blur=4, t_out=out))
        t2 = sp["title2"]

        def t2_amb(t):
            return {"img_fn": lambda im: R.shimmer(im, prog(t, 9.6, 1.6), strength=0.35) if t > 9.4 else im}
        it.append(Item(t2, 7.6, 1.9, style="lr", feather=100, t_out=out, amb=t2_amb, extra=self.glint(t2, 7.6, 1.9)))
        it += self.divider(sp["heart"].y, 9.4, out)
        it.append(Item(sp["join1"], 10.2, 1.4, style="lr", feather=120, t_out=out))
        it.append(Item(sp["join2"], 10.8, 1.4, style="lr", feather=120, t_out=out))
        it.append(Item(sp["date"], 11.8, 1.3, style="center", feather=120, t_out=out))
        it.append(Item(sp["place"], 12.4, 1.3, style="center", feather=120, t_out=out))

    # -- scene 2: Save the Date -------------------------------------------
    def _calendar(self):
        t0, out, sp = T_CAL_IN, T_CAL_OUT, self.sp
        items = []
        title = self.heading("cal_title", "Save the Date", 566)
        items.append(Item(title, t0, 1.7, style="lr", feather=80, t_out=out, extra=self.glint(title, t0, 1.7)))
        items += self.divider(title.y + title.h + 4, t0 + 0.8, out, f=0.85)
        month = self.caps("cal_month", "MARCH", title.y + title.h + 74, size=46, colour=NAVY, tracking=0.36)
        year = self.caps("cal_year", "2027", month.y + month.h + 8, size=30, colour=GOLD)
        items.append(Item(month, t0 + 1.3, 1.1, t_out=out))
        items.append(Item(year, t0 + 1.5, 1.1, t_out=out))
        colw, rowh = 96, 76
        hy = year.y + year.h + 30
        wk = make_font("CormorantGaramond[wght].ttf", 28, 700)
        for c, ch in enumerate("SMTWTFS"):
            s = text_sprite(f"wk{c}", ch, wk, GOLD if c in (0, 6) else (110, 132, 166), CX + (c - 3) * colw, hy)
            items.append(Item(s, t0 + 1.8 + c * 0.05, 0.8, rise=10, blur=2, t_out=out))
        line = np.zeros((6, 660, 4), np.float32)
        ramp = np.clip(np.minimum(np.arange(660), 659 - np.arange(660)) / 60.0, 0, 1) * 0.7
        line[2:4, :, 3] = ramp * 255
        line[2:4, :, :3] = ramp[:, None] * np.array(GOLD, np.float32)
        items.append(Item(Sprite("cal_line", line, CX - 330, hy + 42, "content"), t0 + 2.0, 1.2, style="center", feather=80, t_out=out))
        num = make_font("CormorantGaramond[wght].ttf", 44, 600)
        gy0 = hy + 60
        target = None
        for d in range(1, 32):
            idx = d  # 1 March 2027 is a Monday
            r, c = idx // 7, idx % 7
            cx, cy = CX + (c - 3) * colw, gy0 + r * rowh + rowh / 2
            s = text_sprite(f"d{d}", str(d), num, NAVY, cx, 0)
            s.y = cy - s.h / 2
            items.append(Item(s, t0 + 2.2 + r * 0.16 + c * 0.05, 0.8, rise=12, blur=2, t_out=out))
            if d == 14:
                target = (cx, cy)
        tc = t0 + 4.0
        items.append(_CircleItem(self, target, tc, out, colour=(196, 150, 84), blush=(236, 242, 252)))
        hs = sp["heart"]
        gh = Sprite("cal_heart", hs.img, target[0] - 34 - hs.w, target[1] - 58, "content")
        items.append(Item(gh, tc + 1.0, 0.8, rise=10, scale_from=0.3, blur=0, t_out=out, amb=heartbeat(tc + 1.8)))
        by = gy0 + 5 * rowh + 22
        items += self.divider(by, t0 + 4.4, out, f=0.8)
        when = self.caps("cal_when", "SUNDAY  ·  14 MARCH 2027", by + 78, size=36, colour=NAVY, tracking=0.2)
        tm = self.serif("cal_time", "2 pm", when.y + when.h + 14, size=58, italic=True, wght=560)
        items.append(Item(when, t0 + 4.8, 1.2, style="center", feather=100, t_out=out))
        items.append(Item(tm, t0 + 5.3, 1.1, t_out=out))
        self.page(items, t0, out)

    # -- scene 3: The Venue ---------------------------------------------------
    def _venue(self):
        sp, t0, out = self.sp, T_VEN_IN, T_VEN_OUT
        items = []
        title = self.heading("ven_title", "The Venue", 566)
        items.append(Item(title, t0, 1.5, style="lr", feather=80, t_out=out, extra=self.glint(title, t0, 1.5)))
        items += self.divider(title.y + title.h + 4, t0 + 0.7, out, f=0.85)
        pin = R.Scene._pin(colour=NAVY_HI)
        pin = cv2.resize(pin, (pin.shape[1] * 3 // 2, pin.shape[0] * 3 // 2), interpolation=cv2.INTER_CUBIC)
        ps = Sprite("ven_pin", pin, CX - pin.shape[1] / 2, title.y + title.h + 104, "content")

        def pin_amb(t):
            k = prog(t, t0 + 1.2, 0.9)
            return {"dy": -80 * (1 - ease_out(k)) * abs(np.cos(k * 6)) + 3.5 * np.sin(2 * np.pi * t / 2.6) * smooth(prog(t, t0 + 2.1, 1.0))}

        def pin_ring(dst, t, k, op):
            if t < t0 + 2.0:
                return
            for j in range(2):
                kr = ((t - t0 - 2.0) / 2.2 + j * 0.5) % 1.0
                put_at(dst, t, self._ring(14 + 52 * kr), CX, ps.y + ps.h - 2, opacity=op * (1 - kr) * 0.7)
        items.append(Item(ps, t0 + 1.2, 0.5, rise=0, blur=0, t_out=out, amb=pin_amb, extra=pin_ring))
        venue = self.serif("ven_name", GL.VENUE, ps.y + ps.h + 26, size=86, italic=True, wght=600)
        items.append(Item(venue, t0 + 1.6, 1.6, style="lr", feather=90, t_out=out, extra=self.glint(venue, t0 + 1.6, 1.6)))
        city = self.caps("ven_city", GL.CITY.upper(), venue.y + venue.h + 20, size=38, colour=NAVY, tracking=0.4)
        items.append(Item(city, t0 + 2.2, 1.1, t_out=out))
        when = self.caps("ven_when", "SUNDAY  ·  14 MARCH 2027  ·  2 PM", city.y + city.h + 34, size=28, colour=GOLD, tracking=0.16)
        items.append(Item(when, t0 + 2.5, 1.1, t_out=out))
        j1, j2 = sp["join1"], sp["join2"]
        y1 = when.y + when.h + 56
        items.append(Item(Sprite("ven_j1", j1.img, j1.x, y1, "content"), t0 + 2.9, 1.4, style="lr", feather=120, t_out=out))
        items.append(Item(Sprite("ven_j2", j2.img, j2.x, y1 + (j2.y - j1.y), "content"), t0 + 3.3, 1.4, style="lr", feather=120, t_out=out))
        self.page(items, t0, out)

    @staticmethod
    def _ring(r, ss=3):
        n = int(r * 2 + 12)
        yy, xx = (np.mgrid[0:n * ss, 0:n * ss].astype(np.float32) + 0.5) / ss - n / 2
        d = np.hypot(xx, yy * 2.6)
        a = np.clip(1.6 - np.abs(d - r), 0, 1)
        a = cv2.resize(a, (n, n), interpolation=cv2.INTER_AREA)
        return np.dstack([a[..., None] * np.array(NAVY_HI, np.float32), a * 255]).astype(np.float32)

    # -- scene 4: closing ---------------------------------------------------
    def _closing(self):
        sp, t0 = self.sp, T_END_IN
        items = []
        ob = sp["ohbaby"]
        items.append(Item(ob, t0 + 0.2, 2.2, style="lr", feather=110, extra=self.glint(ob, t0 + 0.2, 2.2, wave=0.22)))
        t1, t2 = sp["title1"], sp["title2"]
        hd = self.heading("end_title", "See you there!", 0, size=150)
        hd.y = (t1.y + t2.y + t2.h) / 2 - hd.h / 2 - 10
        items.append(Item(hd, t0 + 1.6, 2.0, style="lr", feather=100, extra=self.glint(hd, t0 + 1.6, 2.0)))
        items += self.divider(sp["heart"].y, t0 + 2.6, None)
        sub = self.caps("end_sub", "HANNAH'S BABY SHOWER", sp["join1"].y + 4, size=32, colour=NAVY, tracking=0.26)
        dt = self.caps("end_date", "14 . 03 . 2027", sub.y + sub.h + 22, size=32, colour=GOLD, tracking=0.24)
        items.append(Item(sub, t0 + 3.0, 1.2, style="center", feather=100))
        items.append(Item(dt, t0 + 3.4, 1.1))
        self.page(items, t0, DURATION + 1)

    # -- ambience ----------------------------------------------------------
    def _particles(self):
        rng = np.random.default_rng(14)
        n = 34
        self.motes = dict(x=rng.uniform(60, W - 60, n), y=rng.uniform(0, H, n), vy=rng.uniform(9, 20, n),
                          amp=rng.uniform(8, 24, n), per=rng.uniform(4, 9, n), ph=rng.uniform(0, 2 * np.pi, n),
                          r=rng.choice([10, 10, 10, 18], n), tw=rng.uniform(2.0, 4.5, n), start=rng.uniform(0.6, 3.4, n))
        hearts = [heart_sprite(18, (214, 172, 108)), heart_sprite(14, (252, 250, 246)), heart_sprite(16, (170, 200, 236)),
                  heart_sprite(12, (214, 172, 108)), L.star_sprite(7), self.star_blue]
        self.shower = Shower(rng, 5.0, DURATION - 2.5, 1.3, hearts)
        self.burst = Shower(rng, T_BURST, T_BURST + 3.0, 7.0, hearts, burst=(T_BURST, (CX, 780), 70))
        cands = []
        while len(cands) < 30:
            x = rng.choice([rng.uniform(60, 170), rng.uniform(910, 1020)])
            y = rng.uniform(560, 1500)
            if all(abs(x - (s.x + s.w / 2)) > 50 or abs(y - (s.y + s.h / 2)) > 50 for s in self.sp.values() if s.kind == "sparkle"):
                cands.append((x, y))
        times = np.arange(3.0, T_GATHER + 1.0, 0.7)
        times = times + rng.uniform(-0.2, 0.2, len(times))
        self.pops = [(tt, cands[i % len(cands)], rng.uniform(0.6, 1.0), rng.uniform(-0.4, 0.4), i % 3 == 0) for i, tt in enumerate(times)]
        self.sweeps = []
        for ts in (T_MAIN_OUT + 0.2, T_CAL_OUT + 0.2, T_VEN_OUT + 0.2):
            for j in range(16):
                self.sweeps.append((ts + j * 0.07 + rng.uniform(0, 0.1), rng.uniform(180, 900), rng.uniform(620, 1500),
                                    rng.uniform(0.5, 1.0), j % 2 == 0))
        self.shooters = [(6.0, 120, 120, 1), (13.4, 980, 200, -1), (21.0, 100, 90, 1), (29.6, 980, 140, -1), (35.2, 120, 110, 1)]
        streak = np.zeros((14, 220, 4), np.float32)
        xs = np.linspace(0, 1, 220, dtype=np.float32)
        prof = np.exp(-((np.arange(14) - 6.5) / 2.2) ** 2)[:, None] * (xs ** 2.2)[None, :]
        streak[..., :3] = prof[..., None] * np.array([250, 240, 214], np.float32)
        streak[..., 3] = prof * 255
        self.streak = streak
        self.zzz = [(tt + j * 0.55, j) for tt in np.arange(4.2, DURATION - 3.0, 3.2) for j in range(3)]
        m = 60
        tgt, src = [], []
        stars = [s for s in self.sp.values() if s.kind == "sparkle"]
        for i in range(m):
            if i < 24:
                s = stars[i % len(stars)]
                x, y = s.center
                ang = rng.uniform(0, 2 * np.pi)
                x += np.cos(ang) * rng.uniform(18, 40)
                y += np.sin(ang) * rng.uniform(18, 40)
            else:
                ang = rng.uniform(0, 2 * np.pi)
                cy = 880
                x, y = CX + np.cos(ang) * rng.uniform(420, 470), cy + np.sin(ang) * rng.uniform(170, 210)
            tgt.append((x, y))
            ang = rng.uniform(0, 2 * np.pi)
            src.append((CX + np.cos(ang) * rng.uniform(250, 900), CY + np.sin(ang) * rng.uniform(400, 1300)))
        self.gather = dict(src=np.array(src), tgt=np.array(tgt), t0=rng.uniform(T_GATHER, T_GATHER + 1.8, m),
                           bend=rng.normal(0, 160, (m, 2)), size=rng.choice([0, 1, 1, 2], m),
                           ph=rng.uniform(0, 2 * np.pi, m), blue=rng.random(m) < 0.4)

    def _star_windows(self):
        """For each drawn star: the page windows during which it sits under page text."""
        self.star_hide = {}
        for nm, s in self.sp.items():
            if s.kind != "sparkle":
                continue
            x0, y0, x1, y1 = s.x, s.y, s.x + s.w, s.y + s.h
            wins = set()
            for (ti, to, (bx0, by0, bx1, by1)) in self.page_boxes:
                if x0 < bx1 and x1 > bx0 and y0 < by1 and y1 > by0:
                    wins.add((ti, to))
            self.star_hide[nm] = sorted(wins)

    def _shadow(self):
        pad = 120
        a = np.zeros((H + 2 * pad, W + 2 * pad), np.float32)
        a[pad:pad + H, pad:pad + W] = 1.0
        a = cv2.GaussianBlur(a, (0, 0), 34) * 0.3
        self.shadow = (np.dstack([a[..., None] * np.array([96, 116, 150], np.float32), a * 255.0]).astype(np.float32), -pad, -pad + 22)

    def _vignette(self):
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - CX) / CX) ** 2 * 0.9 + ((yy - CY) / CY) ** 2)
        self.vig = (1.0 - 0.05 * np.clip(r - 0.55, 0, None) ** 1.6).astype(np.float32)[..., None]
        self.light = np.exp(-(((xx - CX) / 520) ** 2 + ((yy - 380) / 700) ** 2)).astype(np.float32)[..., None]


SC = None


def cloud_motion(s, t, i):
    """Clouds drift in at the start and then float."""
    side = -1 if s.x + s.w / 2 < CX else 1
    k = ease_out(prog(t, 0.2 + 0.25 * i, 2.6))
    if s.name == "bank":
        dx, dy = 0.0, 340 * (1 - k)
    elif s.name == "cloud_m":
        dx, dy = 0.0, 90 * (1 - k)
    else:
        dx, dy = side * 300 * (1 - k), 0.0
    w = smooth(prog(t, 2.0 + 0.25 * i, 1.5))
    dx += (8 + 3 * i) * np.sin(2 * np.pi * t / (9 + 1.7 * i) + i) * w
    dy += 3.0 * np.sin(2 * np.pi * t / (6.5 + i) + i * 2) * w
    return dx, dy, smooth(prog(t, 0.1 + 0.25 * i, 1.4))


def frame(t):
    S_ = SC
    sp = S_.sp
    dst = np.empty((H, W, 4), np.float32)
    dst[...] = np.concatenate([BACKDROP, [255.0]])[None, None, :]
    z, _, _ = R.camera(t)
    if z < 0.999:
        sh, ox, oy = S_.shadow
        draw(dst, sh, cam_matrix(t, 1.0) @ translate(ox, oy), opacity=smooth((1 - z) / 0.12))
    draw(dst, S_.paper, cam_matrix(t, 1.0))

    # shooting stars, behind everything
    for (ts, x0, y0, d) in S_.shooters:
        k = prog(t, ts, 1.2)
        if 0 < k < 1:
            e = ease_io(k)
            x, y = x0 + d * 820 * e, y0 + 200 * e
            ang = np.arctan2(200, d * 820)
            op = np.sin(np.pi * k)
            st = S_.streak
            Mx = cam_matrix(t, 0.95) @ translate(x, y) @ affine(1, 1, ang, 0, 0, 0, 0) @ translate(-st.shape[1], -st.shape[0] / 2)
            draw(dst, st, Mx, op * 0.9)
            put_at(dst, t, S_.whiteglow[18], x, y, p=0.95, opacity=op * 0.8)
            put_at(dst, t, S_.star_mid, x, y, p=0.95, opacity=op, rot=t * 4)

    # drawn stars: twinkle in, keep twinkling, step aside under page text
    stars = [k_ for k_ in sp if sp[k_].kind == "sparkle"]
    for i, nm in enumerate(stars):
        s = sp[nm]
        a = ease_out(prog(t, 0.6 + (i * 0.37) % 2.6, 0.9))
        if a <= 0:
            continue
        vis = 1.0
        for (ti, to) in S_.star_hide[nm]:
            vis *= 1 - (ease_io(prog(t, ti - 0.4, 0.6)) - ease_io(prog(t, to + 0.9, 0.8)))
        if vis <= 0.001:
            continue
        ph = i * 1.91
        tw = 0.5 + 0.5 * np.sin(2 * np.pi * t / (2.4 + (i % 5) * 0.35) + ph)
        cx, cy = s.center
        put_at(dst, t, S_.glow[18], cx, cy, p=0.97, opacity=vis * ((0.2 + 0.4 * tw) * a + 0.6 * (1 - a)))
        put(dst, t, s, p=0.97, opacity=vis * smooth(a * 1.4), sx=(0.4 + 0.6 * a) * (0.88 + 0.18 * tw),
            rot=0.12 * np.sin(2 * np.pi * t / 4.0 + ph) + 1.2 * (1 - a))

    # the moon rises from behind its cloud and rocks gently, eyes closed
    moon, mcl, rays = sp["moon"], sp["cloud_m"], sp["rays"]
    dxm, dym, opm = cloud_motion(mcl, t, 1)
    k = prog(t, 1.4, 2.0)
    if k > 0:
        e = ease_out(k)
        rot = 0.045 * np.sin(2 * np.pi * t / 5.2) * smooth(prog(t, 3.0, 1.2)) + 0.15 * (1 - e)
        anchor = (MOON_PIVOT[0] - moon.x, MOON_PIVOT[1] - moon.y)
        glow_op = smooth(prog(t, 2.6, 1.5)) * (0.35 + 0.1 * np.sin(2 * np.pi * t / 3.3))
        put_at(dst, t, S_.glow[70], MOON_FACE[0] + dxm, MOON_FACE[1] + 10 + dym + 120 * (1 - e), p=1.0, opacity=glow_op)
        put(dst, t, moon, p=1.0, opacity=smooth(k * 2), dx=dxm, dy=dym + 120 * (1 - e), rot=rot, anchor=anchor)
    put(dst, t, mcl, p=1.0, opacity=opm, dx=dxm, dy=dym)
    kr = prog(t, 3.4, 0.7)
    if kr > 0:
        p = 0.5 + 0.5 * np.sin(2 * np.pi * t / 2.2)
        sc = (0.2 + 0.8 * ease_out(kr)) * (1 + 0.1 * p * smooth(prog(t, 4.1, 0.5)))
        put(dst, t, rays, p=1.0, opacity=0.7 + 0.3 * p, dx=dxm, dy=dym, sx=sc, sy=sc, anchor=(0, rays.h))

    # zzz drifting up from the sleeping moon
    for (tt, j) in S_.zzz:
        k = prog(t, tt, 2.6)
        if 0 < k < 1:
            img = S_.zs[j].img
            x = MOON_FACE[0] + 30 + 70 * k + 14 * j + 8 * np.sin(k * 6 + j) + dxm
            y = MOON_FACE[1] - 30 - 120 * k - 10 * j + dym
            put_at(dst, t, img, x, y, opacity=np.sin(np.pi * k) * 0.8, scale=0.6 + 0.6 * k, rot=-0.2 + 0.15 * np.sin(k * 5))

    for i, nm in enumerate(("cloud_tl", "cloud_tr")):
        s = sp[nm]
        dx, dy, op = cloud_motion(s, t, i + 2 * (i == 1))
        put(dst, t, s, p=1.02, opacity=op, dx=dx, dy=dy)

    for it in S_.items:
        it.render(dst, t)

    fade_all = 1.0 - smooth(prog(t, DURATION - 2.0, 1.2))
    S_.shower.render(dst, t, fade_all)
    S_.burst.render(dst, t, fade_all)

    bank = sp["bank"]
    dx, dy, op = cloud_motion(bank, t, 0)
    put(dst, t, bank, p=1.04, opacity=op, dx=dx, dy=dy)
    for j, (sx, sy) in enumerate(GL.CLOUD_STARS):
        tw = 0.5 + 0.5 * np.sin(2 * np.pi * t / (2.6 + j * 0.5) + j * 2)
        put_at(dst, t, S_.glow[18], sx * S + dx, sy * S + dy, p=1.04, opacity=op * (0.25 + 0.45 * tw) * smooth(prog(t, 2.6, 1.0)))

    for (ts, x, y, sc, blue) in S_.sweeps:
        k = prog(t, ts, 1.3)
        if 0 < k < 1:
            e = np.sin(np.pi * k)
            put_at(dst, t, (S_.blueglow if blue else S_.glow)[18], x, y - 60 * k, p=1.1, opacity=0.5 * e)
            put_at(dst, t, S_.star_blue if blue else S_.star_mid, x, y - 60 * k, p=1.1, opacity=e, scale=sc * (0.3 + 0.7 * e), rot=k)

    m = S_.motes
    for i in range(len(m["x"])):
        a = smooth(prog(t, m["start"][i], 1.5)) * fade_all
        if a <= 0:
            continue
        y = (m["y"][i] - m["vy"][i] * t) % (H + 80) - 40
        x = m["x"][i] + m["amp"][i] * np.sin(2 * np.pi * t / m["per"][i] + m["ph"][i])
        tw = 0.5 + 0.5 * np.sin(2 * np.pi * t / m["tw"][i] + m["ph"][i] * 2)
        put_at(dst, t, S_.mote[int(m["r"][i])], x, y, p=1.2, opacity=a * (0.25 + 0.55 * tw))
        if m["r"][i] > 10:
            put_at(dst, t, S_.star_small, x, y, p=1.2, opacity=a * tw * 0.9, scale=0.5 + 0.4 * tw)

    for (tt, (x, y), sc, rot, blue) in S_.pops:
        k = prog(t, tt, 1.5)
        if 0 < k < 1:
            e = np.sin(np.pi * k)
            put_at(dst, t, (S_.blueglow if blue else S_.glow)[18], x, y, p=1.1, opacity=0.6 * e)
            put_at(dst, t, S_.star_blue if blue else S_.star_mid, x, y, p=1.1, opacity=e, scale=sc * (0.3 + 0.7 * e), rot=rot + k * 0.8)

    G = S_.gather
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
        gl = S_.blueglow if G["blue"][i] else S_.glow
        put_at(dst, t, gl[18 if G["size"][i] < 2 else 30], *pos, opacity=op * (0.45 + 0.35 * arrive * tw))
        star = S_.star_blue if G["blue"][i] else [S_.star_small, S_.star_small, S_.star_mid][G["size"][i]]
        put_at(dst, t, star, *pos, opacity=op * (0.7 + 0.3 * tw), scale=0.7 + 0.35 * arrive * tw, rot=t * 0.8 + G["ph"][i])

    out = dst[..., :3]
    out *= S_.vig
    warm = 0.5 + 0.5 * np.sin(2 * np.pi * t / 12.0)
    out += S_.light * np.array([1.6, 1.5, 1.2], np.float32) * (0.6 + 0.4 * warm)
    bloom = smooth(prog(t, DURATION - 3.1, 1.6))
    if bloom > 0:
        out += S_.light * np.array([12.0, 12.0, 12.0], np.float32) * bloom
        out[...] = out * (1 - 0.35 * bloom) + np.array([248, 250, 254], np.float32) * 0.35 * bloom
    fo = smooth(prog(t, DURATION - 1.8, 1.5))
    if fo > 0:
        out[...] = out * (1 - fo) + CREAM * fo
    intro = smooth(prog(t, 0.0, 1.1))
    if intro < 1:
        out[...] = out * intro + CREAM * (1 - intro)
    return to_uint8(dst)


def _work(i_fps):
    i, fps = i_fps
    return frame(i / fps).tobytes()


def main():
    global SC
    ap = argparse.ArgumentParser()
    ap.add_argument("--fps", type=int, default=60)
    ap.add_argument("--still", type=str, default=None)
    ap.add_argument("--pages", action="store_true", help="save the calendar and venue pages as PNGs")
    ap.add_argument("--out", type=str, default=os.path.join(L.ROOT, "output", "shower", "invitation_video.mp4"))
    ap.add_argument("--music", type=str, default=os.path.join(GL.ASSETS, "music.m4a"))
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
            for nm, ts in (("page_save_the_date.png", T_CAL_OUT - 0.3), ("page_venue.png", T_VEN_OUT - 0.3)):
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
        xf = 2.0
        rest = DURATION - SONG_LOOP + xf + 0.5
        fade_st = DURATION - 2.5
        fc = (f"[1:a]atrim=0:{SONG_LOOP},asetpts=N/SR/TB[a1];[2:a]atrim=0:{rest},asetpts=N/SR/TB[a2];"
              f"[a1][a2]acrossfade=d={xf}:c1=tri:c2=tri,"
              f"atrim=0:{DURATION},afade=t=in:d=0.4,afade=t=out:st={fade_st}:d=2.5,asetpts=N/SR/TB[a]")
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", args.music, "-i", args.music,
            "-filter_complex", fc,
            "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
            "-t", str(DURATION), "-dn", "-map_chapters", "-1", "-map_metadata", "-1", "-movflags", "+faststart", args.out,
        ], check=True)
        os.remove(silent)
    else:
        os.replace(silent, args.out)
        print("music not found; wrote silent video")
    print("done", args.out)


if __name__ == "__main__":
    main()
