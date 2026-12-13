"""Erase the sample text from the W04 static card by rebuilding the 240px flower lattice from neighbouring tiles."""
import os
D = os.path.dirname(os.path.abspath(__file__))
import numpy as np, cv2
from scipy import ndimage as ndi
O=cv2.imread(os.path.join(D, 'src', 'static.jpg')).astype(np.float32)
H,W=O.shape[:2]
g=O.mean(2)
# cream interior: bright pixels connected to centre
bright=(g>200).astype(np.uint8)
bright=cv2.morphologyEx(bright,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8))
lab,n=ndi.label(bright); cream=lab==lab[1000,540]
cream=ndi.binary_fill_holes(cream)
inner=cv2.erode(cream.astype(np.uint8),np.ones((41,41),np.uint8))>0
hp_g=g-cv2.GaussianBlur(g,(0,0),10)
bad=(np.abs(hp_g)>20).astype(np.uint8)
bad=cv2.dilate(bad,np.ones((11,11),np.uint8))>0
# erase zone: below ring top; we'll limit with polygon
zone=np.zeros((H,W),bool)
zone[700:1690,:]=True
zone[470:620,470:620]=True   # monogram letters
zone&=inner
# don't touch corner flower areas
zone[1640:,:300]=False; zone[1640:,780:]=False
M=zone&bad
# grow mask a bit
M=cv2.dilate(M.astype(np.uint8),np.ones((5,5),np.uint8))>0
M&=inner
valid=inner&~bad
valid[1660:,:]=False  # avoid bottom flowers/songket
# lowpass via normalized conv
def ncblur(img,w,s):
    num=cv2.GaussianBlur(img*w[...,None],(0,0),s); den=cv2.GaussianBlur(w.astype(np.float32),(0,0),s)[...,None]
    return num/np.maximum(den,1e-4)
LP=ncblur(O,valid.astype(np.float32),18)
HP=O-LP
P=240
yy,xx=np.nonzero(M)
cands=[]
for i in range(-7,8):
  for j in range(-4,5):
    if i==0 and j==0: continue
    cy=yy+i*P; cx=xx+j*P
    ok=(cy>=0)&(cy<H)&(cx>=0)&(cx<W)
    cyc=np.clip(cy,0,H-1); cxc=np.clip(cx,0,W-1)
    ok&=valid[cyc,cxc]
    v=HP[cyc,cxc].copy(); v[~ok]=np.nan
    cands.append(v)
C=np.stack(cands)  # K,N,3
medv=np.nanmedian(C,axis=0)
print('nan frac', np.isnan(medv[:,0]).mean())
med=np.zeros_like(HP); med[yy,xx]=np.nan_to_num(medv)
fill=LP+np.nan_to_num(med)
out=O.copy()
# feather
Mf=cv2.GaussianBlur(M.astype(np.float32),(0,0),1.5)[...,None]
out=out*(1-Mf)+fill*Mf
cv2.imwrite(os.path.join(D, 'plates', 'static_clean.png'), np.clip(out, 0, 255).astype(np.uint8))

