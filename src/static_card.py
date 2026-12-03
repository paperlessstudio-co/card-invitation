"""Render the static 9:16 invitation card (PNG)."""
import os
import sys
import numpy as np
import cv2
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import layers as L  # noqa: E402
from compose import draw, translate, to_uint8  # noqa: E402


def render_static(sprites, texture=0.6):
    dst = L.paper(texture=texture)
    order = ["border"] + [k for k in sprites if k != "border"]
    for k in order:
        s = sprites[k]
        draw(dst, s.img, translate(s.x, s.y))
    return dst


if __name__ == "__main__":
    out_dir = os.path.join(L.ROOT, "output")
    os.makedirs(out_dir, exist_ok=True)
    sp = L.build()
    img = to_uint8(render_static(sp))
    Image.fromarray(img).save(os.path.join(out_dir, "invitation_card_1080x1920.png"), optimize=True)
    # 2x print/share version (Lanczos + light sharpening)
    big = cv2.resize(img, (L.W * 2, L.H * 2), interpolation=cv2.INTER_LANCZOS4)
    blur = cv2.GaussianBlur(big, (0, 0), 1.2)
    big = cv2.addWeighted(big, 1.35, blur, -0.35, 0)
    Image.fromarray(big).save(os.path.join(out_dir, "invitation_card_2160x3840.png"), optimize=True)
    print("saved")
