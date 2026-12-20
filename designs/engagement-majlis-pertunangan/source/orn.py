"""Vector ornament toolkit: tapered scrolls, pointed leaves, flicks.
All shapes are filled paths (no strokes) so they read like cut/printed filigree."""
import math

def f(v):
    return f"{v:.2f}"

def ribbon(pts, widths, caps=True):
    """Closed outline of a centre-line with per-point width (full width)."""
    n = len(pts)
    L, R = [], []
    for i in range(n):
        a = pts[max(i - 1, 0)]
        b = pts[min(i + 1, n - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        d = math.hypot(dx, dy) or 1
        nx, ny = -dy / d, dx / d
        w = widths[i] / 2
        L.append((pts[i][0] + nx * w, pts[i][1] + ny * w))
        R.append((pts[i][0] - nx * w, pts[i][1] - ny * w))
    poly = L + R[::-1]
    d = "M" + " L".join(f"{f(x)},{f(y)}" for x, y in poly) + "Z"
    if caps:
        for i in (0, n - 1):
            if widths[i] > 0.6:
                d += circle(pts[i][0], pts[i][1], widths[i] / 2)
    return d

def circle(cx, cy, r):
    return (f"M{f(cx - r)},{f(cy)} a{f(r)},{f(r)} 0 1,0 {f(2 * r)},0 "
            f"a{f(r)},{f(r)} 0 1,0 {f(-2 * r)},0Z")

def bez(p0, p1, p2, p3, n=40):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                    u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]))
    return out

def spiral_pts(cx, cy, r0, r1, a0, a1, n=60):
    out = []
    for i in range(n + 1):
        t = i / n
        r = r0 + (r1 - r0) * t
        a = math.radians(a0 + (a1 - a0) * t)
        out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return out

def taper(n, w0, w1, ease=1.0):
    return [w0 + (w1 - w0) * ((i / n) ** ease) for i in range(n + 1)]

def swell(n, w0, wmax, w1):
    """Thin -> thick in the middle -> thin (calligraphic stroke)."""
    out = []
    for i in range(n + 1):
        t = i / n
        s = math.sin(math.pi * t)
        base = w0 + (w1 - w0) * t
        out.append(base + (wmax - base) * s)
    return out

def scroll(cx, cy, r0, r1, a0, a1, w0, w1, ball=0, n=70):
    """A C/spiral scroll; optional ball terminal at the inner end."""
    pts = spiral_pts(cx, cy, r0, r1, a0, a1, n)
    d = ribbon(pts, taper(n, w0, w1))
    if ball:
        d += circle(pts[-1][0], pts[-1][1], ball)
    return d

def leaf(base, tip, w, bend=0.0, fat=0.5):
    """Pointed leaf from base to tip. bend shifts the belly sideways (asym)."""
    bx, by = base
    tx, ty = tip
    dx, dy = tx - bx, ty - by
    L = math.hypot(dx, dy) or 1
    nx, ny = -dy / L, dx / L
    mx, my = bx + dx * fat, by + dy * fat
    c1 = (mx + nx * w * (1 + bend), my + ny * w * (1 + bend))
    c2 = (mx - nx * w * (1 - bend), my - ny * w * (1 - bend))
    return (f"M{f(bx)},{f(by)} Q{f(c1[0])},{f(c1[1])} {f(tx)},{f(ty)} "
            f"Q{f(c2[0])},{f(c2[1])} {f(bx)},{f(by)}Z")

def lozenge(cx, cy, hw, hh):
    return (f"M{f(cx - hw)},{f(cy)} Q{f(cx)},{f(cy - hh * 0.9)} {f(cx)},{f(cy - hh)} "
            f"Q{f(cx)},{f(cy - hh * 0.9)} {f(cx + hw)},{f(cy)} "
            f"Q{f(cx)},{f(cy + hh * 0.9)} {f(cx)},{f(cy + hh)} "
            f"Q{f(cx)},{f(cy + hh * 0.9)} {f(cx - hw)},{f(cy)}Z")

def diamond(cx, cy, hw, hh):
    return (f"M{f(cx - hw)},{f(cy)} L{f(cx)},{f(cy - hh)} L{f(cx + hw)},{f(cy)} "
            f"L{f(cx)},{f(cy + hh)}Z")

def flick(p0, p1, p2, p3, w_end, w_start=0.6, n=40):
    """Comma / paisley flick: thin start, swelling to a round bulb."""
    pts = bez(p0, p1, p2, p3, n)
    return ribbon(pts, taper(n, w_start, w_end, 1.6))

def stem(p0, p1, p2, p3, w0, w1, n=50, caps=True):
    pts = bez(p0, p1, p2, p3, n)
    return ribbon(pts, taper(n, w0, w1), caps)

def lobed_leaf(base, tip, w, lobes=3):
    """Acanthus-like leaf: a main pointed leaf + side lobes."""
    d = leaf(base, tip, w, 0, 0.45)
    bx, by = base
    tx, ty = tip
    dx, dy = tx - bx, ty - by
    L = math.hypot(dx, dy)
    ux, uy = dx / L, dy / L
    nx, ny = -uy, ux
    for k in range(1, lobes):
        t = 0.25 + 0.22 * k
        px, py = bx + dx * t, by + dy * t
        for s in (1, -1):
            q = (px + nx * s * w * 1.1 + ux * L * 0.12, py + ny * s * w * 1.1 + uy * L * 0.12)
            d += leaf((px, py), q, w * 0.35)
    return d


def mirror4(d):
    """Return SVG group markup repeating d in four quadrants about (0,0)."""
    return (f'<path d="{d}"/><path d="{d}" transform="scale(-1,1)"/>'
            f'<path d="{d}" transform="scale(1,-1)"/><path d="{d}" transform="scale(-1,-1)"/>')

def mirror2(d):
    return f'<path d="{d}"/><path d="{d}" transform="scale(-1,1)"/>'


# ---------------------------------------------------------------- damask tile
def damask_quarter():
    """Upper-right quarter (x>0, y<0) of a 4-fold filigree tile, 340 x 290."""
    p = []
    # centre kite petals
    p.append(leaf((5, -5), (42, -42), 15, 0, 0.62))
    # heart pairs on both axes
    p.append(scroll(17, -62, 17, 5, 180, 515, 7.6, 4.2, ball=6.6))
    p.append(scroll(62, -17, 17, 5, 90, -245, 7.6, 4.2, ball=6.6))
    p.append(leaf((0, -40), (0, -24), 5))
    p.append(leaf((40, 0), (24, 0), 5))
    # big quadrant C-scroll
    p.append(scroll(98, -84, 33, 9, 165, -190, 9.0, 4.6, ball=8.0))
    p.append(flick((44, -44), (56, -50), (60, -64), (66, -76), 10))
    p.append(leaf((122, -60), (150, -42), 10, 0.2, 0.5))
    p.append(leaf((76, -110), (60, -138), 10, -0.2, 0.5))
    # fleur on horizontal axis
    p.append(leaf((124, 0), (170, 0), 18, 0, 0.42))
    p.append(leaf((126, -6), (158, -26), 9.5, 0.2, 0.5))
    # fleur on vertical axis
    p.append(leaf((0, -104), (0, -138), 13, 0, 0.42))
    p.append(leaf((4, -106), (22, -130), 8, -0.2, 0.5))
    # corner three-leaf spike
    p.append(leaf((134, -112), (170, -144), 15, 0, 0.45))
    p.append(leaf((136, -116), (138, -146), 8, 0.2, 0.5))
    p.append(leaf((138, -110), (170, -114), 8, -0.2, 0.5))
    p.append(flick((112, -100), (120, -104), (126, -108), (132, -112), 5))
    # small curls + dots
    p.append(scroll(140, -66, 9, 3, 120, -200, 4.6, 2.8, ball=4.4))
    p.append(circle(46, -96, 5.2))
    p.append(circle(96, -38, 5.2))
    p.append(circle(30, -30, 3.0))
    return "".join(p)

def damask_tile():
    return mirror4(damask_quarter())


# ---------------------------------------------------------------- lace border
def lace_unit():
    """One repeat (height 72) of the narrow lace strip; x from 0 (inner) to 62."""
    p = []
    # big C scroll opening to the right
    p.append(scroll(22, 26, 16, 4, 290, 20, 5.6, 3.0, ball=5))
    p.append(flick((8, 10), (6, 0), (12, -6), (20, -8), 6.5))
    # crown fleur pointing right
    p.append(leaf((40, 36), (64, 36), 8, 0, 0.45))
    p.append(leaf((42, 33), (56, 24), 3.6))
    p.append(leaf((42, 39), (56, 48), 3.6))
    # little heart / double curl
    p.append(scroll(24, 58, 7, 2.5, 200, 470, 3.4, 2.2, ball=3.2))
    p.append(scroll(24, 58, 7, 2.5, -20, -290, 3.4, 2.2, ball=3.2))
    p.append(circle(46, 60, 2.4))
    return "".join(p)


# ---------------------------------------------------------------- divider
def divider_half():
    """Right half of a horizontal divider centred at 0, total width ~620."""
    p = []
    # centre cluster: two curls back to back
    p.append(scroll(16, 0, 10, 3, 180, 520, 3.0, 2.0, ball=3.0))
    p.append(scroll(40, 0, 10, 3, 0, -340, 3.0, 2.0, ball=3.0))
    p.append(circle(0, -9, 2.4))
    p.append(circle(0, 9, 2.4))
    p.append(leaf((-2, 0), (6, 0), 2.2))
    # dart (lozenge pointing outward)
    p.append(f"M54,0 Q72,-12 92,-12 Q120,-8 150,0 Q120,8 92,12 Q72,12 54,0Z")
    # thin rule
    p.append(f"M150,-1.1 L262,-1.1 L262,1.1 L150,1.1Z")
    # end ornament: S-curl pair
    p.append(scroll(282, 0, 11, 3, 180, 520, 3.0, 2.0, ball=3.0))
    p.append(scroll(300, -2, 8, 2.5, 90, -230, 2.6, 1.8, ball=2.6))
    p.append(leaf((304, 6), (312, 12), 2.6))
    return "".join(p)


# ---------------------------------------------------------------- corner
def corner():
    """Baroque corner flourish ~ (0..380, 0..380), corner at (0,0).
    Returns (half, once): half is mirrored about y=x, once is drawn a single time."""
    h = []
    # top arm, rising from the shared base on the diagonal
    h.append(stem((80, 80), (96, 42), (170, 30), (250, 46), 20, 9))
    h.append(stem((250, 46), (300, 56), (340, 50), (358, 30), 9, 3.5))
    h.append(scroll(346, 28, 13, 3.5, 60, -250, 4.6, 2.6, ball=5.4))
    # paisley drops sitting on the arm, tails sweeping back toward the corner
    h.append(flick((104, 6), (128, -6), (152, 8), (150, 34), 18))
    h.append(flick((164, 0), (186, -8), (206, 6), (204, 30), 16))
    h.append(flick((222, 8), (240, 2), (256, 14), (254, 36), 13))
    h.append(leaf((270, 52), (300, 20), 12, 0.25, 0.5))
    h.append(leaf((304, 54), (334, 32), 9, 0.2, 0.5))
    h.append(circle(126, 24, 5.4))
    h.append(circle(180, 20, 4.6))
    # heart: two fat lobes hanging below the arm
    h.append(leaf((286, 58), (296, 108), 19, 0.45, 0.5))
    h.append(leaf((286, 58), (334, 90), 15, -0.4, 0.5))
    # curls under the arm
    h.append(scroll(222, 80, 14, 4, 250, 570, 6.4, 3.2, ball=6.4))
    h.append(scroll(160, 70, 10, 3, 200, -100, 4.6, 2.6, ball=4.6))
    # volute in the corner
    h.append(scroll(72, 44, 20, 6, 110, -200, 9, 4.5, ball=8))
    half = "".join(h)
    c = []
    # inner branch: one curving stem with alternating fat leaves and a bud
    c.append(stem((86, 86), (126, 104), (160, 146), (176, 204), 13, 5))
    c.append(leaf((176, 204), (182, 250), 15, 0, 0.5))
    c.append(leaf((176, 204), (160, 236), 7, 0, 0.5) + leaf((176, 204), (198, 234), 7, 0, 0.5))
    for base, tip, w, bend in [((118, 102), (152, 76), 15, 0.35), ((112, 104), (98, 146), 14, -0.35),
                               ((150, 136), (196, 126), 14, 0.35), ((150, 140), (124, 176), 12, -0.35),
                               ((170, 180), (206, 182), 10, 0.3)]:
        c.append(leaf(base, tip, w, bend, 0.45))
    c.append(circle(196, 96, 6.4))
    c.append(circle(96, 200, 6.4))
    c.append(circle(150, 210, 4.4))
    return half, "".join(c)

# ---------------------------------------------------------------- calligraphy
def catmull(pts, n=16):
    out = []
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t +
                                    (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 +
                                    (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    out.append(pts[-1])
    return out

def nib(pts, width, angle=-38, minw=2.2, taper_in=0.12, taper_out=0.18):
    """Broad-nib pen stroke along a Catmull-Rom spline."""
    c = catmull(pts)
    n = len(c) - 1
    a = math.radians(angle)
    ws = []
    for i in range(n + 1):
        p, q = c[max(i - 1, 0)], c[min(i + 1, n)]
        d = math.atan2(q[1] - p[1], q[0] - p[0])
        w = minw + width * abs(math.sin(d - a))
        t = i / n
        if t < taper_in:
            w *= 0.25 + 0.75 * (t / taper_in)
        if t > 1 - taper_out:
            w *= max(0.05, (1 - t) / taper_out)
        ws.append(w)
    return ribbon(c, ws, caps=False)

def monogram():
    """Twisting Diwani-style monogram: heh loop over two intertwined alif strands. ~200 x 520."""
    p = []
    # heh loop with a flame tip rising to the upper right
    p.append(nib([(-28, -112), (-34, -150), (-14, -186), (18, -192), (40, -168), (36, -130),
                  (10, -112), (-6, -138), (10, -176), (40, -214), (62, -250)], 36,
                 taper_in=0.08, taper_out=0.18))
    # strand A
    p.append(nib([(-28, -118), (-40, -70), (-14, -18), (26, 34), (40, 96), (14, 156), (-22, 206),
                  (-44, 248)], 42, taper_in=0.04, taper_out=0.3))
    # strand B
    p.append(nib([(40, -150), (40, -96), (16, -36), (-22, 22), (-40, 84), (-20, 146), (14, 200),
                  (40, 262)], 42, taper_in=0.25, taper_out=0.3))
    # hamza (small 'ain-like curl) at the upper left
    p.append(nib([(-34, -232), (-50, -240), (-62, -228), (-52, -214), (-34, -212), (-58, -198),
                  (-72, -186)], 16, minw=2.0, taper_in=0.05, taper_out=0.3))
    return "".join(p)
