"""Premultiplied-alpha compositing helpers shared by the static card and the video."""
import numpy as np
import cv2


def affine(sx=1.0, sy=None, rot=0.0, tx=0.0, ty=0.0, ax=0.0, ay=0.0):
    """3x3 matrix: scale/rotate about anchor (ax, ay), then translate."""
    sy = sx if sy is None else sy
    c, s = np.cos(rot), np.sin(rot)
    A = np.array([[c * sx, -s * sy, 0], [s * sx, c * sy, 0], [0, 0, 1]], np.float64)
    T1 = np.array([[1, 0, -ax], [0, 1, -ay], [0, 0, 1]], np.float64)
    T2 = np.array([[1, 0, ax + tx], [0, 1, ay + ty], [0, 0, 1]], np.float64)
    return T2 @ A @ T1


def translate(tx, ty):
    return np.array([[1, 0, tx], [0, 1, ty], [0, 0, 1]], np.float64)


def draw(dst, img, M, opacity=1.0, additive=False):
    """Warp sprite `img` (premultiplied, local coords) by 3x3 M onto dst in place."""
    if opacity <= 0.001:
        return
    Hd, Wd = dst.shape[:2]
    h, w = img.shape[:2]
    corners = np.array([[0, 0, 1], [w, 0, 1], [0, h, 1], [w, h, 1]], np.float64).T
    pc = M @ corners
    x0 = int(np.floor(pc[0].min())) - 2
    y0 = int(np.floor(pc[1].min())) - 2
    x1 = int(np.ceil(pc[0].max())) + 2
    y1 = int(np.ceil(pc[1].max())) + 2
    x0c, y0c, x1c, y1c = max(x0, 0), max(y0, 0), min(x1, Wd), min(y1, Hd)
    if x1c <= x0c or y1c <= y0c:
        return
    Mroi = translate(-x0c, -y0c) @ M
    out = cv2.warpAffine(img, Mroi[:2], (x1c - x0c, y1c - y0c), flags=cv2.INTER_LINEAR,
                         borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    if opacity != 1.0:
        out *= opacity
    roi = dst[y0c:y1c, x0c:x1c]
    if additive:
        roi[..., :3] += out[..., :3]
    else:
        a = out[..., 3:4] * (1.0 / 255.0)
        roi *= (1.0 - a)
        roi += out


def to_uint8(dst):
    return np.clip(dst[..., :3] + 0.5, 0, 255).astype(np.uint8)
