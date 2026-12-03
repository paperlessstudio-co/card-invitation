"""Render the static Muhammad Rayyan (Aqiqah) card from its layers."""
import os
import sys
import numpy as np
import cv2
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import layers as L  # noqa: E402
import rayyan_layers as RL  # noqa: E402
from compose import draw, translate, to_uint8  # noqa: E402


def render(sp, card, back):
    dst = back.copy()
    draw(dst, card, translate(0, 0))
    for k, s in sp.items():
        draw(dst, s.img, translate(s.x, s.y))
    return dst


if __name__ == "__main__":
    out = os.path.join(L.ROOT, "output", "rayyan")
    os.makedirs(out, exist_ok=True)
    sp, card, back, arch = RL.build()
    img = to_uint8(render(sp, card, back))
    Image.fromarray(img).save(os.path.join(out, "invitation_card_1080x1920.png"), optimize=True)
    if "--debug" in sys.argv:
        print("mean abs diff vs reference:", np.abs(img.astype(float) - RL.load_ref()).mean())
        Image.fromarray(to_uint8(back)).save(os.path.join(out, "_back.png"))
        Image.fromarray(to_uint8(card)).save(os.path.join(out, "_card.png"))
    big = cv2.resize(img, (L.W * 2, L.H * 2), interpolation=cv2.INTER_LANCZOS4)
    blur = cv2.GaussianBlur(big, (0, 0), 1.2)
    Image.fromarray(cv2.addWeighted(big, 1.35, blur, -0.35, 0)).save(os.path.join(out, "invitation_card_2160x3840.png"), optimize=True)
    print("saved")
