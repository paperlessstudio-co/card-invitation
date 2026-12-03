"""Render the static Gender Reveal card from its layers."""
import os
import sys
import numpy as np
import cv2
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import layers as L  # noqa: E402
import reveal_layers as GL  # noqa: E402
from compose import draw, translate, to_uint8  # noqa: E402


def render(sp, paper):
    dst = paper.copy()
    for k, s in sp.items():
        draw(dst, s.img, translate(s.x, s.y))
    return dst


if __name__ == "__main__":
    out = os.path.join(L.ROOT, "output", "reveal")
    os.makedirs(out, exist_ok=True)
    sp, paper, halves, box = GL.build()
    img = to_uint8(render(sp, paper))
    Image.fromarray(img).save(os.path.join(out, "invitation_card_1080x1920.png"), optimize=True)
    if "--debug" in sys.argv:
        print("mean abs diff vs reference:", np.abs(img.astype(float) - GL.load_ref()).mean())
        Image.fromarray(to_uint8(paper)).save(os.path.join(out, "_paper.png"))
    big = cv2.resize(img, (L.W * 2, L.H * 2), interpolation=cv2.INTER_LANCZOS4)
    blur = cv2.GaussianBlur(big, (0, 0), 1.2)
    Image.fromarray(cv2.addWeighted(big, 1.35, blur, -0.35, 0)).save(os.path.join(out, "invitation_card_2160x3840.png"), optimize=True)
    print("saved")
