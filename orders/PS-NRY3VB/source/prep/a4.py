"""A4 plate (1080x1527) from the 9:16 plate: 393 px of plain paper and satin taken out of the middle, flowers untouched. Run in source/."""
import cv2,numpy as np
a=cv2.imread('plates/plate_sage.png').astype(np.float32);H,W=a.shape[:2];h=round(W*297/210);D=H-h
yl,yr,b=947,790,26                                   # join rows (where the cloth folds match best), half blend
x=np.arange(W);j=np.interp(x,[0,170,910,W],[yl,yl,yr,yr])
y=np.arange(h)[:,None];w=np.clip((y-j+b)/(2*b),0,1)[...,None];w=w*w*(3-2*w)
cv2.imwrite('plates/plate_a4.png',np.clip(a[:h]*(1-w)+a[D:]*w,0,255).round().astype(np.uint8))
