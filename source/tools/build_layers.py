import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
W='/tmp/claude-0/s/035931334921/scratchpad/e01/'
card=np.asarray(Image.open(W+'card_patched.png').convert('RGB')).copy()
H,Wd=card.shape[:2]
g=cv2.cvtColor(np.asarray(Image.open(W+'src/card.jpg').convert('RGB')),cv2.COLOR_RGB2GRAY)
# arch mask
arch=np.zeros((H,Wd),bool)
for y in range(140,1779):
    r=np.where(g[y,540:]>140)[0]
    xr=540+r.max() if (len(r) and y<1500) else 982
    xr=min(xr,982); arch[y,1080-xr:xr+1]=True
interior=ndi.binary_erosion(arch,iterations=38)
def poly(pts):
    m=np.zeros((H,Wd),np.uint8); cv2.fillPoly(m,[np.array(pts,np.int32)],1); return m.astype(bool)
P={'tl':poly([(0,0),(460,0),(460,170),(400,220),(385,300),(330,300),(260,330),(200,470),(0,470)]),
   'br':poly([(600,1920),(1080,1920),(1080,1530),(990,1530),(920,1530),(800,1550),(760,1595),(630,1620),(610,1700),(560,1710),(560,1840),(620,1840)])}
keep=np.zeros((H,Wd),bool)
for r in [(150,1480,238,1735),(238,1680,380,1735),(505,195,575,295),(505,1695,575,1750),(925,1410,990,1580)]:
    keep[r[1]:r[3],r[0]:r[2]]=True
def rose_mask(img,name):
    lab=cv2.cvtColor(img,cv2.COLOR_RGB2LAB).astype(np.float32)
    labp=lab[:,::-1].copy()
    d=None
    for dy in range(-2,3):
        for dx in range(-2,3):
            dd=np.sqrt(((lab-np.roll(np.roll(labp,dy,0),dx,1))**2).sum(2))
            d=dd if d is None else np.minimum(d,dd)
    d=cv2.GaussianBlur(d,(0,0),0.8)
    lum=lab[...,0]
    Pm=P[name]
    darkbg=(~arch)&(lum<95)&Pm
    o=ndi.binary_opening(darkbg,iterations=4)
    lbl,n=ndi.label(o); sz=ndi.sum(o,lbl,range(1,n+1))
    big=np.isin(lbl,[i+1 for i,s in enumerate(sz) if s>1500])
    big=ndi.binary_dilation(big,iterations=5)&darkbg
    fg_out=Pm&~arch&~big
    fg_in=Pm&arch&(d>20)
    fg=fg_out|fg_in
    fg=ndi.binary_closing(fg,iterations=2)
    pad=np.pad(fg,1,constant_values=False)
    if name=='tl': pad[0,:]=True; pad[:,0]=True
    else: pad[-1,:]=True; pad[:,-1]=True
    filled=ndi.binary_fill_holes(pad)[1:-1,1:-1]
    holes=filled&~fg
    lbl,n=ndi.label(holes)
    for i in range(1,n+1):
        m=lbl==i
        if m.sum()>1500 and (big[m].mean()>0.5 or d[m].mean()<12): filled[m]=False
    m=ndi.binary_opening(filled,iterations=1)
    lbl,n=ndi.label(m); sz=ndi.sum(m,lbl,range(1,n+1))
    m=np.isin(lbl,[i+1 for i,s in enumerate(sz) if s>200])
    # soft edge
    dist_in=ndi.distance_transform_edt(m); dist_out=ndi.distance_transform_edt(~m)
    sdist=np.where(m,dist_in,-dist_out)
    alpha=np.clip((sdist+1.0)/2.0,0,1)*Pm
    return alpha, d
# pass 1: rough rose masks on patched card
R0=np.zeros((H,Wd),bool)
for nm in P:
    a,_=rose_mask(card,nm); R0|=a>0.1
# text mask
L=cv2.cvtColor(card,cv2.COLOR_RGB2LAB)[...,0].astype(np.float32)
med=cv2.medianBlur(card,45)
Lm=cv2.cvtColor(med,cv2.COLOR_RGB2LAB)[...,0].astype(np.float32)
dev=np.abs(L-Lm)
txt=interior&(dev>5)&~keep
txt=ndi.binary_dilation(txt,iterations=3)&interior&~ndi.binary_dilation(R0,iterations=3)&~keep
card_clean=cv2.inpaint(card,txt.astype(np.uint8)*255,7,cv2.INPAINT_TELEA)
# smooth the inpainted interior a bit: blend with heavy blur where text was
bl=cv2.GaussianBlur(card_clean.astype(np.float32),(0,0),12)
tw=cv2.GaussianBlur(txt.astype(np.float32),(0,0),6)[...,None]
card_clean=(card_clean*(1-tw)+bl*tw).astype(np.uint8)
zone=interior&~keep&~ndi.binary_dilation(R0,iterations=4)
yy,xx=np.mgrid[0:H,0:Wd]; X=(xx-540)/540.; Y=(yy-960)/960.
def basis(X,Y):
    return np.stack([X**i*Y**j for i in range(5) for j in range(5-i)],-1)
labc=cv2.cvtColor(card_clean.astype(np.float32)/255,cv2.COLOR_RGB2LAB)
fitm=zone&~ndi.binary_dilation(txt,iterations=4)
idx=np.where(fitm.ravel())[0][::7]
B=basis(X.ravel()[idx],Y.ravel()[idx])
model=np.zeros_like(labc)
Ball=basis(X,Y)
for c in range(3):
    coef,*_=np.linalg.lstsq(B,labc.reshape(-1,3)[idx,c],rcond=None)
    model[...,c]=Ball@coef
modrgb=np.clip(cv2.cvtColor(model.astype(np.float32),cv2.COLOR_LAB2RGB)*255,0,255)
zw=cv2.GaussianBlur(ndi.binary_erosion(zone,iterations=6).astype(np.float32),(0,0),4)[...,None]
card_clean=(card_clean*(1-zw)+modrgb*zw).astype(np.uint8)
Image.fromarray(card_clean).save(W+'card_clean.png')
np.save(W+'arch_mask.npy',arch)
# pass 2: rose masks on clean card
alphas={}
for nm in P:
    a,d=rose_mask(card_clean,nm); alphas[nm]=a
    np.save(W+f'alpha_{nm}.npy',a)
# plate: replace rose areas with mirror of clean card
plate=card_clean.copy()
mir=card_clean[:,::-1]
for nm,a in alphas.items():
    m=ndi.binary_dilation(a>0.01,iterations=22)
    w=cv2.GaussianBlur(m.astype(np.float32),(0,0),2)[...,None]
    plate=(plate*(1-w)+mir*w).astype(np.uint8)
Image.fromarray(plate).save(W+'plate_clean.png')
for nm,a in alphas.items():
    ys,xs=np.where(a>0.01); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    print(nm,x0,y0,x1,y1)
