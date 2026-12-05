"""Build the two PDF deliverables.
usage: python3 src/make_pdfs.py <static.png> <stills_dir> <out_static.pdf> <out_video.pdf>

Static PDF : one page, the static invitation image at 300 dpi (2160x3240 -> 7.2 x 10.8 in).
Video PDF  : full-bleed key frames of the video in sequence + a closing overview page.
"""
import io
import sys
from pathlib import Path

from PIL import Image
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parent.parent
F = ROOT / "assets" / "fonts"
pdfmetrics.registerFont(TTFont("Script", str(F / "GreatVibes-400-normal.ttf")))
pdfmetrics.registerFont(TTFont("Corm", str(F / "CormorantGaramond-500-normal.ttf")))
pdfmetrics.registerFont(TTFont("CormSB", str(F / "CormorantGaramond-600-normal.ttf")))

static_png, stills, out_static, out_video = sys.argv[1], Path(sys.argv[2]), sys.argv[3], sys.argv[4]
PW, PH = 7.2 * 72, 10.8 * 72          # 2:3 page, points
INK = (91 / 255, 60 / 255, 39 / 255)
SOFT = (122 / 255, 90 / 255, 64 / 255)
PAPER = (244 / 255, 236 / 255, 220 / 255)

# ---------------- static PDF ----------------
c = canvas.Canvas(out_static, pagesize=(PW, PH))
c.setTitle("Majlis Pertunangan · Aqeelah & Daniyal")
c.setAuthor("Digital invitation")
c.drawImage(static_png, 0, 0, PW, PH)
c.showPage()
c.save()

# ---------------- video PDF ----------------
SCENES = [
    ("t_0.3.png", "1", "The Garden Door"),
    ("t_2.png", "2", "The Doors Open"),
    ("t_13.png", "3", "Majlis Pertunangan"),
    ("t_14.9.png", "4", "Into the Clouds"),
    ("t_24.png", "5", "Doa"),
    ("t_31.5.png", "6", "Save the Date"),
    ("t_37.png", "7", "Finale"),
]


def jpeg_reader(path, q=92):
    im = Image.open(path).convert("RGB")
    b = io.BytesIO()
    im.save(b, "JPEG", quality=q, optimize=True)
    b.seek(0)
    return ImageReader(b), im


c = canvas.Canvas(out_video, pagesize=(PW, PH))
c.setTitle("Video Invitation · Aqeelah & Daniyal")
c.setAuthor("Digital invitation")
thumbs = []
for fname, num, title in SCENES:
    rd, im = jpeg_reader(stills / fname)
    thumbs.append((im, num, title))
    c.drawImage(rd, 0, 0, PW, PH)
    # discreet scene marker in the bottom corner
    c.setFillColorRGB(1, 1, 1, alpha=0.55)
    c.roundRect(PW - 74, 14, 60, 20, 10, stroke=0, fill=1)
    c.setFillColorRGB(*INK)
    c.setFont("CormSB", 10)
    c.drawCentredString(PW - 44, 20.5, f"{num} / {len(SCENES)}")
    c.showPage()

# overview page
c.setFillColorRGB(*PAPER)
c.rect(0, 0, PW, PH, stroke=0, fill=1)
c.setFillColorRGB(*INK)
c.setFont("Script", 44)
c.drawCentredString(PW / 2, PH - 78, "Aqeelah & Daniyal")
c.setFont("CormSB", 11)
c.setFillColorRGB(*SOFT)
c.drawCentredString(PW / 2, PH - 102, "MAJLIS PERTUNANGAN  ·  12 . 12 . 26  ·  VIDEO SEQUENCE")
cols, gap = 4, 12
tw = (PW - 2 * 36 - (cols - 1) * gap) / cols
th = tw * 1.5
rows_n = (len(SCENES) + cols - 1) // cols
block = rows_n * th + (rows_n - 1) * 48
y0 = (PH - 120 + 60) / 2 + block / 2 - th   # centre the grid between header and footer
for i, (im, num, title) in enumerate(thumbs):
    r, k = divmod(i, cols)
    x = 36 + k * (tw + gap)
    if r == 1:  # centre the second row
        x += (cols - (len(thumbs) - cols)) * (tw + gap) / 2
    y = y0 - r * (th + 48)
    small = im.resize((int(tw * 4), int(th * 4)), Image.LANCZOS)
    b = io.BytesIO()
    small.save(b, "JPEG", quality=88)
    b.seek(0)
    c.setFillColorRGB(0.84, 0.80, 0.70)
    c.rect(x - 1.5, y - 1.5, tw + 3, th + 3, stroke=0, fill=1)
    c.drawImage(ImageReader(b), x, y, tw, th)
    c.setFillColorRGB(*INK)
    c.setFont("CormSB", 10.5)
    c.drawCentredString(x + tw / 2, y - 16, f"{num}  ·  {title}")
c.setFillColorRGB(*SOFT)
c.setFont("Corm", 11)
c.drawCentredString(PW / 2, 40, "Sabtu · 3 Rejab 1448H  ·  10 Pagi – 2 Petang  ·  Kediaman Pihak Perempuan")
c.showPage()
c.save()
print("ok")
