"""Render the static Megat Arrash card (PNG) from its layers."""
import os
import sys
import numpy as np
import cv2
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import layers as L  # noqa: E402
import megat_layers as M  # noqa: E402
from compose import draw, translate, to_uint8  # noqa: E402


def render(sp, paper):
    dst = paper.copy()
    order = ["frame"] + [k for k in sp if k.startswith("cloud")] + [k for k in sp if k != "frame" and not k.startswith("cloud")]
    for k in order:
        s = sp[k]
        draw(dst, s.img, translate(s.x, s.y))
    return dst


if __name__ == "__main__":
    out = os.path.join(L.ROOT, "output", "megat")
    os.makedirs(out, exist_ok=True)
    sp, paper = M.build()
    img = to_uint8(render(sp, paper))
    Image.fromarray(img).save(os.path.join(out, "invitation_card_1080x1920.png"), optimize=True)
    if "--debug" in sys.argv:
        Image.fromarray(to_uint8(paper)).save(os.path.join(out, "_plate.png"))
        ref = M.load_ref()
        print("mean abs diff vs reference:", np.abs(img.astype(float) - ref).mean())
    big = cv2.resize(img, (L.W * 2, L.H * 2), interpolation=cv2.INTER_LANCZOS4)
    blur = cv2.GaussianBlur(big, (0, 0), 1.2)
    big = cv2.addWeighted(big, 1.35, blur, -0.35, 0)
    Image.fromarray(big).save(os.path.join(out, "invitation_card_2160x3840.png"), optimize=True)
    print("saved")
