"""Render the animated 9:16 invitation video.

  python3 src/render_video.py [--fps 30] [--preview] [--frames a:b] [--still t1,t2,..]

Intro  : warm cream -> sparkles twinkle in -> ribbons draw themselves on
Main   : staggered text / illustration reveals, slow parallax camera moves
Closing: sparkles gather around the card, zoom out, ribbons settle, glow-out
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
from compose import affine, translate, draw, to_uint8  # noqa: E402

W, H = L.W, L.H
CX, CY = W / 2.0, H / 2.0
DURATION = 30.0
BACKDROP = np.array([240, 222, 212], np.float32)
CREAM = L.PAPER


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
# (time, zoom, focus_x, focus_y); interpolated with cosine easing
CAM_KEYS = [
    (0.0, 1.09, 540, 960),
    (5.0, 1.00, 540, 960),
    (5.6, 1.00, 540, 960),
    (9.6, 1.12, 556, 860),
    (13.8, 1.11, 528, 1010),
    (18.6, 1.11, 548, 1062),
    (21.2, 1.00, 540, 960),
    (25.4, 1.018, 540, 958),
    (28.6, 0.865, 540, 960),
    (30.0, 0.85, 540, 960),
]


def camera(t):
    for (t0, z0, x0, y0), (t1, z1, x1, y1) in zip(CAM_KEYS, CAM_KEYS[1:]):
        if t <= t1:
            k = ease_io((t - t0) / (t1 - t0))
            z, fx, fy = z0 + (z1 - z0) * k, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k
            break
    else:
        _, z, fx, fy = CAM_KEYS[-1]
    # slow breathing drift so holds never feel frozen
    z *= 1.0 + 0.004 * np.sin(2 * np.pi * t / 9.0)
    fx += 4.0 * np.sin(2 * np.pi * t / 11.0)
    # keep the view inside the card while zoomed in
    if z >= 1.0:
        hw, hh = CX / z, CY / z
        fx = min(max(fx, hw), W - hw)
        fy = min(max(fy, hh), H - hh)
    return z, fx, fy


def parallax_strength(t):
    return 1.0 - smooth(prog(t, 24.8, 2.0))


def cam_matrix(t, p):
    """card -> screen for a layer with parallax depth p (1 = card plane)."""
    z, fx, fy = camera(t)
    k = parallax_strength(t)
    pe = 1.0 + (p - 1.0) * k
    zl = 1.0 + (z - 1.0) * pe
    flx = CX + (fx - CX) * pe
    fly = CY + (fy - CY) * pe
    return np.array([[zl, 0, CX - zl * flx], [0, zl, CY - zl * fly], [0, 0, 1]], np.float64)


# ------------------------------------------------------------ scene data ---
class Scene:
    def __init__(self):
        self.sp = L.build()
        self.paper = L.paper(texture=0.6)
        self.tparam, _ = L.border_param()
        self.border = self.sp.pop("border")
        self.border_alpha_mask = (self.border.img[..., 3] > 1).astype(np.float32)
        self._sway_fields()
        self.star_big = L.star_sprite(16)
        self.star_mid = L.star_sprite(11)
        self.star_small = L.star_sprite(7)
        self.glow = {r: self._glow(r) for r in (10, 18, 30, 46)}
        self.mote = {r: self._glow(r * 0.8, col=(255, 236, 204), strength=0.42) for r in (10, 18)}
        self._particles()
        self._shadow()
        self._vignette()

    @staticmethod
    def _glow(r, col=(246, 208, 150), strength=0.55):
        n = int(r * 6) | 1
        yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) - n // 2
        g = np.exp(-(xx ** 2 + yy ** 2) / (2 * r * r)) * strength
        return np.dstack([g[..., None] * np.array(col, np.float32), g * 255.0]).astype(np.float32)

    def _sway_fields(self):
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        bows = [  # (cx, cy, sigma, amplitude rad, period s, phase)
            (540, 66, 150, 0.016, 4.6, 0.0),
            (137, 106, 130, 0.020, 5.2, 1.3),
            (944, 106, 130, 0.020, 5.0, 2.1),
            (123, 1765, 130, 0.020, 5.4, 0.7),
            (958, 1762, 130, 0.020, 4.9, 2.8),
        ]
        self.bows = bows
        self.ax, self.ay = [], []
        for cx, cy, sg, *_ in bows:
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
        # occasional star pops in empty areas
        content = self.border.img[..., 3].copy()
        for s in self.sp.values():
            a = s.img[..., 3]
            x0, y0 = int(s.x), int(s.y)
            xa, ya = max(x0, 0), max(y0, 0)
            xb, yb = min(x0 + a.shape[1], W), min(y0 + a.shape[0], H)
            if xb > xa and yb > ya:
                content[ya:yb, xa:xb] = np.maximum(content[ya:yb, xa:xb], a[ya - y0:yb - y0, xa - x0:xb - x0])
        busy = cv2.dilate((content > 10).astype(np.uint8), np.ones((61, 61), np.uint8))
        cands = []
        while len(cands) < 48:
            x, y = rng.uniform(90, W - 90), rng.uniform(150, H - 150)
            if not busy[int(y), int(x)]:
                cands.append((x, y))
        times = np.arange(3.0, 26.0, 0.62) + rng.uniform(-0.2, 0.2, len(np.arange(3.0, 26.0, 0.62)))
        self.pops = [(tt, cands[i % len(cands)], rng.uniform(0.6, 1.0), rng.uniform(-0.4, 0.4)) for i, tt in enumerate(times)]
        # closing: sparkles gather around the card
        m = 64
        tgt = []
        for i in range(m):
            if i < 44:
                tt = rng.uniform(0.0, 1.0)
                x, y = L.border_point(tt, 1 if i % 2 else -1)
                x += rng.normal(0, 28) * (1 if x > CX else -1) * 0.6
                y += rng.normal(0, 22)
            else:
                ang = rng.uniform(0, 2 * np.pi)
                x, y = CX + np.cos(ang) * rng.uniform(300, 420), 430 + np.sin(ang) * rng.uniform(90, 150)
            tgt.append((x, y))
        src = []
        for i in range(m):
            ang = rng.uniform(0, 2 * np.pi)
            src.append((CX + np.cos(ang) * rng.uniform(250, 900), CY + np.sin(ang) * rng.uniform(400, 1300)))
        self.gather = dict(src=np.array(src), tgt=np.array(tgt), t0=rng.uniform(23.6, 25.4, m),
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
        light = np.exp(-(((xx - CX) / 520) ** 2 + ((yy - 300) / 700) ** 2))
        self.light = light.astype(np.float32)[..., None]


SC = None


# ------------------------------------------------------------- utilities ---
def masked(img, mult):
    out = img * mult[..., None] if mult.ndim == 2 else img * mult[None, :, None]
    return out


def wipe_lr(img, k, feather=70.0, reverse=False):
    w = img.shape[1]
    x = np.arange(w, dtype=np.float32)
    if reverse:
        x = w - 1 - x
    pos = -feather + k * (w + 2 * feather)
    m = np.clip((pos - x) / feather, 0, 1)
    m = m * m * (3 - 2 * m)
    return masked(img, m)


def wipe_center(img, k, feather=60.0, cx=None):
    w = img.shape[1]
    cx = w / 2.0 if cx is None else cx
    x = np.abs(np.arange(w, dtype=np.float32) - cx)
    r = -feather + k * (max(cx, w - cx) + 2 * feather)
    m = np.clip((r - x) / feather, 0, 1)
    m = m * m * (3 - 2 * m)
    return masked(img, m)


def blurred(img, sigma):
    if sigma < 0.35:
        return img
    return cv2.GaussianBlur(img, (0, 0), sigma)


def shimmer(img, k, strength=0.38, width=120.0):
    """Soft diagonal light sweep across a sprite (k: 0..1)."""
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


# ----------------------------------------------------------- the frame ---
def put(dst, t, s, p=1.0, img=None, opacity=1.0, dx=0.0, dy=0.0, sx=1.0, sy=None, rot=0.0, anchor=None):
    img = s.img if img is None else img
    ax, ay = (s.w / 2.0, s.h / 2.0) if anchor is None else anchor
    M = cam_matrix(t, p) @ translate(s.x, s.y) @ affine(sx, sy, rot, dx, dy, ax, ay)
    draw(dst, img, M, opacity)


def put_at(dst, t, img, x, y, p=1.0, opacity=1.0, scale=1.0, rot=0.0):
    """Draw a sprite centred at card coords (x, y)."""
    h, w = img.shape[:2]
    M = cam_matrix(t, p) @ translate(x - w / 2.0, y - h / 2.0) @ affine(scale, None, rot, 0, 0, w / 2.0, h / 2.0)
    draw(dst, img, M, opacity)


def reveal(dst, t, s, t0, dur=1.1, rise=16.0, blur=3.0, p=1.0, scale_from=1.0, img=None, **kw):
    k = prog(t, t0, dur)
    if k <= 0:
        return 0.0
    e = ease_out(k)
    im = s.img if img is None else img
    if k < 1 and blur > 0:
        im = blurred(im, blur * (1 - e))
    sc = scale_from + (1 - scale_from) * e
    put(dst, t, s, p, img=im, opacity=smooth(k * 1.15), dy=rise * (1 - e) + kw.pop("dy", 0.0), sx=sc * kw.pop("sx", 1.0), **kw)
    return k


def frame(t):
    S = SC
    sp = S.sp
    dst = np.empty((H, W, 4), np.float32)
    dst[...] = np.concatenate([BACKDROP, [255.0]])[None, None, :]
    z, _, _ = camera(t)

    # ---- card shadow + paper ------------------------------------------------
    if z < 0.999:
        sh, ox, oy = S.shadow
        draw(dst, sh, cam_matrix(t, 1.0) @ translate(ox, oy), opacity=smooth((1 - z) / 0.12))
    intro = smooth(prog(t, 0.0, 1.4))
    Mp = cam_matrix(t, 1.0)
    draw(dst, S.paper, Mp)

    # ---- ribbons draw themselves, then sway gently -------------------------
    draw_k = ease_io(prog(t, 1.5, 3.6))
    if draw_k > 0:
        settle = 1.0 - smooth(prog(t, 25.6, 2.6))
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
        if 0 < draw_k < 1:  # glowing tips tracing the ribbon
            for side in (-1, 1):
                x, y = L.border_point(min(draw_k * 1.06 - 0.02, 1.0), side)
                fade = smooth(prog(t, 1.5, 0.4)) * (1 - smooth(prog(t, 4.7, 0.4)))
                put_at(dst, t, S.glow[30], x, y, p=0.94, opacity=0.9 * fade)
                put_at(dst, t, S.star_mid, x, y, p=0.94, opacity=fade, rot=t * 2.0, scale=0.9 + 0.2 * np.sin(t * 9))

    # ---- the drawn sparkles: first to appear, then twinkle forever ---------
    names = [k for k in sp if sp[k].kind == "sparkle" and k != "ornament_star"]
    for i, k in enumerate(names):
        s = sp[k]
        t0 = 0.6 + (i * 0.37) % 2.6
        a = ease_out(prog(t, t0, 0.9))
        if a <= 0:
            continue
        ph = i * 1.91
        tw = 0.5 + 0.5 * np.sin(2 * np.pi * t / (2.6 + (i % 5) * 0.35) + ph)
        sc = (0.4 + 0.6 * a) * (0.9 + 0.16 * tw)
        cx, cy = s.center
        put_at(dst, t, S.glow[18], cx, cy, p=0.97, opacity=(0.25 + 0.45 * tw) * a + 0.6 * (1 - a) * (a > 0))
        put(dst, t, s, p=0.97, opacity=smooth(a * 1.4), sx=sc, rot=0.07 * np.sin(2 * np.pi * t / 5.0 + ph) + 0.6 * (1 - a))

    # ---- headline ----------------------------------------------------------
    reveal(dst, t, sp["invited"], 4.6, 1.3, rise=14, blur=3)
    if prog(t, 5.2, 1.0) > 0:
        bob = 2.0 * np.sin(2 * np.pi * t / 3.6) * smooth(prog(t, 6.2, 1.0))
        reveal(dst, t, sp["crown"], 5.2, 1.1, rise=10, scale_from=0.86, dy=bob)
        c = sp["crown"].center
        for j, (ox, oy, tt) in enumerate([(-40, -38, 6.0), (2, -50, 12.2), (44, -38, 19.0), (-40, -38, 22.7)]):
            k = prog(t, tt, 1.0)
            if 0 < k < 1:
                put_at(dst, t, S.star_small, c[0] + ox, c[1] + oy + bob, opacity=np.sin(np.pi * k), scale=0.4 + 0.9 * np.sin(np.pi * k), rot=k)

    name = sp["name"]
    kn = ease_io(prog(t, 5.8, 2.3))
    if kn > 0:
        img = name.img if kn >= 1 else wipe_lr(name.img, kn, feather=90)
        if kn >= 1:
            img = shimmer(img, prog(t, 8.6, 1.6))
            img = shimmer(img, prog(t, 21.4, 1.8))
        put(dst, t, name, img=img)
        if kn < 1:  # a little light writing the name
            x = name.x - 30 + kn * (name.w + 60)
            y = name.y + name.h * (0.55 - 0.15 * np.sin(kn * 18))
            put_at(dst, t, S.glow[30], x, y, opacity=0.8 * np.sin(np.pi * kn) ** 0.5)
            put_at(dst, t, S.star_mid, x, y, opacity=np.sin(np.pi * kn) ** 0.5, rot=t * 2.5)
    kf = ease_io(prog(t, 7.6, 1.3))
    if kf > 0:
        put(dst, t, sp["flourish"], img=wipe_center(sp["flourish"].img, kf, feather=60))
    reveal(dst, t, sp["flourish_bow"], 7.9, 1.0, rise=0, scale_from=0.7, blur=2,
           rot=0.04 * np.sin(2 * np.pi * t / 4.0) * smooth(prog(t, 8.9, 1.0)), anchor=(sp["flourish_bow"].w / 2, 18))

    reveal(dst, t, sp["turns"], 8.7, 1.1, rise=14)
    f3 = 2.5 * np.sin(2 * np.pi * t / 4.2 + 1.0) * smooth(prog(t, 10.4, 1.0))
    reveal(dst, t, sp["three"], 9.2, 1.4, rise=8, scale_from=0.9, blur=4, dy=f3)
    kd = prog(t, 10.1, 0.7)
    if kd > 0:
        put(dst, t, sp["dashes"], opacity=smooth(kd), dx=-10 * (1 - ease_out(kd)), dy=10 * (1 - ease_out(kd)) + f3)

    for j, (k, t0) in enumerate([("heart_l", 10.0), ("heart_r", 10.35)]):
        fl = 4.0 * np.sin(2 * np.pi * t / 3.4 + j * 2.0) * smooth(prog(t, t0 + 1.0, 1.0))
        reveal(dst, t, sp[k], t0, 1.1, rise=18, p=1.03, scale_from=0.7, dy=fl,
               rot=0.06 * np.sin(2 * np.pi * t / 4.1 + j))

    # ---- illustration ------------------------------------------------------
    g = sp["girl"]
    breath = 0.005 * np.sin(2 * np.pi * t / 3.8) * smooth(prog(t, 12.0, 1.0))
    reveal(dst, t, g, 10.6, 1.7, rise=26, blur=4, p=1.06, sy=1 + breath, anchor=(g.w / 2, g.h))
    reveal(dst, t, sp["cake"], 11.0, 1.6, rise=24, blur=4, p=1.06)
    cake_k = prog(t, 11.0, 1.6)
    for i in range(3):
        f = sp[f"flame{i}"]
        kf = ease_out(prog(t, 12.6 + 0.22 * i, 0.7))
        if kf <= 0 or cake_k <= 0:
            continue
        n1 = np.sin(t * 11.0 + i * 2.1) * 0.6 + np.sin(t * 17.3 + i) * 0.4
        n2 = np.sin(t * 7.7 + i * 1.3)
        sy = (0.25 + 0.75 * kf) * (1 + 0.07 * n1)
        sx = (0.6 + 0.4 * kf) * (1 + 0.04 * n2)
        put(dst, t, f, p=1.06, opacity=smooth(kf * 1.5), sx=sx, sy=sy, rot=0.05 * n2, anchor=(f.w / 2, f.h - 4))
        cx, cy = f.center
        put_at(dst, t, S.glow[18], cx, cy - 4, p=1.06, opacity=kf * (0.55 + 0.15 * n1))
    b = sp["bear"]
    rock = 0.016 * np.sin(2 * np.pi * t / 4.4) * smooth(prog(t, 13.0, 1.0))
    reveal(dst, t, b, 11.4, 1.6, rise=24, blur=4, p=1.06, rot=rock, anchor=(b.w * 0.5, b.h - 6))

    # ---- details -----------------------------------------------------------
    db = sp["divider_bow"]
    reveal(dst, t, db, 13.6, 1.0, rise=0, scale_from=0.7, blur=2,
           rot=0.05 * np.sin(2 * np.pi * t / 3.9) * smooth(prog(t, 14.6, 1.0)), anchor=(db.w / 2, 22))
    kl = ease_io(prog(t, 13.8, 1.2))
    if kl > 0:
        put(dst, t, sp["divider_l"], img=wipe_lr(sp["divider_l"].img, kl, feather=60, reverse=True))
        put(dst, t, sp["divider_r"], img=wipe_lr(sp["divider_r"].img, kl, feather=60))
    reveal(dst, t, sp["date"], 14.4, 1.2, rise=14)
    reveal(dst, t, sp["time"], 14.9, 1.2, rise=14)
    ko = ease_io(prog(t, 16.0, 1.1))
    if ko > 0:
        put(dst, t, sp["ornament"], img=wipe_center(sp["ornament"].img, ko, feather=40))
        st = sp["ornament_star"]
        tw = 0.5 + 0.5 * np.sin(2 * np.pi * t / 2.8)
        a = ease_out(prog(t, 16.0, 0.8))
        put_at(dst, t, S.glow[10], *st.center, opacity=a * (0.3 + 0.4 * tw))
        put(dst, t, st, opacity=a, sx=(0.3 + 0.7 * a) * (0.92 + 0.14 * tw), rot=0.5 * (1 - a))
    reveal(dst, t, sp["dress_label"], 16.5, 1.1, rise=12)
    reveal(dst, t, sp["dress"], 16.9, 1.2, rise=14)
    reveal(dst, t, sp["venue_label"], 17.7, 1.1, rise=12)
    reveal(dst, t, sp["venue"], 18.1, 1.2, rise=14)

    # ---- floating light motes ----------------------------------------------
    m = S.motes
    fade_all = 1.0 - smooth(prog(t, 28.4, 1.2))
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

    # ---- occasional sparkle pops ---------------------------------------------
    for (tt, (x, y), sc, rot) in S.pops:
        k = prog(t, tt, 1.5)
        if 0 < k < 1:
            e = np.sin(np.pi * k)
            put_at(dst, t, S.glow[18], x, y, p=1.1, opacity=0.6 * e)
            put_at(dst, t, S.star_mid, x, y, p=1.1, opacity=e, scale=sc * (0.3 + 0.7 * e), rot=rot + k * 0.8)

    # ---- closing: sparkles gather and glow around the invitation ------------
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

    # ---- light, vignette, fades ----------------------------------------------
    out = dst[..., :3]
    out *= S.vig
    warm = 0.5 + 0.5 * np.sin(2 * np.pi * t / 12.0)
    out += S.light * np.array([2.0, 1.4, 0.4], np.float32) * (0.6 + 0.4 * warm)
    # closing glow bloom then fade to warm cream
    bloom = smooth(prog(t, 27.4, 1.6))
    if bloom > 0:
        out += S.light * np.array([14.0, 12.0, 9.0], np.float32) * bloom
        out[...] = out * (1 - 0.35 * bloom) + np.array([255, 247, 240], np.float32) * 0.35 * bloom
    fo = smooth(prog(t, 28.6, 1.4))
    if fo > 0:
        out[...] = out * (1 - fo) + CREAM * fo
    if intro < 1:
        out[...] = out * intro + CREAM * (1 - intro)
    return to_uint8(dst)


# ----------------------------------------------------------------- main ---
def _init():
    global SC
    if SC is None:
        SC = Scene()


def _work(i_fps):
    i, fps = i_fps
    return frame(i / fps).tobytes()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--still", type=str, default=None)
    ap.add_argument("--out", type=str, default=os.path.join(L.ROOT, "output", "invitation_video.mp4"))
    ap.add_argument("--music", type=str, default=os.path.join(L.ASSETS, "music.m4a"))
    ap.add_argument("--procs", type=int, default=os.cpu_count())
    args = ap.parse_args()
    _init()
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
            if j % 60 == 0:
                print(f"frame {j}/{n}", flush=True)
    enc.stdin.close()
    enc.wait()
    if os.path.exists(args.music):
        fade_st = DURATION - 3.2
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", args.music,
            "-filter_complex", f"[1:a]atrim=0:{DURATION},afade=t=in:d=0.6,afade=t=out:st={fade_st}:d=3.2,asetpts=N/SR/TB[a]",
            "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
            "-shortest", "-dn", "-map_chapters", "-1", "-movflags", "+faststart", args.out,
        ], check=True)
        os.remove(silent)
    else:
        os.replace(silent, args.out)
        print("music not found; wrote silent video")
    print("done", args.out)


if __name__ == "__main__":
    main()
