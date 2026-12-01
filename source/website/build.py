"""Build the single-file website (index.html at repo root) from template.html + assets.

Usage:  python3 source/website/build.py
All images and the music are embedded as base64, so index.html works on its own
(GitHub Pages serves it from the repo root).
"""
import base64, os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
A = os.path.join(HERE, "assets")

def b64(name):
    with open(os.path.join(A, name), "rb") as fh:
        return base64.b64encode(fh.read()).decode()

html = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
for key, fname in {"CARD": "card.jpg", "SILK": "silk.jpg", "BLANK": "blank.jpg",
                   "SEAL": "seal.png", "MUSIC": "music.mp3"}.items():
    html = html.replace("{{" + key + "}}", b64(fname))
assert "{{" not in html, "unfilled placeholder left in template"
out = os.path.join(REPO, "index.html")
open(out, "w", encoding="utf-8").write(html)
print("wrote", out, len(html) // 1024, "KB")
