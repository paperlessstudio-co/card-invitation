"""Replace the date printed on the original card with a new one.

Usage:  python3 make_date.py "5 / 12 / 2026"
Reads   assets/card_orig.png (the customer's original card, 1080x1920)
Writes  assets/card.png       (same card, new date drawn in matching Cinzel style)
Then run:  python3 inpaint.py assets   to rebuild blank.png / textmask.png / boxes.json
"""
import os, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(ROOT, "assets")
txt = sys.argv[1] if len(sys.argv) > 1 else "5 / 12 / 2026"

orig = np.asarray(Image.open(f"{A}/card_orig.png").convert("RGB")).astype(np.float32)
x0, y0, x1, y1 = 330, 1240, 800, 1310          # date box on the card
reg = orig[y0:y1, x0:x1]; lum = reg.mean(-1)
ink = reg[lum < lum.min() + 25].mean(0)        # sample the printed ink colour
rows = np.where((lum < 150).any(1))[0]; cols = np.where((lum < 150).any(0))[0]
ocx = (cols.min() + cols.max()) / 2 + x0; ocy = (rows.min() + rows.max()) / 2 + y0
ow = cols.max() - cols.min()

# erase old date
img = cv2.cvtColor(orig.astype(np.uint8), cv2.COLOR_RGB2BGR)
m = np.zeros(orig.shape[:2], np.uint8)
m[y0:y1, x0:x1] = ((lum < 200) * 255).astype(np.uint8)
m = cv2.dilate(m, np.ones((7, 7), np.uint8))
bl = cv2.cvtColor(cv2.inpaint(img, m, 6, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB).astype(np.float32)
out = orig.copy(); out[y0:y1, x0:x1] = bl[y0:y1, x0:x1]

# draw new date, tracking chosen so total width matches the original
f = ImageFont.truetype(os.path.join(ROOT, "fonts", "Cinzel500.ttf"), 50)
def render(track):
    im = Image.new("L", (1000, 160), 0); d = ImageDraw.Draw(im); x = 10
    for ch in txt:
        d.text((x, 30), ch, font=f, fill=255); x += f.getlength(ch) + (track if ch != " " else track * 0.6)
    return np.asarray(im).astype(np.float32) / 255
for tr in np.arange(0, 40, 0.5):
    a = render(tr); c = np.where((a > 0.5).any(0))[0]
    if c.max() - c.min() >= ow: break
r = np.where((a > 0.5).any(1))[0]
a = a[r.min() - 6:r.max() + 7, c.min() - 6:c.max() + 7]
h, w = a.shape
ox, oy = int(round(ocx - w / 2)), int(round(ocy - h / 2))
al = np.zeros(out.shape[:2], np.float32); al[oy:oy + h, ox:ox + w] = a
noise = np.random.default_rng(3).normal(1, 0.05, al.shape)
out = out * (1 - al[..., None] * 0.95) + ink[None, None, :] * noise[..., None] * al[..., None] * 0.95
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(f"{A}/card.png")
print("wrote", f"{A}/card.png", "with date", txt)
