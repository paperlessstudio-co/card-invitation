"""
Step 3 — composite the layers + sprites into the animated invitation and the static card.

usage:
  python3 render.py video  [--audio build/audio_30s.m4a] [--frames a:b] [--preview DIR]
  python3 render.py card
  python3 render.py still  T [T ...]          (debug: PNG frames at given seconds)

World space is 1080 x 1920 (the video frame at camera zoom 1). The key art (941 x 1672)
maps into it with K = 1080 / 941. Layers live at 2x key-art resolution, sprites at 2x/6x.
"""
import json
import math
import os
import subprocess
import sys

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(ROOT)
LAY = os.path.join(ROOT, "build", "layers")
SPR = os.path.join(ROOT, "build", "sprites")
OUT_DIR = os.path.join(REPO, "final_output")

K = 1080.0 / 941.0
FPS = 30
DURATION = 30.0
CREAM = np.array([253, 249, 251], np.float32) / 255.0  # RGB


# ------------------------------------------------------------------ easing / helpers
def clamp01(x):
    return max(0.0, min(1.0, x))


def ease_out(x):
    x = clamp01(x)
    return 1 - (1 - x) ** 3


def ease_in_out(x):
    x = clamp01(x)
    return x * x * (3 - 2 * x)


def ease_io_cubic(x):
    x = clamp01(x)
    return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def bump(t, center, width):
    """Smooth 0..1..0 bump centred at `center`, total length `width`."""
    x = (t - center) / (width / 2)
    if abs(x) >= 1:
        return 0.0
    return 0.5 * (1 + math.cos(math.pi * x))


def T(x, y):
    return np.array([[1, 0, x], [0, 1, y], [0, 0, 1]], np.float64)


def S(sx, sy=None):
    sy = sx if sy is None else sy
    return np.array([[sx, 0, 0], [0, sy, 0], [0, 0, 1]], np.float64)


def R(deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], np.float64)


def about(ax, ay, M):
    return T(ax, ay) @ M @ T(-ax, -ay)


def hermite(keys, t):
    """Smooth (Catmull-Rom style) interpolation of keyframes [(t, v0, v1, ...)]."""
    ts = [k[0] for k in keys]
    vals = np.array([k[1:] for k in keys], np.float64)
    if t <= ts[0]:
        return vals[0]
    if t >= ts[-1]:
        return vals[-1]
    i = max(j for j in range(len(ts) - 1) if ts[j] <= t)
    t0, t1 = ts[i], ts[i + 1]
    h = t1 - t0
    u = (t - t0) / h

    def tangent(j):
        if j == 0 or j == len(ts) - 1:
            return np.zeros_like(vals[0])
        m = (vals[j + 1] - vals[j - 1]) / (ts[j + 1] - ts[j - 1])
        # limit overshoot: zero tangent at local extrema
        d0, d1 = vals[j] - vals[j - 1], vals[j + 1] - vals[j]
        m = np.where(d0 * d1 <= 0, 0.0, m)
        return m

    m0, m1 = tangent(i) * h, tangent(i + 1) * h
    h00 = 2 * u ** 3 - 3 * u ** 2 + 1
    h10 = u ** 3 - 2 * u ** 2 + u
    h01 = -2 * u ** 3 + 3 * u ** 2
    h11 = u ** 3 - u ** 2
    return h00 * vals[i] + h10 * m0 + h01 * vals[i + 1] + h11 * m1


# ------------------------------------------------------------------ assets
def load_rgba(path):
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    if im.shape[2] == 3:
        im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
    im = im.astype(np.float32) / 255.0
    rgb = im[..., 2::-1] * im[..., 3:4]  # BGR->RGB, premultiplied
    return np.ascontiguousarray(np.dstack([rgb, im[..., 3]]))


class Asset:
    def __init__(self, img, to_world):
        self.img = img  # premultiplied RGBA float32
        self.M = to_world  # 3x3: pixel -> world
        self.h, self.w = img.shape[:2]


def load_assets():
    lay = json.load(open(os.path.join(LAY, "layout.json")))
    spr = json.load(open(os.path.join(SPR, "sprites.json")))
    A = {}
    for name, (x0, y0, x1, y1) in lay.items():
        img = load_rgba(os.path.join(LAY, name + ".png"))
        A[name] = Asset(img, T(x0 * K, y0 * K) @ S(K / 2))
    anchors = {}
    for name, b in spr.items():
        if b.get("anchor"):
            anchors[name] = (b["x"] + b["w"] / 2, b["y"] + b["h"] / 2)
            continue
        img = load_rgba(os.path.join(SPR, name + ".png"))
        A[name] = Asset(img, T(b["x"], b["y"]) @ S(1.0 / b["scale"]))
        A[name].box = b
    return A, anchors


# ------------------------------------------------------------------ compositor
class Canvas:
    def __init__(self, f):
        self.f = f
        self.W, self.H = int(1080 * f), int(1920 * f)
        self.rgb = np.zeros((self.H, self.W, 3), np.float32)

    def view(self, zoom, cx, cy, p=1.0):
        """World -> output pixels for a layer with parallax factor p."""
        zl = 1 + (zoom - 1) * p
        cxl = 540 + (cx - 540) * p
        cyl = 960 + (cy - 960) * p
        return T(540 * self.f, 960 * self.f) @ S(self.f * zl) @ T(-cxl, -cyl)

    def warp(self, img, M, border=cv2.BORDER_CONSTANT):
        """Warp img (premultiplied RGBA) by 3x3 M; returns (patch, x0, y0) clipped to the canvas."""
        h, w = img.shape[:2]
        if border == cv2.BORDER_REPLICATE:  # full-bleed plate
            x0, y0, x1, y1 = 0, 0, self.W, self.H
        else:
            pts = M @ np.array([[0, w, 0, w], [0, 0, h, h], [1, 1, 1, 1]], np.float64)
            x0 = max(0, int(math.floor(pts[0].min())) - 1)
            y0 = max(0, int(math.floor(pts[1].min())) - 1)
            x1 = min(self.W, int(math.ceil(pts[0].max())) + 2)
            y1 = min(self.H, int(math.ceil(pts[1].max())) + 2)
        if x1 <= x0 or y1 <= y0:
            return None, 0, 0
        Ml = (T(-x0, -y0) @ M)[:2]
        # pre-shrink strongly minified sprites to avoid aliasing
        scale = math.sqrt(abs(np.linalg.det(M[:2, :2])))
        if scale < 0.55:
            k = max(scale * 1.6, 1.0 / min(h, w))
            img = cv2.resize(img, (max(1, int(w * k)), max(1, int(h * k))), interpolation=cv2.INTER_AREA)
            Ml = Ml @ np.array([[1 / k, 0, 0], [0, 1 / k, 0], [0, 0, 1]])
        patch = cv2.warpAffine(img, Ml, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR,
                               borderMode=border, borderValue=(0, 0, 0, 0))
        return patch, x0, y0

    def over(self, patch, x0, y0, opacity=1.0, blur=0.0):
        if patch is None or opacity <= 0.002:
            return
        if blur > 0.25:
            s = blur * self.f
            pad = int(3 * s) + 1
            patch = cv2.copyMakeBorder(patch, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0))
            if s > 3:  # large soft blurs: blur at reduced resolution (much faster, visually identical)
                h0, w0 = patch.shape[:2]
                k = 3.0 / s
                small = cv2.resize(patch, (max(1, int(w0 * k)), max(1, int(h0 * k))), interpolation=cv2.INTER_AREA)
                patch = cv2.resize(cv2.GaussianBlur(small, (0, 0), 3.0), (w0, h0), interpolation=cv2.INTER_LINEAR)
            else:
                patch = cv2.GaussianBlur(patch, (0, 0), s)
            x0, y0 = x0 - pad, y0 - pad
        h, w = patch.shape[:2]
        cx0, cy0 = max(0, x0), max(0, y0)
        cx1, cy1 = min(self.W, x0 + w), min(self.H, y0 + h)
        if cx1 <= cx0 or cy1 <= cy0:
            return
        p = patch[cy0 - y0:cy1 - y0, cx0 - x0:cx1 - x0]
        dst = self.rgb[cy0:cy1, cx0:cx1]
        a = p[..., 3:4] * opacity
        dst *= (1 - a)
        dst += p[..., :3] * opacity

    def draw(self, asset, M_world, view, opacity=1.0, blur=0.0, img=None, border=cv2.BORDER_CONSTANT):
        M = view @ M_world @ asset.M
        patch, x0, y0 = self.warp(asset.img if img is None else img, M, border)
        self.over(patch, x0, y0, opacity, blur)


# ------------------------------------------------------------------ text animation
def h_ramp(img, frac, soft=0.18, center=False):
    """Mask a sprite: left-to-right wipe (or centre-out draw) with a soft edge."""
    w = img.shape[1]
    x = np.linspace(0, 1, w, dtype=np.float32)
    if center:
        d = np.abs(x - 0.5) * 2
        m = np.clip((frac * (1 + soft) - d) / soft, 0, 1)
    else:
        m = np.clip((frac * (1 + soft) - x) / soft, 0, 1)
    return img * m[None, :, None]


# element: (sprite, t_in, style, dur)
SCENES = [
    dict(t_out=4.25, out=0.55, els=[
        ("s1_bism", 1.55, "rise", 1.1), ("s1_sub", 2.05, "rise", 0.9), ("s1_div", 2.4, "draw_s", 0.9),
        ("s1_walima", 2.6, "track", 1.2), ("s1_majlis", 3.0, "rise", 0.9)]),
    dict(t_out=9.2, out=0.6, els=[
        ("s2_title", 4.65, "track", 1.1), ("s2_div1", 5.0, "draw", 0.9), ("s2_n1", 5.3, "wipe", 1.25),
        ("s2_amp", 6.3, "pop", 0.8), ("s2_n2", 6.6, "wipe", 1.25), ("s2_div2", 7.6, "draw", 0.9),
        ("s2_date", 7.85, "track", 1.0)]),
    dict(t_out=15.55, out=0.6, els=[
        ("s3_salam", 9.75, "rise", 0.9), ("s3_l1", 10.0, "rise", 0.9), ("s3_p1", 10.35, "rise", 0.9),
        ("s3_serta", 10.7, "rise", 0.8), ("s3_p2", 10.95, "rise", 0.9), ("s3_l2", 11.4, "rise", 0.9),
        ("s3_g", 11.9, "wipe", 1.1), ("s3_amp", 12.5, "pop", 0.7), ("s3_b", 12.75, "wipe", 1.1)]),
    dict(t_out=20.6, out=0.6, els=[
        ("s4_label1", 16.05, "track", 0.9), ("s4_day", 16.25, "rise", 0.9), ("s4_date", 16.45, "track", 1.1),
        ("s4_hijri", 16.85, "rise", 0.8), ("s4_div1", 17.05, "draw_s", 0.8), ("s4_label2", 17.25, "track", 0.8),
        ("s4_time", 17.45, "rise", 0.9), ("s4_div2", 17.75, "draw_s", 0.8), ("s4_label3", 17.95, "track", 0.8),
        ("s4_venue", 18.15, "rise", 0.9), ("s4_addr", 18.4, "rise", 0.8)]),
    dict(t_out=25.45, out=0.6, els=[
        ("s5_title", 21.0, "wipe", 1.2), ("s5_div", 21.6, "draw", 0.9),
        ("s5_r1", 21.85, "slide", 0.8), ("s5_r2", 22.1, "slide", 0.8), ("s5_r3", 22.35, "slide", 0.8),
        ("s5_r4", 22.6, "slide", 0.8), ("s5_r5", 22.85, "slide", 0.8), ("s5_r6", 23.1, "slide", 0.8)]),
    dict(t_out=99, out=1.0, els=[
        ("s6_doa", 26.0, "rise", 1.0), ("s6_msg", 26.35, "rise", 1.0), ("s6_div", 26.8, "draw_s", 0.9),
        ("s6_names", 27.0, "wipe", 1.4), ("s6_date", 27.8, "track", 0.9), ("s6_thanks", 28.05, "track", 0.9)]),
]

DIVIDER_FOR = {"draw": "divider", "draw_s": "divider_s"}


def draw_text_element(cv, A, anchors, name, t, t_in, style, dur, t_out, out_dur, view, plaque_M):
    p = (t - t_in) / dur
    if p <= 0:
        return
    q = ease_in_out((t - t_out) / out_dur) if t > t_out else 0.0
    if q >= 1:
        return
    pe = ease_out(p)
    op, dx, dy, blur, sx, sc = 1.0, 0.0, 0.0, 0.0, 1.0, 1.0
    img = None
    if style in DIVIDER_FOR:
        asset = A[DIVIDER_FOR[style]]
        ax, ay = anchors[name]
        b = asset.box
        base = T(ax - (b["x"] + b["w"] / 2), ay - (b["y"] + b["h"] / 2))
        if p < 1:
            img = h_ramp(asset.img, ease_io_cubic(p), soft=0.12, center=True)
        op = clamp01(p * 3)
    else:
        asset = A[name]
        base = np.eye(3)
        if style == "rise":
            op, dy, blur = pe, 24 * (1 - pe), 4.0 * (1 - pe)
        elif style == "track":
            op, sx, blur = ease_in_out(p), 1 + 0.07 * (1 - pe), 2.5 * (1 - pe)
        elif style == "wipe":
            if p < 1:
                img = h_ramp(asset.img, ease_io_cubic(p), soft=0.22)
            op, dy = clamp01(p * 4), 10 * (1 - pe)
        elif style == "pop":
            op, sc, blur = pe, 0.82 + 0.18 * pe, 3 * (1 - pe)
        elif style == "slide":
            op, dx, blur = pe, -26 * (1 - pe), 2 * (1 - pe)
    # dissolve out: drift up, soften
    op *= 1 - q
    dy -= 16 * q
    blur += 3.5 * q
    b = asset.box
    cx, cy = b["x"] + b["w"] / 2, b["y"] + b["h"] / 2
    if style in DIVIDER_FOR:
        cx, cy = anchors[name]
    local = T(dx, dy) @ about(cx, cy, S(sx * sc, sc))
    cv.draw(asset, plaque_M @ local @ base, view, op, blur, img=img)


# ------------------------------------------------------------------ butterflies
def butterfly_state(spec, t):
    keys = spec["keys"]
    pos = hermite(keys, t)
    e = 1e-2
    vel = (hermite(keys, t + e) - hermite(keys, t - e)) / (2 * e)
    hx, hy = spec["hover"]
    wob = np.array([hx * math.sin(0.9 * t + spec["ph"]), hy * math.sin(1.37 * t + 2 * spec["ph"])])
    wv = np.array([hx * 0.9 * math.cos(0.9 * t + spec["ph"]), hy * 1.37 * math.cos(1.37 * t + 2 * spec["ph"])])
    pos = pos[:2] + wob
    v = vel[:2] + wv
    speed = float(np.hypot(*v))
    head_fly = math.degrees(math.atan2(v[0], -v[1]))
    w = clamp01((speed - 40) / 160)
    head = spec["rest_head"] + 8 * math.sin(0.7 * t + spec["ph"])
    # blend angles along the shortest arc
    d = (head_fly - head + 180) % 360 - 180
    head = head + d * w
    freq = 2.4 + 2.2 * w
    return pos, head, freq


def draw_butterfly(cv, A, pos, head, flap_phase, size, view, opacity=1.0, open_amt=None):
    wing, body = A["bf_wing"], A["bf_body"]
    # sprite px -> butterfly units (viewBox): wing axis at css x=6,y=10 (x6 px), body axis css x=15,y=10
    to_units_w = S(1 / 6) @ np.eye(3)
    o = 0.5 + 0.5 * math.cos(flap_phase) if open_amt is None else open_amt
    sxw = 0.16 + 0.84 * o ** 0.8
    bob = 2.5 * math.sin(flap_phase + 1.2)
    base = T(pos[0], pos[1] + bob) @ R(head) @ S(size, size * 0.92)
    wing_px_to_unit = T(-6, -10) @ to_units_w @ np.linalg.inv(wing.M)  # wing.M maps px->world(css)
    body_px_to_unit = T(-15, -10) @ to_units_w @ np.linalg.inv(body.M)
    for flip in (1, -1):
        M = base @ S(flip * sxw, 1) @ wing_px_to_unit
        tone = 1.0 if flip == 1 else 0.93
        img = wing.img if tone == 1 else wing.img * np.array([tone, tone, tone, 1], np.float32)
        cv.draw(wing, M, view, opacity, img=img)
    cv.draw(body, base @ body_px_to_unit, view, opacity)


BUTTERFLIES = [
    dict(size=0.66, hover=(16, 11), ph=0.3, rest_head=-28, keys=[
        (0.6, 1220, 170), (2.8, 815, 330), (20.5, 812, 335), (21.5, 520, 250), (22.7, -180, 300),
        (25.7, 1260, 230), (27.4, 830, 330), (40, 830, 330)]),
    dict(size=0.58, hover=(12, 15), ph=2.1, rest_head=24, keys=[
        (1.0, -170, 1060), (3.2, 128, 820), (15.3, 128, 822), (16.3, 540, 1180), (17.4, 1260, 1260),
        (25.6, -180, 1000), (27.3, 128, 820), (40, 128, 820)]),
    dict(size=0.48, hover=(10, 8), ph=4.0, rest_head=-40, keys=[
        (1.6, 1220, 1820), (3.6, 790, 1600), (40, 790, 1600)]),
]

SPARKLES = [  # world x, y, size, period offset
    (178, 690, 0.55, 0.0), (902, 930, 0.6, 1.1), (232, 1380, 0.45, 2.2), (858, 500, 0.5, 0.6),
    (540, 360, 0.5, 1.7), (95, 470, 0.4, 2.6), (1000, 1260, 0.42, 0.3)]


def draw_sparkles(cv, A, t, view, strength=1.0, static=False):
    sp = A["sparkle"]
    b = sp.box
    cx, cy = b["x"] + b["w"] / 2, b["y"] + b["h"] / 2
    for (x, y, s, ph) in SPARKLES:
        if static:
            k = 0.85
        else:
            u = ((t + ph * 1.3) % 3.4) / 1.1
            k = math.sin(math.pi * u) if u < 1 else 0.0
        if k <= 0.01:
            continue
        M = T(x, y) @ R(20 * k) @ S(s * (0.4 + 0.6 * k)) @ T(-cx, -cy)
        cv.draw(sp, M, view, 0.9 * k * strength, blur=2.5)
        cv.draw(sp, M, view, 0.95 * k * strength)


# ------------------------------------------------------------------ frame
def plaque_layers(cv, A, view, plaque_M, fill_name, frame_name, top_y, opacity, bg_blur_extra=0.0):
    """Frosted translucent panel with soft halo, gold frame and tiara."""
    if opacity <= 0.002:
        return
    fill = A[fill_name]
    M = view @ plaque_M @ fill.M
    h, w = fill.img.shape[:2]
    pts = M @ np.array([[0, w, 0, w], [0, 0, h, h], [1, 1, 1, 1]], np.float64)
    pad = int(40 * cv.f)
    X0, Y0 = max(0, int(pts[0].min()) - pad), max(0, int(pts[1].min()) - pad)
    X1, Y1 = min(cv.W, int(pts[0].max()) + pad), min(cv.H, int(pts[1].max()) + pad)
    if X1 <= X0 or Y1 <= Y0:
        return None
    mm = cv2.warpAffine(np.ascontiguousarray(fill.img[..., 3]), (T(-X0, -Y0) @ M)[:2], (X1 - X0, Y1 - Y0),
                        flags=cv2.INTER_LINEAR, borderValue=0)
    region = cv.rgb[Y0:Y1, X0:X1]
    # soft white halo around the panel
    small = cv2.resize(mm, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
    halo = cv2.resize(cv2.GaussianBlur(small, (0, 0), 4.5 * cv.f), (X1 - X0, Y1 - Y0), interpolation=cv2.INTER_LINEAR)
    hk = (0.42 * halo * opacity)[..., None]
    region[:] = region * (1 - hk) + CREAM * hk
    # frosted glass: blurred background + milky tint
    sm = cv2.resize(region, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
    sm = cv2.GaussianBlur(sm, (0, 0), (3.0 + bg_blur_extra) * cv.f)
    frost = cv2.resize(sm, (X1 - X0, Y1 - Y0), interpolation=cv2.INTER_LINEAR)
    yy = np.linspace(0, 1, Y1 - Y0, dtype=np.float32)[:, None, None]
    tint = np.array([0.996, 0.988, 0.992], np.float32) * (1 - 0.35 * yy) + np.array([0.985, 0.975, 0.995], np.float32) * (0.35 * yy)
    milk = frost * 0.3 + tint * 0.7
    a = (mm * opacity)[..., None]
    region[:] = region * (1 - a) + milk * a
    # frame + tiara
    cv.draw(A[frame_name], plaque_M, view, opacity)
    tiara = A["tiara"]
    tm = T(540 - 471 * K, top_y + 20 - 412 * K)  # key-art point (471, 412) = tiara base centre
    return tm


def render_frame(cv, A, anchors, t, mode="video"):
    cv.rgb[:] = 0
    card = mode == "card"
    if card:
        zoom, cx, cy = 1.0, 540.0, 960.0
    else:
        zoom, cx, cy = hermite(CAMERA, t)
    vw = lambda p: cv.view(zoom, cx, cy, p)

    # --- transitions -------------------------------------------------------
    t_focus = 0.0 if card else 4.0 * bump(t, 16.05, 1.3)  # T3 blur-to-focus
    edge_push = 0.0 if card else 20 * bump(t, 9.5, 1.4) + 12 * bump(t, 21.0, 1.4)

    # --- background: sky, castle, landscape -------------------------------
    drift = -8 + 16 * (t / DURATION)
    cv.draw(A["sky_plate"], T(drift, 0), vw(0.45), border=cv2.BORDER_REPLICATE)
    cv.draw(A["castle"], T(edge_push * 0.4, 0), vw(0.75))
    cv.draw(A["land"], T(0, edge_push * 0.3), vw(0.85))
    if t_focus > 0.3:
        s = t_focus * cv.f
        sm = cv2.resize(cv.rgb, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
        cv.rgb[:] = cv2.resize(cv2.GaussianBlur(sm, (0, 0), s / 2), (cv.W, cv.H), interpolation=cv2.INTER_LINEAR)

    # --- plaque -----------------------------------------------------------
    if card:
        p_op, plaque_M = 1.0, np.eye(3)
        fill, frame, top = "card_fill", "card_frame", 392
    else:
        pin = ease_out((t - 0.9) / 1.3)
        pulse = 0.028 * bump(t, 9.55, 1.6)
        p_op = pin * (1 - ease_in_out((t - 29.2) / 0.8) * 0)  # final fade handled globally
        plaque_M = about(540, 1000, S((0.95 + 0.05 * pin) * (1 + pulse))) @ T(0, 40 * (1 - pin))
        fill, frame, top = "plaque_fill", "plaque_frame", 440
    v1 = vw(1.0)
    tm = plaque_layers(cv, A, v1, plaque_M, fill, frame, top, p_op, bg_blur_extra=t_focus * 0.5)
    if tm is not None:
        tin = 1.0 if card else ease_out((t - 1.35) / 1.0)
        cv.draw(A["tiara"], plaque_M @ T(0, -34 * (1 - tin)) @ tm, v1, tin * p_op)

    # --- text ---------------------------------------------------------------
    if card:
        for name in ["c_bism", "c_walima", "c_title", "c_n1", "c_amp", "c_n2", "c_full",
                     "c_date", "c_vlabel", "c_venue", "c_close"]:
            cv.draw(A[name], np.eye(3), v1)
        for an in ["c_div0", "c_div1", "c_div2s"]:
            d = A["divider_s" if an.endswith("s") or an == "c_div0" else "divider"]
            b = d.box
            ax, ay = anchors[an]
            cv.draw(d, T(ax - (b["x"] + b["w"] / 2), ay - (b["y"] + b["h"] / 2)), v1)
    else:
        for sc in SCENES:
            for (name, t_in, style, dur) in sc["els"]:
                draw_text_element(cv, A, anchors, name, t, t_in, style, dur, sc["t_out"], sc["out"], v1, plaque_M)

    # --- sparkles -------------------------------------------------------------
    draw_sparkles(cv, A, t, v1, strength=1.0 if card else ease_out((t - 2.0) / 1.0), static=card)

    # --- florals (foreground) ------------------------------------------------
    if card:
        tl_M = T(-22, -20)
        br_M = T(18, 22)
    else:
        a_tl = ease_out((t - 0.25) / 2.3)
        a_br = ease_out((t - 0.45) / 2.3)
        sway_tl = 0.55 * math.sin(2 * math.pi * t / 5.6)
        sway_br = 0.45 * math.sin(2 * math.pi * t / 6.3 + 1.0)
        tl_M = T(-300 * (1 - a_tl) - edge_push, -280 * (1 - a_tl) - edge_push) @ about(0, 0, R(sway_tl - 6 * (1 - a_tl)))
        br_M = T(300 * (1 - a_br) + edge_push, 300 * (1 - a_br) + edge_push) @ about(1080, 1920, R(sway_br + 5 * (1 - a_br)))
    cv.draw(A["floral_br"], br_M, vw(1.25))
    cv.draw(A["floral_tl"], tl_M, vw(1.25))

    # --- butterflies ----------------------------------------------------------
    vb = vw(1.3)
    if card:
        for (pos, head, size, o) in [((832, 300), -28, 0.66, 0.92), ((104, 812), 22, 0.58, 0.8), ((800, 1700), -40, 0.5, 0.86)]:
            draw_butterfly(cv, A, pos, head, 0, size, vb, open_amt=o)
    else:
        for i, spec in enumerate(BUTTERFLIES):
            if t < spec["keys"][0][0]:
                continue
            pos, head, freq = butterfly_state(spec, t)
            phase = 2 * math.pi * freq * t + spec["ph"]
            draw_butterfly(cv, A, pos, head, phase, spec["size"], vb)

    if card:
        return

    # --- opening: clean fade-in + cloud fly-through ---------------------------
    wash = 1 - ease_in_out(t / 1.3)
    if wash > 0:
        cv.rgb[:] = cv.rgb * (1 - wash) + CREAM * wash
    clouds = [("cloud_a", -330, -380, 1.5, False), ("cloud_b", 760, -60, 1.6, True), ("cloud_a", -260, 620, 1.7, True),
              ("cloud_b", 820, 1080, 1.6, False), ("cloud_a", 540, 1500, 1.5, False), ("cloud_b", 540, 300, 1.4, True)]
    pc = ease_out((t - 0.15) / 2.6)  # parting starts at once and decelerates
    if t < 2.75:
        for (nm, x, y, s, flip) in clouds:
            a = A[nm]
            b = a.box
            ccx, ccy = b["x"] + b["w"] / 2, b["y"] + b["h"] / 2
            dirx, diry = x - 540, y - 960
            nx, ny = x + dirx * 1.5 * pc, y + diry * 1.5 * pc
            sc = s * (1 + 1.3 * pc)
            M = T(nx, ny) @ S(sc * (-1 if flip else 1), sc) @ T(-ccx, -ccy)
            op = 1 - ease_in_out((t - 0.9) / 1.8)
            cv.draw(a, M, cv.view(1, 540, 960, 1), op, blur=3 + 6 * pc)

    # --- light wash at scene changes ------------------------------------------
    lw = 0.22 * (bump(t, 4.45, 1.2) + bump(t, 9.5, 1.2) + bump(t, 15.9, 1.2) + bump(t, 20.85, 1.2) + bump(t, 25.85, 1.2))
    if lw > 0.003:
        cv.rgb[:] += (RADIAL[cv.f] * lw)[..., None] * (CREAM - cv.rgb)

    # --- ending fade ----------------------------------------------------------
    fo = ease_in_out((t - 29.0) / 1.0)
    if fo > 0:
        cv.rgb[:] = cv.rgb * (1 - fo) + CREAM * fo


CAMERA = [  # t, zoom, centre x, centre y
    (0.0, 1.00, 540, 960), (4.4, 1.05, 540, 975), (9.3, 1.085, 540, 985), (10.2, 1.06, 540, 990),
    (15.6, 1.075, 540, 995), (16.5, 1.06, 540, 990), (20.7, 1.075, 540, 990), (21.5, 1.06, 540, 985),
    (25.8, 1.075, 540, 985), (28.6, 1.0, 540, 960), (30.0, 1.0, 540, 960)]

RADIAL = {}


def make_radial(f):
    W, H = int(1080 * f), int(1920 * f)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((x - W / 2) / W) ** 2 + ((y - H * 0.5) / (H * 0.62)) ** 2)
    RADIAL[f] = np.clip(1 - d / 0.75, 0, 1) ** 1.6


def finish(cv, rng, grain=True):
    out = cv.rgb
    if grain:
        out = out + rng.normal(0, 0.0045, out.shape[:2]).astype(np.float32)[..., None]
    return (np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "video"
    A, anchors = load_assets()
    rng = np.random.default_rng(3)
    os.makedirs(OUT_DIR, exist_ok=True)
    if mode == "card":
        cv = Canvas(2)
        make_radial(2)
        render_frame(cv, A, anchors, 0, mode="card")
        img = finish(cv, rng, grain=False)
        out = os.path.join(OUT_DIR, "02_Wedding_Invitation_Card.png")
        cv2.imwrite(out, cv2.cvtColor(img, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_PNG_COMPRESSION, 6])
        print("wrote", out)
        return
    cv = Canvas(1)
    make_radial(1)
    if mode == "still":
        outdir = os.environ.get("STILL_DIR", os.path.join(ROOT, "build", "stills"))
        os.makedirs(outdir, exist_ok=True)
        for ts in sys.argv[2:]:
            t = float(ts)
            render_frame(cv, A, anchors, t)
            cv2.imwrite(os.path.join(outdir, "t%05.2f.png" % t), cv2.cvtColor(finish(cv, rng), cv2.COLOR_RGB2BGR))
        return
    audio = None
    if "--audio" in sys.argv:
        audio = sys.argv[sys.argv.index("--audio") + 1]
    out = os.path.join(OUT_DIR, "01_Wedding_Invitation_Video.mp4")
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-r", str(FPS), "-i", "-"]
    if audio:
        cmd += ["-i", audio, "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "192k", "-shortest"]
    cmd += ["-c:v", "libx264", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p", "-profile:v", "high",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            "-movflags", "+faststart", out]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    n = int(DURATION * FPS)
    for i in range(n):
        render_frame(cv, A, anchors, i / FPS)
        ff.stdin.write(finish(cv, rng).tobytes())
        if i % 60 == 0:
            print("frame", i, "/", n, flush=True)
    ff.stdin.close()
    ff.wait()
    print("wrote", out)


if __name__ == "__main__":
    main()
