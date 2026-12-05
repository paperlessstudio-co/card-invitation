"""Build a labelled storyboard sheet from rendered frames.
usage: python3 src/storyboard.py <frames_dir> <fps> <out.jpg>
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
frames, fps, out = Path(sys.argv[1]), float(sys.argv[2]), sys.argv[3]
F = ROOT / "assets" / "fonts"
f_title = ImageFont.truetype(str(F / "GreatVibes-400-normal.ttf"), 92)
f_cap = ImageFont.truetype(str(F / "CormorantGaramond-600-normal.ttf"), 30)
f_txt = ImageFont.truetype(str(F / "CormorantGaramond-500-normal.ttf"), 26)

SHOTS = [
    (0.3, "1 · Garden door", "Closed ivy door, light flash in"),
    (1.9, "1 · Doors swing open", "3D swing on the hinges"),
    (2.6, "1 · Through the doorway", "Camera pushes into the meadow"),
    (5.9, "2 · Title & names", "Soft L→R wipe, sprig grows"),
    (8.3, "2 · Names complete", "Trees sway, leaves drift"),
    (13.0, "2 · Cover complete", "Date, day, masa, venue"),
    (15.3, "3 · Cloud transition", "Watercolour clouds roll in"),
    (17.0, "3 · Mist clears", "Misty veil, trees faint"),
    (21.0, "4 · Bismillah & doa", "Lines wipe in one by one"),
    (24.6, "4 · Names & save the date", "Full names, script title"),
    (28.6, "4 · Calendar", "Ring draws around 12 + heart"),
    (36.5, "5 · Finale", "Cover returns, golden glow"),
]
cols, tw = 6, 300
th = int(tw * 1.5)
pad, lab = 26, 92
W = cols * tw + (cols + 1) * pad
rows = (len(SHOTS) + cols - 1) // cols
H = 170 + rows * (th + lab + pad) + pad
sheet = Image.new("RGB", (W, H), (244, 236, 220))
d = ImageDraw.Draw(sheet)
d.text((W // 2, 80), "Aqeelah & Daniyal · Storyboard (Draft v1)", font=f_title, fill=(91, 60, 39), anchor="mm")
d.text((W // 2, 140), "Majlis Pertunangan · 39 s · music: Masih Cinta (instrumental)", font=f_txt, fill=(122, 90, 64), anchor="mm")
for i, (t, cap, sub) in enumerate(SHOTS):
    n = int(round(t * fps))
    im = Image.open(frames / f"f_{n:05d}.jpg").convert("RGB").resize((tw, th), Image.LANCZOS)
    x = pad + (i % cols) * (tw + pad)
    y = 170 + (i // cols) * (th + lab + pad)
    d.rectangle([x - 3, y - 3, x + tw + 2, y + th + 2], fill=(214, 205, 180))
    sheet.paste(im, (x, y))
    d.text((x, y + th + 12), f"{t:.1f}s  {cap}", font=f_cap, fill=(91, 60, 39))
    d.text((x, y + th + 50), sub, font=f_txt, fill=(122, 90, 64))
sheet.save(out, quality=90)
print(out, sheet.size)
