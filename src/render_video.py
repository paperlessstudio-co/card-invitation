"""Render the animated 9:16 invitation video (multi-scene).

  python3 src/render_video.py [--fps 60] [--still t1,t2,..]

The ribbon frame stays on screen the whole time; the content inside it
changes scene by scene with soft staggered fades (no cuts):

  0.0 - 5.2   Intro     warm cream, sparkles twinkle in, ribbons draw themselves
  4.6 - 19.2  Main      the invitation exactly as designed, revealed piece by piece
  19.2 - 28.4 Calendar  "Save the Date" November 2026, the 28th gets circled
  28.4 - 36.8 Details   Dress code colour swatches + venue
  36.8 - 46.5 Closing   "See you there!", sparkles gather, zoom out, glow-out
"""
import os
import sys
import argparse
import subprocess
import multiprocessing as mp
import numpy as np
import cv2
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import layers as L  # noqa: E402
from layers import Sprite, make_font, scaled, text_sprite  # noqa: E402
from compose import affine, translate, draw, to_uint8  # noqa: E402

W, H = L.W, L.H
CX, CY = W / 2.0, H / 2.0
DURATION = 46.5
BACKDROP = np.array([240, 222, 212], np.float32)
CREAM = L.PAPER
ROSE, BROWN, GOLD = L.ROSE, L.BROWN, L.GOLD
ROSE_HI = (214, 112, 118)
MAIN_DY = 100  # centre the original layout inside the taller frame
END_CROWN_Y = 560

# scene windows: (content in, content out)
T_MAIN_OUT = 18.3
T_CAL_IN, T_CAL_OUT = 19.1, 27.4
T_DET_IN, T_DET_OUT = 28.3, 35.8
T_END_IN = 36.8
T_GATHER = 39.8
T_ZOOM = 41.4


# ----------------------------------------------------------------- easing ---
def clamp01(x):
    return float(min(max(x, 0.0), 1.0))


def prog(t, t0, dur):
    return clamp01((t - t0) / dur)


def smooth(x):
    x = clamp01(x)
    return x * x * (3 - 2 * x)


def ease_out(x):
    x = clamp01(x)
    return 1 - (1 - x) ** 3


def ease_io(x):
    x = clamp01(x)
    return 0.5 - 0.5 * np.cos(np.pi * x)


# ----------------------------------------------------------------- camera ---
CAM_KEYS = [  # (time, zoom, focus_x, focus_y), cosine-eased between keys
    (0.0, 1.09, 540, 960),
    (5.0, 1.00, 540, 960),
    (5.6, 1.00, 540, 960),
    (9.4, 1.11, 556, 900),
    (13.2, 1.10, 528, 1050),
    (16.8, 1.03, 540, 990),
    (18.8, 1.00, 540, 960),
    (19.4, 1.00, 540, 960),
    (27.0, 1.045, 540, 935),
    (28.6, 1.00, 540, 960),
    (35.6, 1.045, 540, 935),
    (37.2, 1.00, 540, 960),
    (T_ZOOM, 1.03, 540, 960),
    (T_ZOOM + 2.8, 0.865, 540, 960),
    (DURATION, 0.85, 540, 960),
]


def camera(t):
    for (t0, z0, x0, y0), (t1, z1, x1, y1) in zip(CAM_KEYS, CAM_KEYS[1:]):
        if t <= t1:
            k = ease_io((t - t0) / (t1 - t0))
            z, fx, fy = z0 + (z1 - z0) * k, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k
            break
    else:
        _, z, fx, fy = CAM_KEYS[-1]
    z *= 1.0 + 0.004 * np.sin(2 * np.pi * t / 9.0)
    fx += 4.0 * np.sin(2 * np.pi * t / 11.0)
    if z >= 1.0:
        hw, hh = CX / z, CY / z
        fx = min(max(fx, hw), W - hw)
        fy = min(max(fy, hh), H - hh)
    return z, fx, fy


def parallax_strength(t):
    return 1.0 - smooth(prog(t, T_ZOOM - 0.4, 2.0))


def cam_matrix(t, p):
    z, fx, fy = camera(t)
    pe = 1.0 + (p - 1.0) * parallax_strength(t)
    zl = 1.0 + (z - 1.0) * pe
    flx = CX + (fx - CX) * pe
    fly = CY + (fy - CY) * pe
    return np.array([[zl, 0, CX - zl * flx], [0, zl, CY - zl * fly], [0, 0, 1]], np.float64)


# ------------------------------------------------------------ primitives ---
def blurred(img, sigma):
    if sigma < 0.35:
        return img
    return cv2.GaussianBlur(img, (0, 0), sigma)


def wipe(img, k, mode, feather=70.0):
    h, w = img.shape[:2]
    x = np.arange(w, dtype=np.float32)
    if mode == "lr":
        pos = -feather + k * (w + 2 * feather)
        m = np.clip((pos - x) / feather, 0, 1)
    elif mode == "rl":
        pos = -feather + k * (w + 2 * feather)
        m = np.clip((pos - (w - 1 - x)) / feather, 0, 1)
    else:  # centre outwards
        d = np.abs(x - w / 2.0)
        r = -feather + k * (w / 2.0 + 2 * feather)
        m = np.clip((r - d) / feather, 0, 1)
    m = m * m * (3 - 2 * m)
    return img * m[None, :, None]


def shimmer(img, k, strength=0.38, width=120.0):
    if k <= 0 or k >= 1:
        return img
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    pos = -width * 2 + k * (w + h * 0.5 + width * 4)
    band = np.exp(-((xx + yy * 0.5 - pos) / width) ** 2) * strength
    out = img.copy()
    a = out[..., 3:4] / 255.0
    out[..., :3] += band[..., None] * (a * 255.0 - out[..., :3])
    return out


def put(dst, t, s, p=1.0, img=None, opacity=1.0, dx=0.0, dy=0.0, sx=1.0, sy=None, rot=0.0, anchor=None):
    img = s.img if img is None else img
    ax, ay = (s.w / 2.0, s.h / 2.0) if anchor is None else anchor
    M = cam_matrix(t, p) @ translate(s.x, s.y) @ affine(sx, sy, rot, dx, dy, ax, ay)
    draw(dst, img, M, opacity)


def put_at(dst, t, img, x, y, p=1.0, opacity=1.0, scale=1.0, rot=0.0):
    h, w = img.shape[:2]
    M = cam_matrix(t, p) @ translate(x - w / 2.0, y - h / 2.0) @ affine(scale, None, rot, 0, 0, w / 2.0, h / 2.0)
    draw(dst, img, M, opacity)


def shifted(s, dx=0.0, dy=0.0, name=None):
    return Sprite(name or s.name, s.img, s.x + dx, s.y + dy, s.kind)


# ------------------------------------------------------------------ items ---
class Item:
    """One animated element: how it enters, idles and leaves."""

    def __init__(self, s, t_in, dur=1.1, style="rise", t_out=None, out_dur=0.9, p=1.0,
                 rise=14.0, blur=3.0, scale_from=1.0, amb=None, extra=None, anchor=None, feather=70.0):
        self.s, self.t_in, self.dur, self.style = s, t_in, dur, style
        self.t_out, self.out_dur, self.p = t_out, out_dur, p
        self.rise, self.blur, self.scale_from = rise, blur, scale_from
        self.amb, self.extra, self.anchor, self.feather = amb, extra, anchor, feather

    def out_k(self, t):
        if self.t_out is None:
            return 0.0
        stagger = 0.55 * (self.s.y / H)  # top leaves first
        return prog(t, self.t_out + stagger, self.out_dur)

    def render(self, dst, t):
        k = prog(t, self.t_in, self.dur)
        ko = self.out_k(t)
        if k <= 0 or ko >= 1:
            return
        e = ease_out(k)
        img = self.s.img
        op, dy, blur, sc = 1.0, 0.0, 0.0, 1.0
        if self.style in ("lr", "rl", "center"):
            kk = ease_io(k)
            if kk < 1:
                img = wipe(img, kk, self.style, self.feather)
        else:
            op = smooth(k * 1.15)
            dy = self.rise * (1 - e)
            blur = self.blur * (1 - e)
            sc = self.scale_from + (1 - self.scale_from) * e
        a = self.amb(t) if self.amb else {}
        img = a.pop("img_fn", lambda im: im)(img)
        if ko > 0:
            eo = ease_io(ko)
            op *= 1 - eo
            dy -= 22 * eo
            blur += 3.5 * eo
        if blur > 0.35:
            img = blurred(img, blur)
        put(dst, t, self.s, self.p, img=img, opacity=op * a.pop("opacity", 1.0),
            dy=dy + a.pop("dy", 0.0), dx=a.pop("dx", 0.0), sx=sc * a.pop("sx", 1.0),
            sy=None if "sy" not in a else sc * a.pop("sy"), rot=a.pop("rot", 0.0), anchor=self.anchor)
        if self.extra:
            self.extra(dst, t, k, op)


def sway(period, amp, phase=0.0, start=0.0):
    def f(t):
        return {"rot": amp * np.sin(2 * np.pi * t / period + phase) * smooth(prog(t, start, 1.0))}
    return f


def bob(period, amp, phase=0.0, start=0.0, rot=0.0):
    def f(t):
        w = smooth(prog(t, start, 1.0))
        return {"dy": amp * np.sin(2 * np.pi * t / period + phase) * w,
                "rot": rot * np.sin(2 * np.pi * t / (period * 1.2) + phase) * w}
    return f


# ------------------------------------------------------------ scene data ---
class Scene:
    def __init__(self):
        self.sp = L.build()
        self.paper = L.paper(texture=0.6)
        self.tparam, _ = L.border_param()
        self.border = self.sp.pop("border")
        self._sway_fields()
        self.star_big = L.star_sprite(16)
        self.star_mid = L.star_sprite(11)
        self.star_small = L.star_sprite(7)
        self.glow = {r: self._glow(r) for r in (10, 18, 30, 46)}
        self.mote = {r: self._glow(r * 0.8, col=(255, 236, 204), strength=0.42) for r in (10, 18)}
        self.items = []
        self._main()
        self._calendar()
        self._details()
        self._closing()
        self._particles()
        self._shadow()
        self._vignette()

    # -- helpers --
    @staticmethod
    def _glow(r, col=(246, 208, 150), strength=0.55):
        n = int(r * 6) | 1
        yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) - n // 2
        g = np.exp(-(xx ** 2 + yy ** 2) / (2 * r * r)) * strength
        return np.dstack([g[..., None] * np.array(col, np.float32), g * 255.0]).astype(np.float32)

    def flame_extra(self, flames, start):
        def f(dst, t, k, op):
            for i, fl in enumerate(flames):
                kf = ease_out(prog(t, start + 0.22 * i, 0.7))
                if kf <= 0:
                    continue
                n1 = np.sin(t * 11.0 + i * 2.1) * 0.6 + np.sin(t * 17.3 + i) * 0.4
                n2 = np.sin(t * 7.7 + i * 1.3)
                sy = (0.25 + 0.75 * kf) * (1 + 0.07 * n1)
                sx = (0.6 + 0.4 * kf) * (1 + 0.04 * n2)
                o = op * smooth(kf * 1.5)
                put(dst, t, fl, p=1.06, opacity=o, sx=sx, sy=sy, rot=0.05 * n2, anchor=(fl.w / 2, fl.h - 4))
                put_at(dst, t, self.glow[18], fl.center[0], fl.center[1] - 4, p=1.06, opacity=o * kf * (0.55 + 0.15 * n1))
        return f

    def illustration(self, f, ox, oy, t0, t_out, flame_start):
        """Girl, cake (+flames) and bear, scaled by f and moved so that the
        group's original top-left (137, 856) lands on (ox, oy)."""
        sp = self.sp
        gx, gy = 137.0, 856.0

        def place(s):
            return scaled(s, f, ox + (s.x - gx) * f, oy + (s.y - gy) * f) if f != 1 else shifted(s, ox - gx, oy - gy)
        girl, cake, bear = place(sp["girl"]), place(sp["cake"]), place(sp["bear"])
        flames = [place(sp[f"flame{i}"]) for i in range(3)]

        def breath(t):
            return {"sy": 1 + 0.005 * np.sin(2 * np.pi * t / 3.8) * smooth(prog(t, t0 + 1.4, 1.0))}
        items = [
            Item(girl, t0, 1.7, rise=26, blur=4, p=1.06, t_out=t_out, amb=breath, anchor=(girl.w / 2, girl.h)),
            Item(cake, t0 + 0.4, 1.6, rise=24, blur=4, p=1.06, t_out=t_out, extra=self.flame_extra(flames, flame_start)),
            Item(bear, t0 + 0.8, 1.6, rise=24, blur=4, p=1.06, t_out=t_out,
                 amb=sway(4.4, 0.016, start=t0 + 2.2), anchor=(bear.w * 0.5, bear.h - 6)),
        ]
        return items

    def heading(self, name, text, top, size=104):
        f = make_font("GreatVibes-Regular.ttf", size)
        return text_sprite(name, text, f, ROSE_HI, CX, top, stroke=1.1, colour2=(186, 80, 90))

    # -- scene 1: the invitation as designed --------------------------------
    def _main(self):
        sp, out = self.sp, T_MAIN_OUT
        S = {k: shifted(v, 0, MAIN_DY) for k, v in sp.items()}
        it = self.items
        it.append(Item(S["invited"], 4.6, 1.3, t_out=out))
        crown = S["crown"]

        def crown_extra(dst, t, k, op):
            c = crown.center
            for ox, oy, tt in [(-40, -38, 6.0), (2, -50, 12.2), (44, -38, 16.4)]:
                kk = prog(t, tt, 1.0)
                if 0 < kk < 1:
                    put_at(dst, t, self.star_small, c[0] + ox, c[1] + oy, opacity=op * np.sin(np.pi * kk),
                           scale=0.4 + 0.9 * np.sin(np.pi * kk), rot=kk)
        it.append(Item(crown, 5.2, 1.1, rise=10, scale_from=0.86, t_out=out, amb=bob(3.6, 2.0, start=6.2), extra=crown_extra))
        name = S["name"]

        def name_amb(t):
            return {"img_fn": lambda im: shimmer(im, prog(t, 8.6, 1.6)) if t > 8.2 else im}

        def name_extra(dst, t, k, op):
            kn = ease_io(k)
            if 0 < kn < 1:
                x = name.x - 30 + kn * (name.w + 60)
                y = name.y + name.h * (0.55 - 0.15 * np.sin(kn * 18))
                put_at(dst, t, self.glow[30], x, y, opacity=0.8 * np.sin(np.pi * kn) ** 0.5)
                put_at(dst, t, self.star_mid, x, y, opacity=np.sin(np.pi * kn) ** 0.5, rot=t * 2.5)
        it.append(Item(name, 5.8, 2.3, style="lr", feather=90, t_out=out, amb=name_amb, extra=name_extra))
        it.append(Item(S["flourish"], 7.6, 1.3, style="center", feather=60, t_out=out))
        fb = S["flourish_bow"]
        it.append(Item(fb, 7.9, 1.0, rise=0, scale_from=0.7, blur=2, t_out=out, amb=sway(4.0, 0.04, start=8.9), anchor=(fb.w / 2, 18)))
        it.append(Item(S["turns"], 8.7, 1.1, t_out=out))
        it.append(Item(S["three"], 9.2, 1.4, rise=8, scale_from=0.9, blur=4, t_out=out, amb=bob(4.2, 2.5, 1.0, start=10.4)))
        it.append(Item(S["dashes"], 10.1, 0.7, rise=10, blur=0, t_out=out, amb=bob(4.2, 2.5, 1.0, start=10.4)))
        for j, (k, t0) in enumerate([("heart_l", 10.0), ("heart_r", 10.35)]):
            it.append(Item(S[k], t0, 1.1, rise=18, p=1.03, scale_from=0.7, t_out=out,
                           amb=bob(3.4, 4.0, j * 2.0, start=t0 + 1.0, rot=0.06)))
        it += self.illustration(1.0, 137, 856 + MAIN_DY, 10.6, out, 12.6)
        db = S["divider_bow"]
        it.append(Item(db, 13.6, 1.0, rise=0, scale_from=0.7, blur=2, t_out=out, amb=sway(3.9, 0.05, start=14.6), anchor=(db.w / 2, 22)))
        it.append(Item(S["divider_l"], 13.8, 1.2, style="rl", feather=60, t_out=out))
        it.append(Item(S["divider_r"], 13.8, 1.2, style="lr", feather=60, t_out=out))
        it.append(Item(S["date"], 14.4, 1.2, t_out=out))
        it.append(Item(S["time"], 14.9, 1.2, t_out=out))
        # the drawn sparkles near the crown belong to this layout
        self.main_sparkles = {"sparkle2", "sparkle3", "sparkle5", "sparkle6"}
        self.main_sparkle_sprites = {k: S[k] for k in self.main_sparkles}

    # -- scene 2: save the date calendar ------------------------------------
    def _calendar(self):
        sp, t0, out = self.sp, T_CAL_IN, T_CAL_OUT
        it = self.items
        title = self.heading("cal_title", "Save the Date", 262)
        it.append(Item(title, t0, 1.6, style="lr", feather=80, t_out=out))
        fl = scaled(sp["flourish"], 0.78, 0, 0)
        fl.x, fl.y = CX - fl.w / 2, title.y + title.h + 10
        fbw = scaled(sp["flourish_bow"], 0.78, 0, 0)
        fbw.x, fbw.y = CX - fbw.w / 2, fl.y + fl.h / 2 - fbw.h * 0.62
        it.append(Item(fl, t0 + 0.9, 1.2, style="center", feather=50, t_out=out))
        it.append(Item(fbw, t0 + 1.1, 1.0, rise=0, scale_from=0.7, blur=2, t_out=out,
                       amb=sway(4.0, 0.04, start=t0 + 2.0), anchor=(fbw.w / 2, 14)))
        caps = make_font("CormorantGaramond[wght].ttf", 46, 600)
        month = text_sprite("cal_month", "NOVEMBER", caps, BROWN, CX, fl.y + fl.h + 30, tracking=0.32)
        year = text_sprite("cal_year", "2026", make_font("CormorantGaramond[wght].ttf", 32, 600), ROSE, CX,
                           month.y + month.h + 10, tracking=0.3)
        it.append(Item(month, t0 + 1.3, 1.1, t_out=out))
        it.append(Item(year, t0 + 1.5, 1.1, t_out=out))
        colw, rowh = 88, 80
        hy = year.y + year.h + 40
        wk = make_font("CormorantGaramond[wght].ttf", 27, 700)
        for c, ch in enumerate("SMTWTFS"):
            s = text_sprite(f"wk{c}", ch, wk, ROSE, CX + (c - 3) * colw, hy)
            it.append(Item(s, t0 + 1.8 + c * 0.05, 0.8, rise=10, blur=2, t_out=out))
        line = np.zeros((6, 620, 4), np.float32)
        ramp = np.clip(np.minimum(np.arange(620), 619 - np.arange(620)) / 60.0, 0, 1) * 0.7
        line[2:4, :, 3] = ramp * 255
        line[2:4, :, :3] = ramp[:, None] * np.array(GOLD, np.float32)
        it.append(Item(Sprite("cal_line", line, CX - 310, hy + 44, "content"), t0 + 2.0, 1.2, style="center", feather=80, t_out=out))
        num = make_font("CormorantGaramond[wght].ttf", 42, 500)
        gy0 = hy + 70
        self.cal_target = None
        for d in range(1, 31):
            idx = d - 1  # 1 Nov 2026 is a Sunday
            r, c = idx // 7, idx % 7
            cx, cy = CX + (c - 3) * colw, gy0 + r * rowh + rowh / 2
            s = text_sprite(f"d{d}", str(d), num, BROWN, cx, 0)
            s.y = cy - s.h / 2
            it.append(Item(s, t0 + 2.2 + r * 0.16 + c * 0.05, 0.8, rise=12, blur=2, t_out=out))
            if d == 28:
                self.cal_target = (cx, cy)
        # hand-drawn circle around the 28th + a little heart
        tc = t0 + 4.1
        self.items.append(_CircleItem(self, self.cal_target, tc, out))
        hr = scaled(sp["heart_r"], 0.75, self.cal_target[0] + 30, self.cal_target[1] - 66, name="cal_heart")
        it.append(Item(hr, tc + 1.0, 0.9, rise=10, scale_from=0.4, blur=0, t_out=out, amb=bob(3.0, 3.0, rot=0.08, start=tc + 1.9)))
        # date line under the grid
        by = gy0 + 5 * rowh + 40
        dbw = shifted(sp["divider_bow"], 0, 0)
        dbw.y = by
        dl, dr = shifted(sp["divider_l"]), shifted(sp["divider_r"])
        dl.y = dr.y = by + 27
        it.append(Item(dbw, t0 + 4.4, 1.0, rise=0, scale_from=0.7, blur=2, t_out=out,
                       amb=sway(3.9, 0.05, start=t0 + 5.4), anchor=(dbw.w / 2, 22)))
        it.append(Item(dl, t0 + 4.5, 1.2, style="rl", feather=60, t_out=out))
        it.append(Item(dr, t0 + 4.5, 1.2, style="lr", feather=60, t_out=out))
        sat = text_sprite("cal_sat", "SATURDAY", make_font("CormorantGaramond[wght].ttf", 30, 650), ROSE, CX, by + 80, tracking=0.3)
        ital = make_font("CormorantGaramond-Italic[wght].ttf", 56, 560)
        dt = text_sprite("cal_date", "28 November 2026", ital, BROWN, CX, sat.y + sat.h + 14)
        tm = text_sprite("cal_time", "8pm – 11pm", make_font("CormorantGaramond-Italic[wght].ttf", 48, 560), BROWN, CX, dt.y + dt.h + 14)
        it.append(Item(sat, t0 + 4.9, 1.1, t_out=out))
        it.append(Item(dt, t0 + 5.2, 1.2, t_out=out))
        it.append(Item(tm, t0 + 5.6, 1.2, t_out=out))
        bear = scaled(sp["bear"], 0.95, 0, 0, name="cal_bear")
        bear.x, bear.y = CX - bear.w / 2, tm.y + tm.h + 70
        it.append(Item(bear, t0 + 6.0, 1.4, rise=22, blur=3, p=1.06, t_out=out,
                       amb=sway(4.4, 0.02, start=t0 + 7.2), anchor=(bear.w * 0.5, bear.h - 6)))

    # -- scene 3: dress code + venue ----------------------------------------
    def _details(self):
        sp, t0, out = self.sp, T_DET_IN, T_DET_OUT
        it = self.items
        title = self.heading("dc_title", "Dress Code", 262)
        it.append(Item(title, t0, 1.5, style="lr", feather=80, t_out=out))
        fl = scaled(sp["flourish"], 0.7, 0, 0)
        fl.x, fl.y = CX - fl.w / 2, title.y + title.h + 8
        it.append(Item(fl, t0 + 0.8, 1.1, style="center", feather=50, t_out=out))
        fbw = scaled(sp["flourish_bow"], 0.7, 0, 0, name="dc_bow")
        fbw.x, fbw.y = CX - fbw.w / 2, fl.y + fl.h / 2 - fbw.h * 0.62
        it.append(Item(fbw, t0 + 1.0, 1.0, rise=0, scale_from=0.7, blur=2, t_out=out,
                       amb=sway(4.0, 0.04, start=t0 + 2.0), anchor=(fbw.w / 2, 13)))
        lab = make_font("CormorantGaramond-Italic[wght].ttf", 40, 600)
        sy = fl.y + fl.h + 120
        for i, (nm, col) in enumerate([("Nude", (224, 184, 160)), ("Champagne", (240, 218, 182)), ("White", (255, 253, 250))]):
            cx = CX + (i - 1) * 230
            sw = self._swatch(col)
            s = Sprite(f"sw{i}", sw, cx - sw.shape[1] / 2, sy - sw.shape[0] / 2, "content")
            it.append(Item(s, t0 + 1.3 + i * 0.35, 1.1, rise=16, scale_from=0.55, blur=2, t_out=out,
                           amb=bob(3.6, 3.0, i * 1.7, start=t0 + 2.6)))
            ls = text_sprite(f"swl{i}", nm, lab, BROWN, cx, sy + 84)
            it.append(Item(ls, t0 + 1.6 + i * 0.35, 1.1, t_out=out))
        vy = sy + 210
        dbw = shifted(sp["divider_bow"], 0, 0)
        dbw.y = vy
        dl, dr = shifted(sp["divider_l"]), shifted(sp["divider_r"])
        dl.y = dr.y = vy + 27
        it.append(Item(dbw, t0 + 2.9, 1.0, rise=0, scale_from=0.7, blur=2, t_out=out,
                       amb=sway(3.9, 0.05, start=t0 + 3.9), anchor=(dbw.w / 2, 22)))
        it.append(Item(dl, t0 + 3.0, 1.2, style="rl", feather=60, t_out=out))
        it.append(Item(dr, t0 + 3.0, 1.2, style="lr", feather=60, t_out=out))
        vt = self.heading("vn_title", "Venue", vy + 90)
        it.append(Item(vt, t0 + 3.4, 1.3, style="lr", feather=70, t_out=out))
        pin = self._pin()
        ps = Sprite("pin", pin, CX - pin.shape[1] / 2, vt.y + vt.h + 22, "content")
        it.append(Item(ps, t0 + 4.2, 0.9, rise=24, scale_from=0.6, blur=0, t_out=out, amb=bob(2.6, 3.5, start=t0 + 5.1)))
        venue = text_sprite("vn_name", L.VENUE, make_font("CormorantGaramond-Italic[wght].ttf", 64, 580), BROWN, CX, ps.y + ps.h + 20)
        it.append(Item(venue, t0 + 4.5, 1.2, t_out=out))
        when = text_sprite("vn_when", "SATURDAY  ·  28 . 11 . 2026  ·  8PM", make_font("CormorantGaramond[wght].ttf", 28, 650),
                           ROSE, CX, venue.y + venue.h + 26, tracking=0.12)
        it.append(Item(when, t0 + 4.9, 1.1, t_out=out))
        # cake with candles at the bottom
        it += self.illustration_cake(0.92, venue.y + venue.h + 110, t0 + 5.1, out)

    def illustration_cake(self, f, top, t0, out):
        sp = self.sp
        cake = sp["cake"]
        ox, oy = CX - cake.w * f / 2, top + 50 * f

        def place(s):
            return scaled(s, f, ox + (s.x - cake.x) * f, oy + (s.y - cake.y) * f)
        c = place(cake)
        flames = [place(sp[f"flame{i}"]) for i in range(3)]
        hl = scaled(sp["heart_l"], 0.8, c.x - 110, c.y + 40, name="det_hl")
        hr = scaled(sp["heart_r"], 0.9, c.x + c.w + 50, c.y + 10, name="det_hr")
        return [Item(c, t0, 1.5, rise=22, blur=3, p=1.06, t_out=out, extra=self.flame_extra(flames, t0 + 1.0)),
                Item(hl, t0 + 0.6, 1.0, rise=16, scale_from=0.6, p=1.03, t_out=out, amb=bob(3.4, 4.0, start=t0 + 1.6, rot=0.06)),
                Item(hr, t0 + 0.8, 1.0, rise=16, scale_from=0.6, p=1.03, t_out=out, amb=bob(3.1, 4.0, 2, start=t0 + 1.8, rot=0.06))]

    @staticmethod
    def _swatch(col, r=62, ss=4, edge=(196, 150, 135)):
        n = (r + 16) * 2
        N = n * ss
        yy, xx = (np.mgrid[0:N, 0:N].astype(np.float32) + 0.5) / ss - n / 2
        rng = np.random.default_rng(int(sum(col)))
        wob = cv2.resize(rng.standard_normal((8, 8)).astype(np.float32), (N, N), interpolation=cv2.INTER_CUBIC)
        rad = np.hypot(xx, yy) + wob * 0.9
        inside = np.clip((r - rad) * 0.6 + 0.5, 0, 1)
        ring = np.clip(1 - np.abs(rad - r + 1.5) / 2.2, 0, 1)
        inside = cv2.resize(inside, (n, n), interpolation=cv2.INTER_AREA)
        ring = cv2.resize(ring, (n, n), interpolation=cv2.INTER_AREA)
        yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) - n / 2
        light = np.clip(1 - np.hypot(xx + r * 0.35, yy + r * 0.4) / (r * 1.5), 0, 1)
        tex = cv2.GaussianBlur(rng.standard_normal((n, n)).astype(np.float32), (0, 0), 1.6) * 5
        c = np.array(col, np.float32)
        colr = c[None, None, :] * (0.95 + 0.05 * (1 - light[..., None])) + light[..., None] * 14 + tex[..., None]
        colr = np.clip(colr, 0, 255)
        edge = np.array(edge, np.float32)
        colr = colr * (1 - ring[..., None] * 0.8) + edge * ring[..., None] * 0.8
        a = np.clip(inside + ring * 0.8, 0, 1)
        # soft contact shadow
        sh = np.exp(-((xx / (r * 0.9)) ** 2 + ((yy - r * 0.95) / (r * 0.18)) ** 2)) * 0.18
        out = np.zeros((n, n, 4), np.float32)
        out[..., :3] = sh[..., None] * np.array([170, 120, 110], np.float32)
        out[..., 3] = sh * 255
        out = out * (1 - a[..., None]) + np.dstack([colr * a[..., None], a * 255])
        return out.astype(np.float32)

    @staticmethod
    def _pin(ss=4, colour=ROSE):
        w, h = 40, 56
        im = Image.new("L", (w * ss, h * ss), 0)
        d = ImageDraw.Draw(im)
        r = 17 * ss
        cx, cy = w * ss / 2, 19 * ss
        d.polygon([(cx - r * 0.82, cy + r * 0.55), (cx + r * 0.82, cy + r * 0.55), (cx, h * ss - 3 * ss)], fill=255)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
        hr = 6.5 * ss
        d.ellipse([cx - hr, cy - hr, cx + hr, cy + hr], fill=0)
        a = np.array(im.resize((w, h), Image.LANCZOS), np.float32) / 255.0
        return np.dstack([a[..., None] * np.array(colour, np.float32), a * 255]).astype(np.float32)

    # -- scene 4: closing ---------------------------------------------------
    def _closing(self):
        sp, t0 = self.sp, T_END_IN
        it = self.items
        crown = shifted(sp["crown"])
        crown.y = END_CROWN_Y
        it.append(Item(crown, t0, 1.1, rise=10, scale_from=0.86, amb=bob(3.6, 2.0, start=t0 + 1.0)))
        hd = self.heading("end_title", "See you there!", crown.y + crown.h + 6, size=118)
        it.append(Item(hd, t0 + 0.4, 1.8, style="lr", feather=90))
        sub = text_sprite("end_sub", "AMARRA SOFEA'S 3RD BIRTHDAY", make_font("CormorantGaramond[wght].ttf", 29, 650), ROSE, CX,
                          hd.y + hd.h + 24, tracking=0.2)
        dt = text_sprite("end_date", "28 . 11 . 2026", make_font("CormorantGaramond-Italic[wght].ttf", 48, 560), BROWN, CX, sub.y + sub.h + 14)
        it.append(Item(sub, t0 + 1.6, 1.1))
        it.append(Item(dt, t0 + 1.9, 1.1))
        it += self.illustration(1.0, 137, dt.y + dt.h + 64, t0 + 2.0, None, t0 + 3.6)

    # -- ambience -----------------------------------------------------------
    def _sway_fields(self):
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        self.bows = [
            (540, 66, 150, 0.016, 4.6, 0.0),
            (137, 106, 130, 0.020, 5.2, 1.3),
            (944, 106, 130, 0.020, 5.0, 2.1),
            (123, 1765, 130, 0.020, 5.4, 0.7),
            (958, 1762, 130, 0.020, 4.9, 2.8),
        ]
        self.ax, self.ay = [], []
        for cx, cy, sg, *_ in self.bows:
            w = np.exp(-((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * sg * sg))
            self.ax.append((-w * (yy - cy)).astype(np.float32))
            self.ay.append((w * (xx - cx)).astype(np.float32))
        side = np.clip((np.abs(xx - CX) - 400) / 60.0, 0, 1)
        vert = np.clip((yy - 200) / 120, 0, 1) * np.clip((1720 - yy) / 120, 0, 1)
        self.side_w = (side * vert).astype(np.float32)
        self.gx, self.gy = xx, yy

    def _particles(self):
        rng = np.random.default_rng(11)
        n = 46
        self.motes = dict(
            x=rng.uniform(40, W - 40, n), y=rng.uniform(0, H, n),
            vy=rng.uniform(9, 22, n), amp=rng.uniform(8, 26, n),
            per=rng.uniform(4, 9, n), ph=rng.uniform(0, 2 * np.pi, n),
            r=rng.choice([10, 10, 10, 18], n), tw=rng.uniform(2.0, 4.5, n),
            start=rng.uniform(0.4, 3.2, n),
        )
        # star pops only in the side margins so they never sit on text
        busy = cv2.dilate((self.border.img[..., 3] > 10).astype(np.uint8), np.ones((51, 51), np.uint8))
        cands = []
        while len(cands) < 40:
            x = rng.choice([rng.uniform(100, 215), rng.uniform(865, 980)])
            y = rng.uniform(220, H - 260)
            if not busy[int(y), int(x)]:
                cands.append((x, y))
        times = np.arange(3.0, T_GATHER + 1.0, 0.55)
        times = times + rng.uniform(-0.2, 0.2, len(times))
        self.pops = [(tt, cands[i % len(cands)], rng.uniform(0.6, 1.0), rng.uniform(-0.4, 0.4)) for i, tt in enumerate(times)]
        # scene-change sparkle sweeps (a little shower of glints)
        self.sweeps = []
        for ts in (T_MAIN_OUT + 0.2, T_CAL_OUT + 0.2, T_DET_OUT + 0.2):
            for j in range(16):
                self.sweeps.append((ts + j * 0.07 + rng.uniform(0, 0.1), rng.uniform(180, 900), rng.uniform(260, 1600),
                                    rng.uniform(0.5, 1.0)))
        m = 64
        tgt, src = [], []
        for i in range(m):
            if i < 44:
                x, y = L.border_point(rng.uniform(0.0, 1.0), 1 if i % 2 else -1)
                x += rng.normal(0, 28) * (1 if x > CX else -1) * 0.6
                y += rng.normal(0, 22)
            else:
                ang = rng.uniform(0, 2 * np.pi)
                x, y = CX + np.cos(ang) * rng.uniform(330, 430), END_CROWN_Y + 190 + np.sin(ang) * rng.uniform(120, 190)
            tgt.append((x, y))
            ang = rng.uniform(0, 2 * np.pi)
            src.append((CX + np.cos(ang) * rng.uniform(250, 900), CY + np.sin(ang) * rng.uniform(400, 1300)))
        self.gather = dict(src=np.array(src), tgt=np.array(tgt), t0=rng.uniform(T_GATHER, T_GATHER + 1.8, m),
                           bend=rng.normal(0, 160, (m, 2)), size=rng.choice([0, 1, 1, 2], m),
                           ph=rng.uniform(0, 2 * np.pi, m))

    def _shadow(self):
        pad = 120
        a = np.zeros((H + 2 * pad, W + 2 * pad), np.float32)
        a[pad:pad + H, pad:pad + W] = 1.0
        a = cv2.GaussianBlur(a, (0, 0), 34) * 0.32
        img = np.dstack([a[..., None] * np.array([150, 100, 90], np.float32), a * 255.0])
        self.shadow = (img.astype(np.float32), -pad, -pad + 22)

    def _vignette(self):
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - CX) / CX) ** 2 * 0.9 + ((yy - CY) / CY) ** 2)
        self.vig = (1.0 - 0.055 * np.clip(r - 0.55, 0, None) ** 1.6).astype(np.float32)[..., None]
        self.light = np.exp(-(((xx - CX) / 520) ** 2 + ((yy - 300) / 700) ** 2)).astype(np.float32)[..., None]


class _CircleItem:
    """Hand-drawn rose circle that draws itself around the 28th."""

    def __init__(self, scene, centre, t0, t_out, colour=ROSE, blush=(244, 196, 198)):
        self.sc, self.c, self.t0, self.t_out, self.colour = scene, centre, t0, t_out, colour
        self.s = Sprite("circle", np.zeros((1, 1, 4), np.float32), centre[0], centre[1], "content")
        th = np.linspace(-0.5, 2 * np.pi + 0.55, 160)
        rx = 44 + 3.0 * np.sin(3 * th + 1.0) + 2.5 * th / (2 * np.pi)
        ry = 37 + 2.5 * np.sin(2 * th + 0.4) + 2.0 * th / (2 * np.pi)
        self.pts = np.stack([np.cos(th - 2.2) * rx, np.sin(th - 2.2) * ry], 1)
        self.size = 130
        yy, xx = np.mgrid[0:self.size, 0:self.size].astype(np.float32) - self.size / 2
        blush_a = np.exp(-((xx / 40) ** 2 + (yy / 34) ** 2) ** 2) * 0.55
        self.blush = np.dstack([blush_a[..., None] * np.array(blush, np.float32), blush_a * 255]).astype(np.float32)
        self.cache = {}

    def stroke(self, k, ss=4):
        q = round(k, 3)
        if q in self.cache:
            return self.cache[q]
        n = self.size * ss
        im = np.zeros((n, n), np.float32)
        m = max(2, int(len(self.pts) * k))
        P = (self.pts[:m] + self.size / 2) * ss
        for i in range(m - 1):
            u = i / (len(self.pts) - 1)
            taper = min(1.0, u / 0.08, (1 - u) / 0.12) if k >= 1 else min(1.0, u / 0.08)
            thick = max(1, int(ss * (1.2 + 2.6 * max(taper, 0.15))))
            cv2.line(im, tuple(np.round(P[i]).astype(int)), tuple(np.round(P[i + 1]).astype(int)), 1.0, thick, cv2.LINE_AA)
        a = cv2.resize(im, (self.size, self.size), interpolation=cv2.INTER_AREA)
        out = np.dstack([a[..., None] * np.array(self.colour, np.float32), a * 255]).astype(np.float32)
        if len(self.cache) < 400:
            self.cache[q] = out
        return out

    def render(self, dst, t):
        k = prog(t, self.t0, 1.2)
        if k <= 0:
            return
        ko = ease_io(prog(t, self.t_out + 0.55 * self.c[1] / H, 0.9))
        if ko >= 1:
            return
        op = 1 - ko
        x, y = self.c
        y -= 22 * ko
        put_at(dst, t, self.blush, x, y, opacity=op * smooth(prog(t, self.t0 - 0.2, 0.8)))
        put_at(dst, t, self.stroke(ease_io(k)), x, y, opacity=op)
        if k < 1:
            j = min(int(len(self.pts) * ease_io(k)), len(self.pts) - 1)
            px, py = self.pts[j]
            put_at(dst, t, self.sc.glow[18], x + px, y + py, opacity=0.8 * op)
            put_at(dst, t, self.sc.star_small, x + px, y + py, opacity=op, rot=t * 3)
        kb = prog(t, self.t0 + 1.1, 1.2)  # sparkle burst when it closes
        if 0 < kb < 1:
            for i in range(8):
                ang = i * np.pi / 4 + 0.3
                rr = 40 + 50 * ease_out(kb)
                put_at(dst, t, self.sc.star_small, x + np.cos(ang) * rr * 1.15, y + np.sin(ang) * rr,
                       opacity=op * np.sin(np.pi * kb), scale=0.5 + 0.6 * np.sin(np.pi * kb), rot=kb * 2)


SC = None


# ----------------------------------------------------------- the frame ---
def frame(t):
    S = SC
    sp = S.sp
    dst = np.empty((H, W, 4), np.float32)
    dst[...] = np.concatenate([BACKDROP, [255.0]])[None, None, :]
    z, _, _ = camera(t)

    if z < 0.999:
        sh, ox, oy = S.shadow
        draw(dst, sh, cam_matrix(t, 1.0) @ translate(ox, oy), opacity=smooth((1 - z) / 0.12))
    draw(dst, S.paper, cam_matrix(t, 1.0))

    # ribbons draw themselves, sway, then settle
    draw_k = ease_io(prog(t, 1.5, 3.6))
    if draw_k > 0:
        settle = 1.0 - smooth(prog(t, T_ZOOM, 2.6))
        sway_in = smooth(prog(t, 2.5, 3.0)) * settle
        img = S.border.img
        if sway_in > 0.001:
            dxm = np.zeros((H, W), np.float32)
            dym = np.zeros((H, W), np.float32)
            for i, (cx, cy, sg, amp, per, ph) in enumerate(S.bows):
                th = amp * sway_in * (np.sin(2 * np.pi * t / per + ph) + 0.35 * np.sin(2 * np.pi * t / (per * 0.53) + ph * 1.7))
                dxm += th * S.ax[i]
                dym += th * S.ay[i]
            wave = (1.5 * sway_in * np.sin(2 * np.pi * (S.gy[:, :1] / 560.0 - t / 4.2))).astype(np.float32)
            dxm += wave * S.side_w * np.sign(S.gx - CX)
            img = cv2.remap(img, S.gx - dxm, S.gy - dym, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        if draw_k < 1:
            m = np.clip((draw_k * 1.06 - S.tparam) / 0.05, 0, 1)
            img = img * (m * m * (3 - 2 * m))[..., None]
        draw(dst, img, cam_matrix(t, 0.94))
        if 0 < draw_k < 1:
            for side in (-1, 1):
                x, y = L.border_point(min(draw_k * 1.06 - 0.02, 1.0), side)
                fade = smooth(prog(t, 1.5, 0.4)) * (1 - smooth(prog(t, 4.7, 0.4)))
                put_at(dst, t, S.glow[30], x, y, p=0.94, opacity=0.9 * fade)
                put_at(dst, t, S.star_mid, x, y, p=0.94, opacity=fade, rot=t * 2.0, scale=0.9 + 0.2 * np.sin(t * 9))

    # the drawn gold sparkles: first to appear, then twinkle for good
    names = [k for k in sp if sp[k].kind == "sparkle" and k != "ornament_star"]
    for i, k in enumerate(names):
        main_only = k in S.main_sparkles
        s = S.main_sparkle_sprites[k] if main_only else sp[k]
        t0 = 0.6 + (i * 0.37) % 2.6
        a = ease_out(prog(t, t0, 0.9))
        if a <= 0:
            continue
        vis = 1.0
        if main_only:  # fade with the main layout, return for the closing
            vis = (1 - ease_io(prog(t, T_MAIN_OUT, 0.8))) + ease_io(prog(t, T_END_IN + 0.6, 1.0))
            if vis <= 0.001:
                continue
        ph = i * 1.91
        tw = 0.5 + 0.5 * np.sin(2 * np.pi * t / (2.6 + (i % 5) * 0.35) + ph)
        sc = (0.4 + 0.6 * a) * (0.9 + 0.16 * tw)
        cx, cy = s.center
        if main_only and t > T_END_IN:
            cy += END_CROWN_Y - sp["crown"].y - MAIN_DY  # follow the crown in the closing layout
        put_at(dst, t, S.glow[18], cx, cy, p=0.97, opacity=vis * ((0.25 + 0.45 * tw) * a + 0.6 * (1 - a)))
        ss = s if not (main_only and t > T_END_IN) else Sprite(s.name, s.img, cx - s.w / 2, cy - s.h / 2, s.kind)
        put(dst, t, ss, p=0.97, opacity=vis * smooth(a * 1.4), sx=sc, rot=0.07 * np.sin(2 * np.pi * t / 5.0 + ph) + 0.6 * (1 - a))

    for it in S.items:
        it.render(dst, t)

    # glint shower at each scene change
    for (ts, x, y, sc) in S.sweeps:
        k = prog(t, ts, 1.3)
        if 0 < k < 1:
            e = np.sin(np.pi * k)
            put_at(dst, t, S.glow[18], x, y - 60 * k, p=1.1, opacity=0.5 * e)
            put_at(dst, t, S.star_mid, x, y - 60 * k, p=1.1, opacity=e, scale=sc * (0.3 + 0.7 * e), rot=k)

    # floating light motes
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

    for (tt, (x, y), sc, rot) in S.pops:
        k = prog(t, tt, 1.5)
        if 0 < k < 1:
            e = np.sin(np.pi * k)
            put_at(dst, t, S.glow[18], x, y, p=1.1, opacity=0.6 * e)
            put_at(dst, t, S.star_mid, x, y, p=1.1, opacity=e, scale=sc * (0.3 + 0.7 * e), rot=rot + k * 0.8)

    # closing: sparkles gather and glow around the invitation
    G = S.gather
    for i in range(len(G["t0"])):
        k = prog(t, G["t0"][i], 2.4)
        if k <= 0:
            continue
        e = ease_io(k)
        p0, p2 = G["src"][i], G["tgt"][i]
        p1 = (p0 + p2) / 2 + G["bend"][i]
        pos = (1 - e) ** 2 * p0 + 2 * (1 - e) * e * p1 + e ** 2 * p2
        tw = 0.5 + 0.5 * np.sin(t * 5.0 + G["ph"][i])
        op = smooth(k * 3) * fade_all
        arrive = smooth(prog(t, G["t0"][i] + 2.0, 0.6))
        put_at(dst, t, S.glow[18 if G["size"][i] < 2 else 30], *pos, opacity=op * (0.45 + 0.35 * arrive * tw))
        star = [S.star_small, S.star_small, S.star_mid][G["size"][i]]
        put_at(dst, t, star, *pos, opacity=op * (0.7 + 0.3 * tw), scale=0.7 + 0.35 * arrive * tw, rot=t * 0.8 + G["ph"][i])

    # light, vignette, glow-out and fades
    out = dst[..., :3]
    out *= S.vig
    warm = 0.5 + 0.5 * np.sin(2 * np.pi * t / 12.0)
    out += S.light * np.array([2.0, 1.4, 0.4], np.float32) * (0.6 + 0.4 * warm)
    bloom = smooth(prog(t, DURATION - 3.1, 1.6))
    if bloom > 0:
        out += S.light * np.array([14.0, 12.0, 9.0], np.float32) * bloom
        out[...] = out * (1 - 0.35 * bloom) + np.array([255, 247, 240], np.float32) * 0.35 * bloom
    fo = smooth(prog(t, DURATION - 1.8, 1.5))
    if fo > 0:
        out[...] = out * (1 - fo) + CREAM * fo
    intro = smooth(prog(t, 0.0, 1.4))
    if intro < 1:
        out[...] = out * intro + CREAM * (1 - intro)
    return to_uint8(dst)


# ----------------------------------------------------------------- main ---
def _work(i_fps):
    i, fps = i_fps
    return frame(i / fps).tobytes()


def main():
    global SC
    ap = argparse.ArgumentParser()
    ap.add_argument("--fps", type=int, default=60)
    ap.add_argument("--still", type=str, default=None)
    ap.add_argument("--out", type=str, default=os.path.join(L.ROOT, "output", "invitation_video.mp4"))
    ap.add_argument("--music", type=str, default=os.path.join(L.ASSETS, "music.m4a"))
    ap.add_argument("--procs", type=int, default=os.cpu_count())
    args = ap.parse_args()
    SC = Scene()
    if args.still:
        d = os.path.join(L.ROOT, "output", "stills")
        os.makedirs(d, exist_ok=True)
        for ts in args.still.split(","):
            Image.fromarray(frame(float(ts))).save(os.path.join(d, f"t{float(ts):05.2f}.png"))
        return
    n = int(round(DURATION * args.fps))
    silent = args.out.replace(".mp4", "_silent.mp4")
    enc = subprocess.Popen([
        "ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(args.fps), "-i", "-",
        "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
        "-profile:v", "high", "-tune", "animation", "-movflags", "+faststart", silent,
    ], stdin=subprocess.PIPE)
    ctx = mp.get_context("fork")
    with ctx.Pool(args.procs) as pool:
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
