"""Sample text off the E04 card: pages differ, so each spot is taken from a page with no text there."""
import numpy as np, cv2
D='e04/public/portfolio/E04/'
P=[cv2.imread(D+f'{n}.webp').astype(np.float32) for n in('invitation','page-2','page-3')]
H,W=P[0].shape[:2]
# paper interior polygon (safe zone where text sits)
poly=np.array([[345,400],[270,520],[190,590],[125,700],[120,1500],[165,1590],[330,1640],[620,1640],[760,1560],[850,1480],[900,1330],[960,1230],[965,480],[900,330],[540,330],[480,345],[380,370]])
zone=np.zeros((H,W),np.uint8);cv2.fillPoly(zone,[poly],255)
out_w=np.zeros((H,W),np.float32);acc=np.zeros_like(P[0])
K=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17))
masks=[]
for i,p in enumerate(P):
    base=np.dstack([cv2.medianBlur(p[...,c].astype(np.uint8),151) for c in range(3)]).astype(np.float32)
    d=np.abs(cv2.GaussianBlur(p,(0,0),1)-base).max(-1)
    m=cv2.dilate((d>13).astype(np.uint8),K);masks.append(m)
    w=(1-m).astype(np.float32); w=cv2.erode(w,None); w=cv2.GaussianBlur(w,(0,0),3)*w*(1 if i==0 else .02)
    acc+=p*w[...,None];out_w+=w
res=acc/np.maximum(out_w,1e-6)[...,None]
hole=((out_w<1e-4)).astype(np.uint8)*(zone>0)
print('hole px',hole.sum())
v=cv2.imread('fr/8.6.png');v=cv2.resize(v,(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)
v+=np.random.default_rng(1).normal(0,2,(H,W,1))
res[hole>0]=v[hole>0]
# flatten faint ghosts: replace mid-low frequencies by very smooth ones inside the zone
z=(zone>0).astype(np.float32)
def nb(x,s):
    return cv2.GaussianBlur(x*z[...,None],(0,0),s)/np.maximum(cv2.GaussianBlur(z,(0,0),s),1e-3)[...,None]
flat=res-nb(res,9)+nb(res,70)
f=cv2.GaussianBlur(cv2.erode(zone,np.ones((41,41)))/255.,(0,0),12).astype(np.float32)[...,None]
res=res*(1-f)+flat*f
inz=(zone>0)[...,None]
o=np.where(inz,res,P[0]);cv2.imwrite('work/clean_brown.png',np.clip(o,0,255).astype(np.uint8))
