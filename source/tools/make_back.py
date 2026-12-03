"""Inpaint the frame + rose areas out of the text-free artwork to get the BACK parallax plate."""
import sys, cv2, numpy as np
from PIL import Image
from simple_lama_inpainting import SimpleLama
clean, fmask, rmask, out = sys.argv[1:5]
img = Image.open(clean).convert('RGB')
f = cv2.imread(fmask, 0); r = cv2.imread(rmask, 0)
m = cv2.dilate(f, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))) | cv2.dilate(r, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
res = SimpleLama()(img, Image.fromarray(m)).crop((0, 0, img.size[0], img.size[1]))
o = np.asarray(img).astype(np.float32); rr = np.asarray(res).astype(np.float32)
a = cv2.GaussianBlur(m, (9, 9), 0)[..., None] / 255.
Image.fromarray((rr * a + o * (1 - a)).astype(np.uint8)).save(out)
