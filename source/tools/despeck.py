"""Remove small leftover marks: python despeck.py img.png x0 y0 x1 y1 [...]"""
import sys, cv2, numpy as np
p = sys.argv[1]; v = list(map(int, sys.argv[2:])); im = cv2.imread(p); m = np.zeros(im.shape[:2], np.uint8)
for i in range(0, len(v), 4): m[v[i+1]:v[i+3], v[i]:v[i+2]] = 255
cv2.imwrite(p, cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA))
