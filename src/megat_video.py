"""Animated 9:16 invitation for Megat Arrash (turns 4).

  python3 src/megat_video.py [--fps 60] [--still t1,t2,..] [--pages]

Same structure as the first invitation, with extra toy motion:
  0.0 - 5.2   Intro     paper fades in, stars twinkle, clouds drift in, frame draws itself
  4.6 - 19.2  Main      the card as designed; rocket flies in, cars drive in, ball rolls,
                        blocks drop, the 4 pops, shooting stars cross the sky
  19.1 - 28.4 Calendar  "Save the Date" November 2026, the 28th circled, car drives in
  28.3 - 36.8 Details   Dress code swatches (Grey, White, Dark Blue) + venue
  36.8 - 46.5 Closing   "See you there!", rocket takes off, sparkles gather, zoom out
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
import megat_layers as M  # noqa: E402
import render_video as R  # noqa: E402
from layers import Sprite, make_font, scaled, text_sprite  # noqa: E402
from compose import affine, translate, draw, to_uint8  # noqa: E402
from render_video import (Item, sway, bob, put, put_at, prog, smooth, ease_out, ease_io,  # noqa: E402
                          cam_matrix, shifted, _CircleItem)

W, H = L.W, L.H
CX, CY = W / 2.0, H / 2.0
DURATION = 46.5
BACKDROP = np.array([226, 232, 240], np.float32)
CREAM = M.PAPER
NAVY, BLUE, BLUE_HI, GOLD, SKY = M.NAVY, M.BLUE, M.BLUE_HI, M.GOLD, M.SKY

T_MAIN_OUT = 18.3
T_CAL_IN, T_CAL_OUT = 19.1, 27.4
T_DET_IN, T_DET_OUT = 28.3, 35.8
T_END_IN = 36.8
T_LIFTOFF = 39.6
T_GATHER = 40.0
T_ZOOM = 41.6

R.T_ZOOM = T_ZOOM
R.CAM_KEYS = [
    (0.0, 1.09, 540, 960),
    (5.0, 1.00, 540, 960),
    (5.6, 1.00, 540, 960),
    (9.4, 1.10, 552, 900),
    (13.4, 1.10, 530, 1050),
    (16.8, 1.03, 540, 990),
    (18.8, 1.00, 540, 960),
    (19.4, 1.00, 540, 960),
    (27.0, 1.045, 540, 935),
    (28.6, 1.00, 540, 960),
    (35.6, 1.045, 540, 940),
    (37.2, 1.00, 540, 960),
    (T_ZOOM, 1.03, 540, 960),
    (T_ZOOM + 2.8, 0.865, 540, 960),
    (DURATION, 0.85, 540, 960),
]


# --------------------------------------------------------- motion helpers ---
def drive_in(t0, dist, dur=1.8, idle_from=None, rock=0.012):
    """A toy car rolling in from the side, a little suspension bounce, then idling."""
    idle_from = t0 + dur if idle_from is None else idle_from

    def f(t):
        k = prog(t, t0, dur)
        e = ease_out(k)
        moving = 1 - e
        travel = dist * (1 - e)
        bump = -2.2 * abs(np.sin(travel / 18.0)) * min(1.0, moving * 4)
        w = smooth(prog(t, idle_from, 1.0))
        idle = 1.2 * abs(np.sin(2 * np.pi * t / 1.9)) * w
        return {"dx": -travel, "dy": bump - idle, "rot": rock * np.sin(2 * np.pi * t / 2.6) * w - 0.03 * moving * np.sign(dist)}
    return f


def roll_in(t0, dist, radius, dur=2.0):
    def f(t):
        e = ease_out(prog(t, t0, dur))
        dx = dist * (1 - e)
        w = smooth(prog(t, t0 + dur, 1.0))
        wob = 0.05 * np.sin(2 * np.pi * t / 3.2) * w
        return {"dx": dx + 3 * np.sin(2 * np.pi * t / 3.2) * w, "rot": dx / radius + wob}
    return f


def drop_in(t0, height=140, dur=1.2):
    def f(t):
        k = prog(t, t0, dur)
        e = 1 - (1 - k) ** 2.4
        squash = 0.035 * np.sin(np.pi * prog(t, t0 + dur * 0.85, 0.35))
        return {"dy": -height * (1 - e), "sy": 1 - squash, "sx": 1 + squash * 0.6}
    return f


def drift(period, amp, phase=0.0):
    def f(t):
        return {"dx": amp * np.sin(2 * np.pi * t / period + phase), "dy": 2.0 * np.sin(2 * np.pi * t / (period * 0.7) + phase)}
    return f


def combine(*fs):
    def f(t):
        out = {}
        for g in fs:
            for k, v in g(t).items():
                if k in ("sx", "sy", "opacity"):
                    out[k] = out.get(k, 1.0) * v
                else:
                    out[k] = out.get(k, 0.0) + v
        return out
    return f


# ------------------------------------------------------------------ scene ---
class Scene:
    def __init__(self):
        self.sp, self.paper = M.build()
        self.frame = self.sp.pop("frame")
        self.tparam = M.frame_param()
        self.star_mid = L.star_sprite(11)
        self.star_small = L.star_sprite(7)
        self.star_blue = L.star_sprite(9, colour=(150, 176, 214), core=(240, 246, 255))
        self.glow = {r: R.Scene._glow(r) for r in (10, 18, 30, 46)}
        self.blueglow = {r: R.Scene._glow(r, col=(196, 214, 240), strength=0.5) for r in (18, 30)}
        self.mote = {r: R.Scene._glow(r * 0.8, col=(255, 240, 210), strength=0.42) for r in (10, 18)}
        self.items = []
        self._persistent()
        self._main()
        self._calendar()
        self._details()
        self._closing()
        self._particles()
        self._shadow()
        self._vignette()

    def heading(self, name, text, top, size=104):
        f = make_font("GreatVibes-Regular.ttf", size)
        return text_sprite(name, text, f, BLUE_HI, CX, top, stroke=1.1, colour2=(84, 108, 152))

    def caps(self, name, text, top, size=30, colour=GOLD, tracking=0.28):
        return text_sprite(name, text, make_font("CormorantGaramond[wght].ttf", size, 650), colour, CX, top, tracking=tracking)

    def serif(self, name, text, top, size=56, colour=NAVY, wght=560):
        return text_sprite(name, text, make_font("CormorantGaramond[wght].ttf", size, wght), colour, CX, top)

    def divider(self, which, y, t0, out, f=1.0):
        """Star + two hairlines from the card, star spins in, lines draw outwards."""
        sp = self.sp
        st, l, r = sp[f"{which}_star"], sp[f"{which}_l"], sp[f"{which}_r"]
        dy = y - st.y
        if f != 1.0:
            st2 = scaled(st, f, CX - st.w * f / 2, y)
            l2 = scaled(l, f, CX - (CX - l.x) * f, y + (l.y - st.y) * f)
            r2 = scaled(r, f, CX + (r.x - CX) * f, y + (r.y - st.y) * f)
        else:
            st2, l2, r2 = shifted(st, 0, dy), shifted(l, 0, dy), shifted(r, 0, dy)

        def spin(t):
            k = ease_out(prog(t, t0, 1.1))
            w = smooth(prog(t, t0 + 1.2, 1.0))
            return {"rot": -2.4 * (1 - k) + 0.12 * np.sin(2 * np.pi * t / 3.0) * w}
        return [Item(st2, t0, 1.0, rise=0, scale_from=0.2, blur=0, t_out=out, amb=spin),
                Item(l2, t0 + 0.2, 1.2, style="rl", feather=60, t_out=out),
                Item(r2, t0 + 0.2, 1.2, style="lr", feather=60, t_out=out)]

    # -- things that stay for the whole video ------------------------------
    def _persistent(self):
        sp, it = self.sp, self.items
        for i, k in enumerate([k for k in sp if k.startswith("cloud")]):
            side = -1 if sp[k].x < CX else 1
            amb = combine(drift(9 + i * 1.3, 12 + 3 * (i % 3), i * 1.1),
                          lambda t, side=side, i=i: {"dx": side * 90 * (1 - ease_out(prog(t, 0.4 + 0.2 * i, 2.6)))})
            it.append(Item(sp[k], 0.4 + i * 0.2, 2.0, rise=0, blur=2, amb=amb))
        crown = sp["crown"]

        def crown_amb(t):
            k = ease_out(prog(t, 4.2, 1.3))
            w = smooth(prog(t, 5.6, 1.0))
            return {"dy": -70 * (1 - k) + 2.0 * np.sin(2 * np.pi * t / 3.6) * w, "rot": 0.25 * (1 - k) * np.sin(k * 9)}

        def crown_extra(dst, t, k, op):
            c = crown.center
            for ox, oy, tt in [(-46, -40, 5.6), (4, -56, 12.2), (48, -40, 20.2), (-46, -40, 29.0), (48, -40, 37.4), (4, -56, 43.0)]:
                kk = prog(t, tt, 1.0)
                if 0 < kk < 1:
                    put_at(dst, t, self.star_small, c[0] + ox, c[1] + oy, opacity=op * np.sin(np.pi * kk),
                           scale=0.4 + 0.9 * np.sin(np.pi * kk), rot=kk)
        it.append(Item(crown, 4.2, 1.0, rise=0, blur=0, amb=crown_amb, extra=crown_extra))
        # little car up top drives in from the left and idles
        it.append(Item(sp["car_top"], 5.3, 0.4, rise=0, blur=0, amb=drive_in(5.3, 260, 2.0)))

    def rocket_draw(self, dst, t):
        """Rocket flies in along its trail, hovers with a flickering flame, takes off at the end."""
        r, f = self.sp["rocket"], self.sp["flame"]
        k = prog(t, 5.0, 2.6)
        if k <= 0:
            return
        e = ease_out(k)
        # arrive from lower right on a curve
        dx = 230 * (1 - e) ** 1.4
        dy = 320 * (1 - e) ** 1.2
        rot = -0.25 * (1 - e)
        w = smooth(prog(t, 7.4, 1.0))
        dx += 3.0 * np.sin(2 * np.pi * t / 2.7) * w + 0.8 * np.sin(t * 23) * w
        dy += 6.0 * np.sin(2 * np.pi * t / 2.2) * w
        rot += 0.03 * np.sin(2 * np.pi * t / 3.1) * w
        lk = prog(t, T_LIFTOFF, 2.6)  # take-off towards upper left
        if lk > 0:
            el = lk ** 2.2
            dx -= 900 * el
            dy -= 760 * el
            rot -= 0.12 * smooth(lk)
        op = smooth(k * 3)
        ax, ay = r.w * 0.5, r.h * 0.45
        Mr = cam_matrix(t, 1.04) @ translate(r.x, r.y) @ affine(1, 1, rot, dx, dy, ax, ay)
        # flame: flicker about its attachment point (its upper-left corner)
        n1 = np.sin(t * 13.0) * 0.6 + np.sin(t * 21.7) * 0.4
        boost = 1.0 + 0.6 * (1 - e) + 0.9 * smooth(lk)
        sc = (0.95 + 0.12 * n1) * boost
        Mf = Mr @ translate(f.x - r.x, f.y - r.y) @ affine(sc, sc * (1 + 0.05 * n1), 0.06 * n1, 0, 0, 8, 8)
        draw(dst, f.img, Mf, op)
        fc = Mf @ np.array([f.w * 0.6, f.h * 0.6, 1.0])
        g = self.glow[30]
        draw(dst, g, translate(fc[0] - g.shape[1] / 2, fc[1] - g.shape[0] / 2), op * (0.5 + 0.2 * n1))
        draw(dst, r.img, Mr, op)
        # sparkle exhaust while moving
        moving = (1 - e) + smooth(lk)
        if moving > 0.05:
            for j in range(6):
                ph = (t * 2.2 + j / 6.0) % 1.0
                px, py = fc[0] + 70 * ph + 10 * np.sin(j * 7), fc[1] + 70 * ph
                draw(dst, self.star_small, translate(px - 9, py - 9), min(1, moving) * (1 - ph))

    # -- scene 1: the card as designed --------------------------------------
    def _main(self):
        sp, it, out = self.sp, self.items, T_MAIN_OUT
        it.append(Item(sp["invited"], 4.7, 1.3, t_out=out))
        name = sp["name"]

        def name_amb(t):
            return {"img_fn": lambda im: R.shimmer(im, prog(t, 8.7, 1.6)) if t > 8.3 else im}

        def name_extra(dst, t, k, op):
            kn = ease_io(k)
            if 0 < kn < 1:
                x = name.x - 30 + kn * (name.w + 60)
                y = name.y + name.h * (0.5 - 0.15 * np.sin(kn * 18))
                put_at(dst, t, self.blueglow[30], x, y, opacity=0.9 * np.sin(np.pi * kn) ** 0.5)
                put_at(dst, t, self.star_mid, x, y, opacity=np.sin(np.pi * kn) ** 0.5, rot=t * 2.5)
        it.append(Item(name, 5.9, 2.3, style="lr", feather=90, t_out=out, amb=name_amb, extra=name_extra))
        it += self.divider("div1", sp["div1_star"].y, 7.8, out)
        it.append(Item(sp["turns"], 8.7, 1.1, t_out=out))
        four = sp["four"]

        def four_amb(t):
            k = prog(t, 9.2, 1.2)
            w = smooth(prog(t, 10.6, 1.0))
            return {"rot": 0.22 * (1 - ease_out(k)) * np.cos(k * 7), "dy": 3 * np.sin(2 * np.pi * t / 3.8) * w,
                    "sx": 1 + 0.015 * np.sin(2 * np.pi * t / 3.8 + 1.4) * w}
        it.append(Item(four, 9.2, 1.2, rise=0, scale_from=0.45, blur=5, t_out=out, amb=four_amb, anchor=(four.w / 2, four.h * 0.8)))

        def dash_amb(t):
            return {"sx": 1 + 0.08 * np.sin(2 * np.pi * t / 1.6) * smooth(prog(t, 10.8, 0.6)),
                    "dx": -14 * (1 - ease_out(prog(t, 10.0, 0.6))), "dy": 14 * (1 - ease_out(prog(t, 10.0, 0.6)))}
        d = sp["dashes"]
        it.append(Item(d, 10.0, 0.6, rise=0, blur=0, scale_from=0.3, t_out=out, amb=dash_amb, anchor=(8, d.h)))
        it += self.toys(0, 10.6, out, with_bear=True, with_boy=True)
        it += self.divider("div2", sp["div2_star"].y, 13.7, out)
        it.append(Item(sp["date"], 14.4, 1.2, t_out=out))
        it.append(Item(sp["time"], 14.9, 1.2, t_out=out))

    def toys(self, dy, t0, out, with_bear=True, with_boy=True, items=("car", "blocks", "ball")):
        sp, res = self.sp, []
        if with_boy:
            b = sp["boy"]

            def breath(t):
                return {"sy": 1 + 0.006 * np.sin(2 * np.pi * t / 3.6) * smooth(prog(t, t0 + 1.6, 1.0)),
                        "rot": 0.008 * np.sin(2 * np.pi * t / 5.0) * smooth(prog(t, t0 + 1.6, 1.0))}
            b2 = shifted(b, 0, dy)
            res.append(Item(b2, t0, 1.7, rise=30, blur=4, p=1.06, t_out=out, amb=breath, anchor=(b2.w / 2, b2.h)))
        if with_bear:
            br = shifted(sp["bear"], 0, dy)
            res.append(Item(br, t0 + 0.4, 1.6, rise=28, blur=4, p=1.06, t_out=out,
                            amb=sway(4.4, 0.02, start=t0 + 2.0), anchor=(br.w * 0.5, br.h - 6)))
        if "car" in items:
            res.append(Item(shifted(sp["car_bot"], 0, dy), t0 + 0.9, 0.4, rise=0, blur=0, p=1.06, t_out=out,
                            amb=drive_in(t0 + 0.9, 300, 2.2, rock=0.008)))
        if "blocks" in items:
            bl = shifted(sp["blocks"], 0, dy)
            res.append(Item(bl, t0 + 1.3, 0.3, rise=0, blur=0, p=1.06, t_out=out, amb=drop_in(t0 + 1.3), anchor=(bl.w / 2, bl.h)))
        if "ball" in items:
            ba = shifted(sp["ball"], 0, dy)
            res.append(Item(ba, t0 + 1.7, 0.4, rise=0, blur=0, p=1.06, t_out=out, amb=roll_in(t0 + 1.7, 260, ba.w / 2)))
        return res

    # -- scene 2: save the date --------------------------------------------
    def _calendar(self):
        sp, t0, out, it = self.sp, T_CAL_IN, T_CAL_OUT, self.items
        title = self.heading("cal_title", "Save the Date", 300)
        it.append(Item(title, t0, 1.6, style="lr", feather=80, t_out=out))
        it += self.divider("div1", title.y + title.h + 4, t0 + 0.8, out, f=0.85)
        month = self.caps("cal_month", "NOVEMBER", title.y + title.h + 76, size=46, colour=NAVY, tracking=0.32)
        year = self.caps("cal_year", "2026", month.y + month.h + 10, size=32, colour=GOLD)
        it.append(Item(month, t0 + 1.3, 1.1, t_out=out))
        it.append(Item(year, t0 + 1.5, 1.1, t_out=out))
        colw, rowh = 88, 80
        hy = year.y + year.h + 40
        wk = make_font("CormorantGaramond[wght].ttf", 27, 700)
        for c, ch in enumerate("SMTWTFS"):
            s = text_sprite(f"wk{c}", ch, wk, SKY if c not in (0, 6) else GOLD, CX + (c - 3) * colw, hy)
            it.append(Item(s, t0 + 1.8 + c * 0.05, 0.8, rise=10, blur=2, t_out=out))
        line = np.zeros((6, 620, 4), np.float32)
        ramp = np.clip(np.minimum(np.arange(620), 619 - np.arange(620)) / 60.0, 0, 1) * 0.7
        line[2:4, :, 3] = ramp * 255
        line[2:4, :, :3] = ramp[:, None] * np.array(SKY, np.float32)
        it.append(Item(Sprite("cal_line", line, CX - 310, hy + 44, "content"), t0 + 2.0, 1.2, style="center", feather=80, t_out=out))
        num = make_font("CormorantGaramond[wght].ttf", 42, 560)
        gy0 = hy + 70
        target = None
        for d in range(1, 31):
            idx = d - 1  # 1 November 2026 is a Sunday
            r, c = idx // 7, idx % 7
            cx, cy = CX + (c - 3) * colw, gy0 + r * rowh + rowh / 2
            s = text_sprite(f"d{d}", str(d), num, NAVY, cx, 0)
            s.y = cy - s.h / 2
            it.append(Item(s, t0 + 2.2 + r * 0.16 + c * 0.05, 0.8, rise=12, blur=2, t_out=out))
            if d == 28:
                target = (cx, cy)
        tc = t0 + 4.1
        it.append(_CircleItem(self, target, tc, out, colour=BLUE, blush=(206, 222, 244)))
        st = sp["star0"]
        gs = Sprite("cal_star", st.img, target[0] + 34, target[1] - 74, "content")
        it.append(Item(gs, tc + 1.0, 0.9, rise=10, scale_from=0.3, blur=0, t_out=out,
                       amb=lambda t: {"rot": -1.5 * (1 - ease_out(prog(t, tc + 1.0, 0.9))) + 0.1 * np.sin(2 * np.pi * t / 2.4)}))
        by = gy0 + 5 * rowh + 30
        it += self.divider("div2", by, t0 + 4.4, out)
        sat = self.caps("cal_sat", "SATURDAY", by + 84, size=30, colour=GOLD)
        dt = self.serif("cal_date", "28 November 2026", sat.y + sat.h + 14, size=58)
        tm = self.serif("cal_time", "8pm – 11pm", dt.y + dt.h + 12, size=50)
        it.append(Item(sat, t0 + 4.9, 1.1, t_out=out))
        it.append(Item(dt, t0 + 5.2, 1.2, t_out=out))
        it.append(Item(tm, t0 + 5.6, 1.2, t_out=out))
        car = self.sp["car_bot"]
        c2 = Sprite("cal_car", car.img, CX - car.w / 2, tm.y + tm.h + 70, "content")
        it.append(Item(c2, t0 + 5.8, 0.4, rise=0, blur=0, p=1.06, t_out=out, amb=drive_in(t0 + 5.8, 640, 2.6, rock=0.01)))

    # -- scene 3: dress code + venue ---------------------------------------
    def _details(self):
        sp, t0, out, it = self.sp, T_DET_IN, T_DET_OUT, self.items
        title = self.heading("dc_title", "Dress Code", 300)
        it.append(Item(title, t0, 1.5, style="lr", feather=80, t_out=out))
        it += self.divider("div1", title.y + title.h + 4, t0 + 0.7, out, f=0.85)
        lab = make_font("CormorantGaramond-Italic[wght].ttf", 40, 600)
        sy = title.y + title.h + 170
        edges = {"Grey": (128, 132, 142), "White": (176, 188, 206), "Dark Blue": (26, 38, 72)}
        for i, (nm, col) in enumerate(M.DRESS_CODE):
            cx = CX + (i - 1) * 230
            sw = R.Scene._swatch(col, edge=edges.get(nm, (150, 150, 160)))
            s = Sprite(f"sw{i}", sw, cx - sw.shape[1] / 2, sy - sw.shape[0] / 2, "content")
            it.append(Item(s, t0 + 1.3 + i * 0.35, 1.1, rise=16, scale_from=0.55, blur=2, t_out=out,
                           amb=bob(3.6, 3.0, i * 1.7, start=t0 + 2.6)))
            it.append(Item(text_sprite(f"swl{i}", nm, lab, NAVY, cx, sy + 84), t0 + 1.6 + i * 0.35, 1.1, t_out=out))
        vy = sy + 200
        it += self.divider("div2", vy, t0 + 2.9, out)
        vt = self.heading("vn_title", "Venue", vy + 70)
        it.append(Item(vt, t0 + 3.4, 1.3, style="lr", feather=70, t_out=out))
        pin = R.Scene._pin(colour=BLUE)
        ps = Sprite("pin", pin, CX - pin.shape[1] / 2, vt.y + vt.h + 22, "content")

        def pin_amb(t):
            k = prog(t, t0 + 4.2, 0.9)
            return {"dy": -60 * (1 - ease_out(k)) + 3.5 * np.sin(2 * np.pi * t / 2.6) * smooth(prog(t, t0 + 5.1, 1.0))}
        it.append(Item(ps, t0 + 4.2, 0.5, rise=0, blur=0, t_out=out, amb=pin_amb))
        venue = text_sprite("vn_name", M.VENUE, make_font("CormorantGaramond-Italic[wght].ttf", 64, 580), NAVY, CX, ps.y + ps.h + 20)
        it.append(Item(venue, t0 + 4.5, 1.2, t_out=out))
        when = self.caps("vn_when", "SATURDAY  ·  28 . 11 . 2026  ·  8PM", venue.y + venue.h + 26, size=28, tracking=0.12)
        it.append(Item(when, t0 + 4.9, 1.1, t_out=out))
        # blocks drop and the ball rolls in under the text
        bl, ba = sp["blocks"], sp["ball"]
        base = when.y + when.h + 330
        # keep the ball where it sat against the tower in the drawing (it hides part of it)
        b2 = Sprite("det_blocks", bl.img, CX - (bl.w + ba.x + ba.w - bl.x - bl.w) / 2, base - bl.h, "content")
        a2 = Sprite("det_ball", ba.img, b2.x + (ba.x - bl.x), b2.y + (ba.y - bl.y), "content")
        it.append(Item(b2, t0 + 5.2, 0.3, rise=0, blur=0, p=1.06, t_out=out, amb=drop_in(t0 + 5.2, 180), anchor=(b2.w / 2, b2.h)))
        it.append(Item(a2, t0 + 5.7, 0.4, rise=0, blur=0, p=1.06, t_out=out, amb=roll_in(t0 + 5.7, 420, ba.w / 2, 2.2)))

    # -- scene 4: closing --------------------------------------------------
    def _closing(self):
        sp, t0, it = self.sp, T_END_IN, self.items
        hd = self.heading("end_title", "See you there!", 420, size=118)
        it.append(Item(hd, t0 + 0.2, 1.8, style="lr", feather=90))
        it += self.divider("div1", hd.y + hd.h + 6, t0 + 1.2, None, f=0.85)
        sub = self.caps("end_sub", "MEGAT ARRASH'S 4TH BIRTHDAY", hd.y + hd.h + 84, size=29, colour=NAVY, tracking=0.2)
        dt = self.serif("end_date", "28 . 11 . 2026", sub.y + sub.h + 14, size=50)
        it.append(Item(sub, t0 + 1.6, 1.1))
        it.append(Item(dt, t0 + 1.9, 1.1))
        it += self.toys(dt.y + dt.h + 150 - sp["boy"].y, t0 + 2.0, None)

    # -- ambience ----------------------------------------------------------
    def _particles(self):
        rng = np.random.default_rng(7)
        n = 40
        self.motes = dict(x=rng.uniform(40, W - 40, n), y=rng.uniform(0, H, n), vy=rng.uniform(9, 22, n),
                          amp=rng.uniform(8, 26, n), per=rng.uniform(4, 9, n), ph=rng.uniform(0, 2 * np.pi, n),
                          r=rng.choice([10, 10, 10, 18], n), tw=rng.uniform(2.0, 4.5, n), start=rng.uniform(0.4, 3.2, n))
        busy = np.zeros((H, W), np.uint8)
        for k, s in self.sp.items():
            if s.kind == "sparkle" or k.startswith("cloud") or k in ("car_top", "rocket"):
                x0, y0 = int(s.x), int(s.y)
                busy[max(y0, 0):y0 + s.h, max(x0, 0):x0 + s.w] = 1
        busy = np.maximum(busy, (self.frame.img[..., 3] > 10).astype(np.uint8))
        busy = cv2.dilate(busy, np.ones((41, 41), np.uint8))
        cands = []
        while len(cands) < 40:
            x = rng.choice([rng.uniform(70, 215), rng.uniform(865, 1010)])
            y = rng.uniform(240, H - 280)
            if not busy[int(y), int(x)]:
                cands.append((x, y))
        times = np.arange(3.0, T_GATHER + 1.0, 0.55)
        times = times + rng.uniform(-0.2, 0.2, len(times))
        self.pops = [(tt, cands[i % len(cands)], rng.uniform(0.6, 1.0), rng.uniform(-0.4, 0.4), i % 3 == 0) for i, tt in enumerate(times)]
        # shooting stars across the sky
        self.shooters = [(6.6, 140, 250, 1), (12.0, 980, 560, -1), (17.0, 120, 820, 1), (23.6, 960, 240, -1),
                         (31.8, 120, 260, 1), (38.4, 980, 900, -1)]
        streak = np.zeros((14, 220, 4), np.float32)
        xs = np.linspace(0, 1, 220, dtype=np.float32)
        prof = np.exp(-((np.arange(14) - 6.5) / 2.2) ** 2)[:, None] * (xs ** 2.2)[None, :]
        streak[..., :3] = prof[..., None] * np.array([240, 206, 140], np.float32)
        streak[..., 3] = prof * 255
        self.streak = streak
        self.sweeps = []
        for ts in (T_MAIN_OUT + 0.2, T_CAL_OUT + 0.2, T_DET_OUT + 0.2):
            for j in range(16):
                self.sweeps.append((ts + j * 0.07 + rng.uniform(0, 0.1), rng.uniform(180, 900), rng.uniform(300, 1600),
                                    rng.uniform(0.5, 1.0), j % 2 == 0))
        m = 64
        tgt, src = [], []
        for i in range(m):
            if i < 44:
                x, y = M.frame_point(rng.uniform(0.0, 1.0), 1 if i % 2 else -1)
                x += rng.normal(0, 24) * (1 if x > CX else -1) * 0.6
                y += rng.normal(0, 22)
            else:
                ang = rng.uniform(0, 2 * np.pi)
                x, y = CX + np.cos(ang) * rng.uniform(330, 430), 520 + np.sin(ang) * rng.uniform(110, 170)
            tgt.append((x, y))
            ang = rng.uniform(0, 2 * np.pi)
            src.append((CX + np.cos(ang) * rng.uniform(250, 900), CY + np.sin(ang) * rng.uniform(400, 1300)))
        self.gather = dict(src=np.array(src), tgt=np.array(tgt), t0=rng.uniform(T_GATHER, T_GATHER + 1.8, m),
                           bend=rng.normal(0, 160, (m, 2)), size=rng.choice([0, 1, 1, 2], m),
                           ph=rng.uniform(0, 2 * np.pi, m), blue=rng.random(m) < 0.4)

    def _shadow(self):
        pad = 120
        a = np.zeros((H + 2 * pad, W + 2 * pad), np.float32)
        a[pad:pad + H, pad:pad + W] = 1.0
        a = cv2.GaussianBlur(a, (0, 0), 34) * 0.3
        self.shadow = (np.dstack([a[..., None] * np.array([90, 104, 130], np.float32), a * 255.0]).astype(np.float32), -pad, -pad + 22)

    def _vignette(self):
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - CX) / CX) ** 2 * 0.9 + ((yy - CY) / CY) ** 2)
        self.vig = (1.0 - 0.055 * np.clip(r - 0.55, 0, None) ** 1.6).astype(np.float32)[..., None]
        self.light = np.exp(-(((xx - CX) / 520) ** 2 + ((yy - 300) / 700) ** 2)).astype(np.float32)[..., None]


SC = None


def frame(t):
    S = SC
    sp = S.sp
    dst = np.empty((H, W, 4), np.float32)
    dst[...] = np.concatenate([BACKDROP, [255.0]])[None, None, :]
    z, _, _ = R.camera(t)
    if z < 0.999:
        sh, ox, oy = S.shadow
        draw(dst, sh, cam_matrix(t, 1.0) @ translate(ox, oy), opacity=smooth((1 - z) / 0.12))
    draw(dst, S.paper, cam_matrix(t, 1.0))

    # frame draws itself from the top centre
    dk = ease_io(prog(t, 1.4, 3.4))
    if dk > 0:
        img = S.frame.img
        if dk < 1:
            m = np.clip((dk * 1.06 - S.tparam) / 0.05, 0, 1)
            img = img * (m * m * (3 - 2 * m))[..., None]
        draw(dst, img, cam_matrix(t, 0.96))
        if dk < 1:
            for side in (-1, 1):
                x, y = M.frame_point(min(dk * 1.06 - 0.02, 1.0), side)
                fade = smooth(prog(t, 1.4, 0.4)) * (1 - smooth(prog(t, 4.5, 0.4)))
                put_at(dst, t, S.blueglow[30], x, y, p=0.96, opacity=0.9 * fade)
                put_at(dst, t, S.star_mid, x, y, p=0.96, opacity=fade, rot=t * 2.0)

    # drawn stars: twinkle in first, then keep twinkling
    stars = [k for k in sp if sp[k].kind == "sparkle"]
    for i, k in enumerate(stars):
        s = sp[k]
        a = ease_out(prog(t, 0.6 + (i * 0.37) % 2.6, 0.9))
        if a <= 0:
            continue
        vis = 1.0
        if i in M.MAIN_ONLY_STARS:
            vis = (1 - ease_io(prog(t, T_MAIN_OUT, 0.8))) + ease_io(prog(t, T_END_IN + 0.6, 1.0))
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
    S.rocket_draw(dst, t)

    # shooting stars
    for (ts, x0, y0, d) in S.shooters:
        k = prog(t, ts, 1.1)
        if 0 < k < 1:
            e = ease_io(k)
            x, y = x0 + d * 760 * e, y0 + 300 * e
            ang = np.arctan2(300, d * 760)
            op = np.sin(np.pi * k)
            st = S.streak
            Mx = cam_matrix(t, 1.15) @ translate(x, y) @ affine(1, 1, ang, 0, 0, 0, 0) @ translate(-st.shape[1], -st.shape[0] / 2)
            draw(dst, st, Mx, op * 0.9)
            put_at(dst, t, S.glow[18], x, y, p=1.15, opacity=op * 0.8)
            put_at(dst, t, S.star_mid, x, y, p=1.15, opacity=op, rot=t * 4)

    for (ts, x, y, sc, blue) in S.sweeps:
        k = prog(t, ts, 1.3)
        if 0 < k < 1:
            e = np.sin(np.pi * k)
            put_at(dst, t, (S.blueglow if blue else S.glow)[18], x, y - 60 * k, p=1.1, opacity=0.5 * e)
            put_at(dst, t, S.star_blue if blue else S.star_mid, x, y - 60 * k, p=1.1, opacity=e, scale=sc * (0.3 + 0.7 * e), rot=k)

    m = S.motes
    fade_all = 1.0 - smooth(prog(t, DURATION - 2.0, 1.2))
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

    for (tt, (x, y), sc, rot, blue) in S.pops:
        k = prog(t, tt, 1.5)
        if 0 < k < 1:
            e = np.sin(np.pi * k)
            put_at(dst, t, (S.blueglow if blue else S.glow)[18], x, y, p=1.1, opacity=0.6 * e)
            put_at(dst, t, S.star_blue if blue else S.star_mid, x, y, p=1.1, opacity=e, scale=sc * (0.3 + 0.7 * e), rot=rot + k * 0.8)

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
        gl = S.blueglow if G["blue"][i] else S.glow
        put_at(dst, t, gl[18 if G["size"][i] < 2 else 30], *pos, opacity=op * (0.45 + 0.35 * arrive * tw))
        star = S.star_blue if G["blue"][i] else [S.star_small, S.star_small, S.star_mid][G["size"][i]]
        put_at(dst, t, star, *pos, opacity=op * (0.7 + 0.3 * tw), scale=0.7 + 0.35 * arrive * tw, rot=t * 0.8 + G["ph"][i])

    out = dst[..., :3]
    out *= S.vig
    warm = 0.5 + 0.5 * np.sin(2 * np.pi * t / 12.0)
    out += S.light * np.array([1.6, 1.4, 0.8], np.float32) * (0.6 + 0.4 * warm)
    bloom = smooth(prog(t, DURATION - 3.1, 1.6))
    if bloom > 0:
        out += S.light * np.array([12.0, 12.0, 12.0], np.float32) * bloom
        out[...] = out * (1 - 0.35 * bloom) + np.array([252, 250, 246], np.float32) * 0.35 * bloom
    fo = smooth(prog(t, DURATION - 1.8, 1.5))
    if fo > 0:
        out[...] = out * (1 - fo) + CREAM * fo
    intro = smooth(prog(t, 0.0, 1.4))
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
    ap.add_argument("--pages", action="store_true", help="save the calendar and details pages as PNGs")
    ap.add_argument("--out", type=str, default=os.path.join(L.ROOT, "output", "megat", "invitation_video.mp4"))
    ap.add_argument("--music", type=str, default=os.path.join(L.ASSETS, "music.m4a"))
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
            for nm, ts in (("page_save_the_date.png", T_CAL_OUT - 0.3), ("page_dress_code_venue.png", T_DET_OUT - 0.3)):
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
