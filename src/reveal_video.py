"""Animated 9:16 Gender Reveal invitation (Nabil & Qistina).

  python3 src/reveal_video.py [--fps 60] [--still t1,t2,..] [--pages]

  0.0 - 4.4   Intro        the pink and blue halves of the paper slide together, the frame
                           draws itself, stars twinkle in, both balloons float up
  3.6 - 17.2  Main card    the card as designed: "Gender Reveal" written in with a confetti
                           puff, heart beats, icons pop, the little shoes hop in
  18.0 - 25.2 Save the Date February 2027 calendar, the 20th circled, the shoes hop back in
  26.0 - 32.8 The Venue    pin drops, Taman Tasik Titiwangsa, Kuala Lumpur, balloons float up
  33.6 - 44.0 Closing      "See you there!", balloons return, confetti shower, sparkles
                           gather on the frame, zoom out, soft fade
The song (30 s) is looped once with a crossfade to cover the 44 s.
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
import reveal_layers as GL  # noqa: E402
import render_video as R  # noqa: E402
from layers import Sprite, make_font, scaled, text_sprite  # noqa: E402
from compose import affine, translate, draw, to_uint8  # noqa: E402
from render_video import (Item, sway, bob, put, put_at, prog, smooth, ease_out, ease_io,  # noqa: E402
                          cam_matrix, shifted, _CircleItem)

W, H = L.W, L.H
CX, CY = W / 2.0, H / 2.0
S = GL.S
DURATION = 44.0
BACKDROP = np.array([240, 233, 238], np.float32)
CREAM = np.array([250, 244, 244], np.float32)
NAVY, NAVY_HI, GOLD, ROSE, SKYB = GL.NAVY, GL.NAVY_HI, GL.GOLD, GL.ROSE, GL.SKYB

T_MAIN_OUT = 17.2
T_CAL_IN, T_CAL_OUT = 18.0, 25.2
T_VEN_IN, T_VEN_OUT = 26.0, 32.8
T_END_IN = 33.6
T_BURST = 36.4
T_GATHER = 37.4
T_ZOOM = 38.8
CAL_HIDDEN = {2, 7}
SONG_LOOP = 29.0  # where the song crossfades back to its start

R.T_ZOOM = T_ZOOM
R.CAM_KEYS = [
    (0.0, 1.07, 540, 960),
    (4.0, 1.00, 540, 960),
    (5.2, 1.00, 540, 960),
    (6.8, 1.08, 540, 860),
    (9.6, 1.07, 540, 1020),
    (12.6, 1.08, 540, 1460),
    (15.0, 1.04, 540, 1120),
    (16.8, 1.00, 540, 960),
    (18.2, 1.00, 540, 960),
    (24.8, 1.04, 540, 930),
    (26.2, 1.00, 540, 960),
    (32.4, 1.04, 540, 980),
    (33.8, 1.00, 540, 960),
    (T_ZOOM, 1.03, 540, 960),
    (T_ZOOM + 2.8, 0.86, 540, 960),
    (DURATION, 0.845, 540, 960),
]
TAIL = {"balloon_p": (388 * S, 636 * S), "balloon_b": (566 * S, 636 * S)}


# --------------------------------------------------------- motion helpers ---
def heartbeat(start, period=1.3, amp=0.13):
    def f(t):
        if t < start:
            return {}
        ph = ((t - start) % period) / period
        p = np.exp(-((ph - 0.08) / 0.05) ** 2) + 0.6 * np.exp(-((ph - 0.26) / 0.05) ** 2)
        return {"sx": 1 + amp * p, "sy": 1 + amp * p}
    return f


def hop_in(t0, dist, hops=3, dur=1.5, height=34, side=1, tap_every=None, tap_phase=0.0):
    """A little shoe hopping in from the side, landing with a squash, then tapping now and then."""
    def f(t):
        k = prog(t, t0, dur)
        e = ease_out(k) if k < 1 else 1.0
        dx = dist * (1 - e)
        hk = (k * hops) % 1.0
        dy = -height * np.sin(np.pi * hk) * (1 - 0.5 * k) if k < 1 else 0.0
        rot = side * 0.12 * np.sin(np.pi * hk) * (1 - k) if k < 1 else 0.0
        sq = 0.05 * np.sin(np.pi * prog(t, t0 + dur - 0.05, 0.3))
        out = {"dx": dx, "dy": dy, "rot": rot, "sy": 1 - sq, "sx": 1 + sq * 0.6}
        if tap_every and t > t0 + dur + 0.8:
            tk = ((t - t0 - dur - 0.8) / tap_every + tap_phase) % 1.0
            if tk < 0.16:
                u = tk / 0.16
                out["dy"] += -16 * np.sin(np.pi * u)
                out["rot"] += side * 0.07 * np.sin(np.pi * u)
        return out
    return f


def float_balloon(t_rise, t_away=None, rise=1300.0, dur=2.8, phase=0.0, away=1600.0):
    """Floats up from below, sways on its string, and (optionally) drifts up and away."""
    def f(t):
        k = prog(t, t_rise, dur)
        e = ease_out(k)
        dy = rise * (1 - e)
        rot = 0.12 * (1 - e) * np.sin(k * 6 + phase)
        w = smooth(prog(t, t_rise + dur * 0.6, 1.2))
        dy += 7 * np.sin(2 * np.pi * t / 3.4 + phase) * w
        dx = 5 * np.sin(2 * np.pi * t / 5.1 + phase) * w
        rot += 0.035 * np.sin(2 * np.pi * t / 4.2 + phase) * w
        if t_away is not None:
            ka = prog(t, t_away, 2.6)
            if ka > 0:
                dy -= away * ka ** 2.0
                dx += 40 * np.sin(ka * 3 + phase) * ka
                rot += 0.05 * np.sin(ka * 4 + phase)
        return {"dy": dy, "dx": dx, "rot": rot}
    return f


def pop_rays(t0, period=2.4, phase=0.0):
    def f(t):
        k = prog(t, t0, 0.7)
        w = smooth(prog(t, t0 + 0.7, 0.6))
        p = 0.5 + 0.5 * np.sin(2 * np.pi * t / period + phase)
        s = (0.2 + 0.8 * ease_out(k)) * (1 + 0.1 * p * w)
        return {"sx": s, "sy": s, "opacity": 0.75 + 0.25 * p if w > 0 else 1.0}
    return f


# --------------------------------------------------------------- confetti ---
def _confetti_sprites():
    cols = [(240, 160, 174), (226, 128, 148), (140, 176, 222), (176, 206, 236), (214, 172, 108), (252, 248, 244)]
    out = []
    for c in cols:
        ss = 4
        rect = np.zeros((10 * ss, 18 * ss), np.float32)
        rect[2 * ss:8 * ss, 1 * ss:17 * ss] = 1
        circ = np.zeros((14 * ss, 14 * ss), np.float32)
        cv2.circle(circ, (7 * ss, 7 * ss), 5 * ss, 1.0, -1, cv2.LINE_AA)
        strip = np.zeros((8 * ss, 26 * ss), np.float32)
        strip[3 * ss:5 * ss + 2, 1 * ss:25 * ss] = 1
        shapes = []
        for m in (rect, circ, strip):
            a = cv2.resize(m, (m.shape[1] // ss, m.shape[0] // ss), interpolation=cv2.INTER_AREA)
            shapes.append(np.dstack([a[..., None] * np.array(c, np.float32), a * 255]).astype(np.float32))
        out.append(shapes)
    return out


class Confetti:
    def __init__(self, rng, t0, origins, n, spread=1.0, life=5.0):
        self.n, self.life = n, life
        o = np.array(origins, np.float32)[rng.integers(0, len(origins), n)]
        self.x0 = o[:, 0] + rng.normal(0, 30, n)
        self.y0 = o[:, 1] + rng.normal(0, 20, n)
        ang = rng.uniform(-np.pi * 0.95, -np.pi * 0.05, n)
        sp = rng.uniform(380, 1250, n) * spread
        self.vx, self.vy = np.cos(ang) * sp, np.sin(ang) * sp
        self.t0 = t0 + rng.uniform(0, 0.25, n)
        self.col = rng.integers(0, 6, n)
        self.shape = rng.choice([0, 0, 1, 2], n)
        self.spin = rng.uniform(-5, 5, n)
        self.flip = rng.uniform(4, 11, n)
        self.ph = rng.uniform(0, 2 * np.pi, n)
        self.term = rng.uniform(150, 260, n)
        self.sc = rng.uniform(0.8, 1.3, n)

    def render(self, dst, t, sprites, glow):
        k = 1.7
        for i in range(self.n):
            tt = t - self.t0[i]
            if tt <= 0 or tt > self.life:
                continue
            ek = 1 - np.exp(-k * tt)
            x = self.x0[i] + self.vx[i] / k * ek + 22 * np.sin(tt * 2.6 + self.ph[i]) * min(1, tt)
            y = self.y0[i] + self.vy[i] / k * ek + self.term[i] * (tt - ek / k)
            if y > H + 40:
                continue
            op = smooth(tt / 0.12) * (1 - smooth(prog(tt, self.life - 1.2, 1.2)))
            img = sprites[self.col[i]][self.shape[i]]
            h, w = img.shape[:2]
            fl = np.cos(tt * self.flip[i] + self.ph[i])
            sx = self.sc[i] * (0.25 + 0.75 * abs(fl)) if self.shape[i] != 1 else self.sc[i]
            M = cam_matrix(t, 1.08) @ translate(x - w / 2, y - h / 2) @ affine(sx, self.sc[i], self.ph[i] + tt * self.spin[i], 0, 0, w / 2, h / 2)
            draw(dst, img, M, op)
            if tt < 0.5:
                put_at(dst, t, glow, x, y, p=1.08, opacity=0.5 * (1 - tt / 0.5))


# ------------------------------------------------------------------ scene ---
class Scene:
    def __init__(self):
        self.sp, self.paper, self.halves, self.box = GL.build()
        self.frame = self.sp.pop("frame")
        tp = GL.frame_param(self.box)
        f = self.frame
        self.tparam = tp[int(f.y):int(f.y) + f.h, int(f.x):int(f.x) + f.w]
        self.star_mid = L.star_sprite(11)
        self.star_small = L.star_sprite(7)
        self.star_pink = L.star_sprite(9, colour=(236, 150, 166), core=(255, 240, 244))
        self.star_blue = L.star_sprite(9, colour=(140, 176, 222), core=(240, 246, 255))
        self.glow = {r: R.Scene._glow(r) for r in (10, 18, 30, 46)}
        self.pinkglow = {r: R.Scene._glow(r, col=(246, 196, 206), strength=0.5) for r in (18, 30)}
        self.blueglow = {r: R.Scene._glow(r, col=(196, 214, 240), strength=0.5) for r in (18, 30)}
        self.mote = {r: R.Scene._glow(r * 0.8, col=(255, 244, 236), strength=0.42) for r in (10, 18)}
        self.confetti_sprites = _confetti_sprites()
        self.items = []
        self._main()
        self._calendar()
        self._venue()
        self._closing()
        self._particles()
        self._shadow()
        self._vignette()

    # -- text helpers -------------------------------------------------------
    def heading(self, name, text, top, size=124):
        f = make_font("GreatVibes-Regular.ttf", size)
        return text_sprite(name, text, f, NAVY_HI, CX, top, stroke=1.1, colour2=(52, 62, 88))

    def caps(self, name, text, top, size=30, colour=NAVY, tracking=0.28):
        return text_sprite(name, text, make_font("CormorantGaramond[wght].ttf", size, 650), colour, CX, top, tracking=tracking)

    def serif(self, name, text, top, size=56, colour=NAVY, wght=560, italic=False):
        fn = "CormorantGaramond-Italic[wght].ttf" if italic else "CormorantGaramond[wght].ttf"
        return text_sprite(name, text, make_font(fn, size, wght), colour, CX, top)

    def glint(self, s, t0, dur, wave=0.15):
        def f(dst, t, k, op):
            kn = ease_io(prog(t, t0, dur))
            if 0 < kn < 1:
                x = s.x - 30 + kn * (s.w + 60)
                y = s.y + s.h * (0.5 - wave * np.sin(kn * 18))
                g = self.pinkglow[30] if x < CX else self.blueglow[30]
                put_at(dst, t, g, x, y, opacity=0.9 * np.sin(np.pi * kn) ** 0.5)
                put_at(dst, t, self.star_mid, x, y, opacity=np.sin(np.pi * kn) ** 0.5, rot=t * 2.5)
        return f

    def divider(self, y, t0, out, f=1.0):
        """Heart with hairlines drawing outwards; the heart keeps beating."""
        sp = self.sp
        hs, l, r = sp["heart"], sp["div_l"], sp["div_r"]
        h2 = scaled(hs, f, CX - hs.w * f / 2, y, name="heart_c")
        l2 = scaled(l, f, CX - (CX - l.x) * f, y + (l.y - hs.y) * f, name="div_l_c")
        r2 = scaled(r, f, CX + (r.x - CX) * f, y + (r.y - hs.y) * f, name="div_r_c")
        return [Item(h2, t0, 0.8, rise=0, scale_from=0.2, blur=0, t_out=out, amb=heartbeat(t0 + 0.9)),
                Item(l2, t0 + 0.2, 1.2, style="rl", feather=60, t_out=out),
                Item(r2, t0 + 0.2, 1.2, style="lr", feather=60, t_out=out)]

    def balloons(self, t_rise, t_away, out=None, f=1.0, dx=0.0, dy=0.0, rise=1300.0):
        res = []
        for i, nm in enumerate(("balloon_p", "balloon_b")):
            s = self.sp[nm]
            tx, ty = TAIL[nm]
            if f != 1.0 or dx or dy:
                nx = CX + (tx - CX) * f + dx - (tx - s.x) * f
                ny = ty + dy - (ty - s.y) * f
                s = scaled(s, f, nx, ny, name=nm + f"_{t_rise}")
            anchor = ((tx - self.sp[nm].x) * f, (ty - self.sp[nm].y) * f)
            if out is None and t_away is not None:
                out = t_away + 2.0  # gone off the top by then
            res.append(Item(s, t_rise + 0.35 * i, 0.4, rise=0, blur=0, t_out=out, out_dur=0.4, p=1.03,
                            amb=float_balloon(t_rise + 0.35 * i, t_away, rise=rise, phase=i * 1.9), anchor=anchor))
        return res

    def shoes(self, t0, out, dy=0.0, taps=True, f=1.0):
        sp, res = self.sp, []

        def place(nm):
            s = sp[nm]
            if f == 1.0:
                return shifted(s, 0, dy, name=nm + f"_{t0}")
            return scaled(s, f, CX + (s.x - CX) * f, s.y + dy + (s.h - s.h * f), name=nm + f"_{t0}")
        for nm, d0 in (("leaves_l", 0.0), ("leaves_r", 0.15)):
            lv = place(nm)
            res.append(Item(lv, t0 + d0, 1.2, rise=0, scale_from=0.3, blur=2, t_out=out, p=1.04,
                            amb=sway(4.2, 0.03, phase=d0 * 9, start=t0 + 1.2), anchor=(lv.w * 0.5, lv.h)))
        sh = place("shadow")
        res.append(Item(sh, t0 + 1.4, 1.0, rise=0, scale_from=0.5, blur=2, t_out=out, p=1.04))
        for nm, side, d0 in (("shoe_p", -1, 0.2), ("shoe_b", 1, 0.5)):
            s = place(nm)
            res.append(Item(s, t0 + d0, 0.3, rise=0, blur=0, t_out=out, p=1.04,
                            amb=hop_in(t0 + d0, side * 420 * f, side=side, tap_every=3.4 if taps else None,
                                       tap_phase=0.0 if side < 0 else 0.5),
                            anchor=(s.w / 2, s.h * 0.92)))
        rs = place("rays_s")
        res.append(Item(rs, t0 + 2.0, 0.7, rise=0, blur=0, t_out=out, amb=pop_rays(t0 + 2.0), anchor=(rs.w / 2, rs.h)))
        return res

    # -- scene 1: the card --------------------------------------------------
    def _main(self):
        sp, it, out = self.sp, self.items, T_MAIN_OUT
        it += self.balloons(2.4, T_MAIN_OUT - 0.6)
        for nm, t0, anc in (("rays_p", 5.0, (1.0, 1.0)), ("rays_b", 5.3, (0.0, 1.0))):
            s = sp[nm]
            it.append(Item(s, t0, 0.7, rise=0, blur=0, t_out=out, amb=pop_rays(t0, phase=t0),
                           anchor=(s.w * anc[0], s.h * anc[1])))
        it.append(Item(sp["invited"], 5.5, 1.2, t_out=out))
        it.append(Item(sp["invited_l"], 5.7, 1.2, style="rl", feather=60, t_out=out))
        it.append(Item(sp["invited_r"], 5.7, 1.2, style="lr", feather=60, t_out=out))
        g = sp["gender"]

        def g_amb(t):
            return {"img_fn": lambda im: R.shimmer(im, prog(t, 14.8, 1.6), strength=0.3) if t > 14.6 else im}
        it.append(Item(g, 6.1, 2.2, style="lr", feather=100, t_out=out, amb=g_amb, extra=self.glint(g, 6.1, 2.2)))
        it.append(Item(sp["heor"], 8.4, 1.7, style="lr", feather=90, t_out=out))
        it += self.divider(sp["heart"].y, 9.9, out)
        it.append(Item(sp["hosted"], 10.4, 1.2, t_out=out))
        ci = sp["cal_icon"]
        it.append(Item(ci, 10.9, 0.8, rise=0, scale_from=0.2, blur=0, t_out=out,
                       amb=lambda t: {"rot": -0.8 * (1 - ease_out(prog(t, 10.9, 0.9)))}))
        it.append(Item(sp["date"], 11.0, 1.4, style="lr", feather=80, t_out=out))
        pi = sp["pin_icon"]

        def pin_drop(t, t0=11.45):
            k = prog(t, t0, 0.8)
            b = 1 - ease_out(k)
            return {"dy": -70 * b * abs(np.cos(k * 7.5)) if k < 1 else 0.0}
        it.append(Item(pi, 11.45, 0.4, rise=0, blur=0, t_out=out, amb=pin_drop))
        it.append(Item(sp["loc"], 11.6, 1.4, style="lr", feather=80, t_out=out))
        it += self.shoes(12.2, out)

    # -- scene 2: Save the Date -------------------------------------------
    def _calendar(self):
        t0, out, it = T_CAL_IN, T_CAL_OUT, self.items
        title = self.heading("cal_title", "Save the Date", 236)
        it.append(Item(title, t0, 1.7, style="lr", feather=80, t_out=out, extra=self.glint(title, t0, 1.7)))
        it += self.divider(title.y + title.h + 6, t0 + 0.8, out, f=0.9)
        month = self.caps("cal_month", "FEBRUARY", title.y + title.h + 84, size=46, colour=NAVY, tracking=0.32)
        year = self.caps("cal_year", "2027", month.y + month.h + 10, size=32, colour=GOLD)
        it.append(Item(month, t0 + 1.3, 1.1, t_out=out))
        it.append(Item(year, t0 + 1.5, 1.1, t_out=out))
        colw, rowh = 98, 84
        hy = year.y + year.h + 36
        wk = make_font("CormorantGaramond[wght].ttf", 28, 700)
        for c, ch in enumerate("SMTWTFS"):
            col = ROSE if c == 0 else (SKYB if c == 6 else (120, 130, 156))
            s = text_sprite(f"wk{c}", ch, wk, col, CX + (c - 3) * colw, hy)
            it.append(Item(s, t0 + 1.8 + c * 0.05, 0.8, rise=10, blur=2, t_out=out))
        line = np.zeros((6, 660, 4), np.float32)
        ramp = np.clip(np.minimum(np.arange(660), 659 - np.arange(660)) / 60.0, 0, 1) * 0.7
        line[2:4, :, 3] = ramp * 255
        line[2:4, :, :3] = ramp[:, None] * np.array(GOLD, np.float32)
        it.append(Item(Sprite("cal_line", line, CX - 330, hy + 44, "content"), t0 + 2.0, 1.2, style="center", feather=80, t_out=out))
        num = make_font("CormorantGaramond[wght].ttf", 46, 560)
        gy0 = hy + 66
        target = None
        for d in range(1, 29):
            idx = d  # 1 February 2027 is a Monday
            r, c = idx // 7, idx % 7
            cx, cy = CX + (c - 3) * colw, gy0 + r * rowh + rowh / 2
            s = text_sprite(f"d{d}", str(d), num, NAVY, cx, 0)
            s.y = cy - s.h / 2
            it.append(Item(s, t0 + 2.2 + r * 0.16 + c * 0.05, 0.8, rise=12, blur=2, t_out=out))
            if d == 20:
                target = (cx, cy)
        tc = t0 + 4.0
        it.append(_CircleItem(self, target, tc, out, colour=(196, 132, 150), blush=(222, 226, 244)))
        hs = self.sp["heart"]
        gh = Sprite("cal_heart", hs.img, target[0] + 30, target[1] - 74, "content")
        it.append(Item(gh, tc + 1.0, 0.8, rise=10, scale_from=0.3, blur=0, t_out=out, amb=heartbeat(tc + 1.8)))
        by = gy0 + 5 * rowh + 16
        it += self.divider(by, t0 + 4.4, out, f=0.9)
        sat = self.caps("cal_sat", "SATURDAY", by + 76, size=32, colour=GOLD, tracking=0.4)
        dt = self.serif("cal_date", "20 February 2027", sat.y + sat.h + 12, size=64)
        tm = self.serif("cal_time", "4 pm", dt.y + dt.h + 8, size=50, italic=True, wght=520)
        it.append(Item(sat, t0 + 4.9, 1.1, t_out=out))
        it.append(Item(dt, t0 + 5.2, 1.2, t_out=out))
        it.append(Item(tm, t0 + 5.6, 1.2, t_out=out))
        it += self.shoes(t0 + 5.0, out, taps=True)

    # -- scene 3: The Venue ---------------------------------------------------
    def _venue(self):
        sp, t0, out, it = self.sp, T_VEN_IN, T_VEN_OUT, self.items
        title = self.heading("ven_title", "The Venue", 236)
        it.append(Item(title, t0, 1.5, style="lr", feather=80, t_out=out, extra=self.glint(title, t0, 1.5)))
        it += self.divider(title.y + title.h + 6, t0 + 0.7, out, f=0.9)
        pin = R.Scene._pin(colour=NAVY_HI)
        pin = cv2.resize(pin, (pin.shape[1] * 3 // 2, pin.shape[0] * 3 // 2), interpolation=cv2.INTER_CUBIC)
        ps = Sprite("ven_pin", pin, CX - pin.shape[1] / 2, title.y + title.h + 110, "content")

        def pin_amb(t):
            k = prog(t, t0 + 1.2, 0.9)
            return {"dy": -80 * (1 - ease_out(k)) * abs(np.cos(k * 6)) + 3.5 * np.sin(2 * np.pi * t / 2.6) * smooth(prog(t, t0 + 2.1, 1.0))}

        def pin_ring(dst, t, k, op):
            if t < t0 + 2.0:
                return
            for j in range(2):
                kr = ((t - t0 - 2.0) / 2.2 + j * 0.5) % 1.0
                put_at(dst, t, self._ring(14 + 52 * kr), CX, ps.y + ps.h - 2, opacity=op * (1 - kr) * 0.7)
        it.append(Item(ps, t0 + 1.2, 0.5, rise=0, blur=0, t_out=out, amb=pin_amb, extra=pin_ring))
        venue = self.serif("ven_name", GL.VENUE, ps.y + ps.h + 28, size=76, italic=True, wght=580)
        it.append(Item(venue, t0 + 1.6, 1.6, style="lr", feather=90, t_out=out, extra=self.glint(venue, t0 + 1.6, 1.6)))
        city = self.caps("ven_city", GL.CITY.upper(), venue.y + venue.h + 22, size=36, colour=NAVY, tracking=0.34)
        it.append(Item(city, t0 + 2.2, 1.1, t_out=out))
        when = self.caps("ven_when", "SATURDAY  ·  20 FEBRUARY 2027  ·  4 PM", city.y + city.h + 34, size=27, colour=GOLD, tracking=0.14)
        it.append(Item(when, t0 + 2.5, 1.1, t_out=out))
        hs = sp["hosted"]
        h2 = Sprite("ven_hosted", hs.img, hs.x, when.y + when.h + 40, "content")
        it.append(Item(h2, t0 + 2.8, 1.2, t_out=out))
        # balloons float up from below and settle low on the page, then drift away
        it += self.balloons(t0 + 2.6, T_VEN_OUT - 0.5, f=0.98, dy=1722 - TAIL["balloon_p"][1], rise=900)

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
        sp, t0, it = self.sp, T_END_IN, self.items
        it += self.balloons(t0, None)
        for nm, tt, anc in (("rays_p", t0 + 2.8, (1.0, 1.0)), ("rays_b", t0 + 3.0, (0.0, 1.0))):
            s = sp[nm]
            it.append(Item(s, tt, 0.7, rise=0, blur=0, amb=pop_rays(tt, phase=tt), anchor=(s.w * anc[0], s.h * anc[1])))
        g = sp["gender"]
        hd = self.heading("end_title", "See you there!", 0, size=150)
        hd.y = g.y + g.h / 2 - hd.h / 2
        it.append(Item(hd, t0 + 0.8, 2.0, style="lr", feather=100, extra=self.glint(hd, t0 + 0.8, 2.0)))
        it.append(Item(sp["heor"], t0 + 2.2, 1.6, style="lr", feather=90))
        it += self.divider(sp["heart"].y, t0 + 2.8, None)
        hosts = self.caps("end_hosts", "NABIL  &  QISTINA", sp["hosted"].y + 4, size=34, colour=NAVY, tracking=0.3)
        it.append(Item(hosts, t0 + 3.2, 1.1))
        dt = self.caps("end_date", "20 . 02 . 2027", hosts.y + hosts.h + 22, size=32, colour=GOLD, tracking=0.24)
        it.append(Item(dt, t0 + 3.5, 1.1))
        it += self.shoes(t0 + 3.0, None)

    # -- ambience ----------------------------------------------------------
    def _particles(self):
        rng = np.random.default_rng(5)
        n = 36
        self.motes = dict(x=rng.uniform(60, W - 60, n), y=rng.uniform(0, H, n), vy=rng.uniform(9, 20, n),
                          amp=rng.uniform(8, 24, n), per=rng.uniform(4, 9, n), ph=rng.uniform(0, 2 * np.pi, n),
                          r=rng.choice([10, 10, 10, 18], n), tw=rng.uniform(2.0, 4.5, n), start=rng.uniform(0.6, 3.4, n))
        cands = []
        while len(cands) < 30:
            x = rng.choice([rng.uniform(80, 190), rng.uniform(890, 1000)])
            y = rng.uniform(150, 1700)
            if all(abs(x - (s.x + s.w / 2)) > 50 or abs(y - (s.y + s.h / 2)) > 50 for s in self.sp.values() if s.kind == "sparkle"):
                cands.append((x, y))
        times = np.arange(3.0, T_GATHER + 1.0, 0.6)
        times = times + rng.uniform(-0.2, 0.2, len(times))
        self.pops = [(tt, cands[i % len(cands)], rng.uniform(0.6, 1.0), rng.uniform(-0.4, 0.4), i % 3) for i, tt in enumerate(times)]
        self.sweeps = []
        for ts in (T_MAIN_OUT + 0.2, T_CAL_OUT + 0.2, T_VEN_OUT + 0.2):
            for j in range(16):
                self.sweeps.append((ts + j * 0.07 + rng.uniform(0, 0.1), rng.uniform(180, 900), rng.uniform(300, 1600),
                                    rng.uniform(0.5, 1.0), j % 3))
        bp = self.sp["balloon_p"].center
        bb = self.sp["balloon_b"].center
        self.confetti = [Confetti(rng, 8.3, [(bp[0], bp[1] - 60), (bb[0], bb[1] - 60)], 60, spread=0.8, life=4.2),
                         Confetti(rng, T_BURST, [(bp[0], bp[1] - 60), (bb[0], bb[1] - 60), (CX, 240)], 190, spread=1.1, life=5.4)]
        m = 64
        tgt, src = [], []
        for i in range(m):
            if i < 48:
                x, y = GL.frame_point(self.box, rng.uniform(0.0, 1.0), 1 if i % 2 else -1)
                x += rng.normal(0, 6)
                y += rng.normal(0, 6)
            else:
                g = self.sp["gender"]
                ang = rng.uniform(0, 2 * np.pi)
                x, y = CX + np.cos(ang) * rng.uniform(380, 450), g.y + g.h / 2 + np.sin(ang) * rng.uniform(110, 150)
            tgt.append((x, y))
            ang = rng.uniform(0, 2 * np.pi)
            src.append((CX + np.cos(ang) * rng.uniform(250, 900), CY + np.sin(ang) * rng.uniform(400, 1300)))
        self.gather = dict(src=np.array(src), tgt=np.array(tgt), t0=rng.uniform(T_GATHER, T_GATHER + 1.8, m),
                           bend=rng.normal(0, 160, (m, 2)), size=rng.choice([0, 1, 1, 2], m),
                           ph=rng.uniform(0, 2 * np.pi, m), tint=rng.integers(0, 3, m))

    def tinted(self, which):
        return [(self.glow, self.star_mid), (self.pinkglow, self.star_pink), (self.blueglow, self.star_blue)][which]

    def _shadow(self):
        pad = 120
        a = np.zeros((H + 2 * pad, W + 2 * pad), np.float32)
        a[pad:pad + H, pad:pad + W] = 1.0
        a = cv2.GaussianBlur(a, (0, 0), 34) * 0.3
        self.shadow = (np.dstack([a[..., None] * np.array([120, 104, 130], np.float32), a * 255.0]).astype(np.float32), -pad, -pad + 22)

    def _vignette(self):
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - CX) / CX) ** 2 * 0.9 + ((yy - CY) / CY) ** 2)
        self.vig = (1.0 - 0.055 * np.clip(r - 0.55, 0, None) ** 1.6).astype(np.float32)[..., None]
        self.light = np.exp(-(((xx - CX) / 520) ** 2 + ((yy - 300) / 700) ** 2)).astype(np.float32)[..., None]


SC = None


def frame(t):
    S_ = SC
    sp = S_.sp
    dst = np.empty((H, W, 4), np.float32)
    dst[...] = np.concatenate([BACKDROP, [255.0]])[None, None, :]
    z, _, _ = R.camera(t)
    if z < 0.999:
        sh, ox, oy = S_.shadow
        draw(dst, sh, cam_matrix(t, 1.0) @ translate(ox, oy), opacity=smooth((1 - z) / 0.12))

    # the pink and blue halves slide in from opposite corners and meet on the diagonal
    k = prog(t, 0.15, 2.1)
    if k < 1:
        dst[..., :3] = CREAM
        e = ease_out(k)
        Mc = cam_matrix(t, 1.0)
        draw(dst, S_.halves["pink"], Mc @ translate(-760 * (1 - e), -520 * (1 - e)), smooth(k * 2.5))
        draw(dst, S_.halves["blue"], Mc @ translate(760 * (1 - e), 520 * (1 - e)), smooth(k * 2.5))
    else:
        draw(dst, S_.paper, cam_matrix(t, 1.0))

    # frame draws itself from the top centre
    dk = ease_io(prog(t, 1.2, 2.6))
    if dk > 0:
        img = S_.frame.img
        if dk < 1:
            m = np.clip((dk * 1.04 - S_.tparam) / 0.03, 0, 1)
            img = img * (m * m * (3 - 2 * m))[..., None]
        put(dst, t, S_.frame, p=1.0, img=img)
        if dk < 1:
            fade = smooth(prog(t, 1.2, 0.4)) * (1 - smooth(prog(t, 3.5, 0.3)))
            for side in (-1, 1):
                x, y = GL.frame_point(S_.box, min(dk * 1.04 - 0.01, 1.0), side)
                put_at(dst, t, (S_.pinkglow if side < 0 else S_.blueglow)[30], x, y, opacity=0.9 * fade)
                put_at(dst, t, S_.star_mid, x, y, opacity=fade, rot=t * 2.0)

    stars = [k_ for k_ in sp if sp[k_].kind == "sparkle"]
    for i, nm in enumerate(stars):
        s = sp[nm]
        a = ease_out(prog(t, 0.8 + (i * 0.37) % 2.6, 0.9))
        if a <= 0:
            continue
        vis = 1.0
        if i in CAL_HIDDEN:  # these sit on the calendar's weekday row
            vis = 1 - ease_io(prog(t, T_CAL_IN - 0.4, 0.6)) + ease_io(prog(t, T_CAL_OUT + 0.8, 0.8))
            if vis <= 0.001:
                continue
        ph = i * 1.91
        tw = 0.5 + 0.5 * np.sin(2 * np.pi * t / (2.4 + (i % 5) * 0.35) + ph)
        cx, cy = s.center
        put_at(dst, t, S_.glow[18], cx, cy, p=0.97, opacity=vis * ((0.2 + 0.4 * tw) * a + 0.6 * (1 - a)))
        put(dst, t, s, p=0.97, opacity=vis * smooth(a * 1.4), sx=(0.4 + 0.6 * a) * (0.88 + 0.18 * tw),
            rot=0.12 * np.sin(2 * np.pi * t / 4.0 + ph) + 1.2 * (1 - a))

    for it in S_.items:
        it.render(dst, t)

    fade_all = 1.0 - smooth(prog(t, DURATION - 2.0, 1.2))
    for c in S_.confetti:
        c.render(dst, t, S_.confetti_sprites, S_.glow[10])

    for (ts, x, y, sc, tint) in S_.sweeps:
        k = prog(t, ts, 1.3)
        if 0 < k < 1:
            e = np.sin(np.pi * k)
            gl, st = S_.tinted(tint)
            put_at(dst, t, gl[18], x, y - 60 * k, p=1.1, opacity=0.5 * e)
            put_at(dst, t, st, x, y - 60 * k, p=1.1, opacity=e, scale=sc * (0.3 + 0.7 * e), rot=k)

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

    for (tt, (x, y), sc, rot, tint) in S_.pops:
        k = prog(t, tt, 1.5)
        if 0 < k < 1:
            e = np.sin(np.pi * k)
            gl, st = S_.tinted(tint)
            put_at(dst, t, gl[18], x, y, p=1.1, opacity=0.6 * e)
            put_at(dst, t, st, x, y, p=1.1, opacity=e, scale=sc * (0.3 + 0.7 * e), rot=rot + k * 0.8)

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
        gl, st = S_.tinted(int(G["tint"][i]))
        put_at(dst, t, gl[18 if G["size"][i] < 2 else 30], *pos, opacity=op * (0.45 + 0.35 * arrive * tw))
        star = st if G["tint"][i] else [S_.star_small, S_.star_small, S_.star_mid][G["size"][i]]
        put_at(dst, t, star, *pos, opacity=op * (0.7 + 0.3 * tw), scale=0.7 + 0.35 * arrive * tw, rot=t * 0.8 + G["ph"][i])

    out = dst[..., :3]
    out *= S_.vig
    warm = 0.5 + 0.5 * np.sin(2 * np.pi * t / 12.0)
    out += S_.light * np.array([1.6, 1.4, 1.2], np.float32) * (0.6 + 0.4 * warm)
    bloom = smooth(prog(t, DURATION - 3.1, 1.6))
    if bloom > 0:
        out += S_.light * np.array([12.0, 12.0, 12.0], np.float32) * bloom
        out[...] = out * (1 - 0.35 * bloom) + np.array([252, 248, 250], np.float32) * 0.35 * bloom
    fo = smooth(prog(t, DURATION - 1.8, 1.5))
    if fo > 0:
        out[...] = out * (1 - fo) + CREAM * fo
    intro = smooth(prog(t, 0.0, 0.9))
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
    ap.add_argument("--out", type=str, default=os.path.join(L.ROOT, "output", "reveal", "invitation_video.mp4"))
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
            for nm, ts in (("page_save_the_date.png", T_CAL_OUT - 0.3), ("page_venue.png", T_VEN_OUT - 0.9)):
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
