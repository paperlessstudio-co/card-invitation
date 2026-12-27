"""Trim a rendered card to exact A4 at 300 dpi (2480x3508). python3 a4_finish.py file.png ..."""
import sys
from PIL import Image
for f in sys.argv[1:]:
    Image.open(f).convert('RGB').crop((0,0,2480,3508)).save(f,dpi=(300,300))
