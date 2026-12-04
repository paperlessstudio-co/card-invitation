import numpy as np, cv2, glob
from PIL import Image
from scipy import ndimage as ndi
W='/tmp/claude-0/s/035931334921/scratchpad/e01/'
card=np.asarray(Image.open(W+'src/card.jpg').convert('RGB')).copy()
H,Wd=card.shape[:2]
# --- patch text near br cluster with aligned calendar-scene video frame
vid=np.asarray(Image.open(W+'cal/c01.png').convert('RGB'))
def align(region):
    x0,y0,x1,y1=region
    t=cv2.cvtColor(card[y0:y1,x0:x1],cv2.COLOR_RGB2GRAY).astype(np.float32)
    s=cv2.cvtColor(vid[y0:y1,x0:x1],cv2.COLOR_RGB2GRAY).astype(np.float32)
    warp=np.eye(2,3,dtype=np.float32)
    cv2.findTransformECC(t,s,warp,cv2.MOTION_AFFINE,(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,200,1e-6),None,5)
    full=warp.copy(); 
    # convert local warp to full-frame warp: p_src = A p_local + b ; local = full - (x0,y0)
    A=warp[:,:2]; b=warp[:,2]+np.array([x0,y0])-A@np.array([x0,y0])
    M=np.hstack([A,b[:,None]]).astype(np.float32)
    return cv2.warpAffine(vid,M,(Wd,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP)
vbr=align((640,1600,1080,1920))
for (x0,y0,x1,y1) in [(660,1612,770,1652),(760,1560,860,1606)]:
    card[y0:y1,x0:x1]=vbr[y0:y1,x0:x1]
Image.fromarray(card).save(W+'card_patched.png')
a=card.astype(np.float32)
plate=np.ascontiguousarray(card[:,::-1,:])
# smooth arch interior in plate (kills mirrored text)
interior=np.zeros((H,Wd),np.uint8)
cv2.rectangle(interior,(150,300),(930,1730),1,-1)
sm=cv2.medianBlur(plate,31)
plate=np.where(interior[...,None]>0,sm,plate)
lab=cv2.cvtColor(card,cv2.COLOR_RGB2LAB).astype(np.float32)
labp=cv2.cvtColor(plate,cv2.COLOR_RGB2LAB).astype(np.float32)
d=None
for dy in range(-2,3):
    for dx in range(-2,3):
        sh=np.roll(np.roll(labp,dy,0),dx,1)
        dd=np.sqrt(((lab-sh)**2).sum(2))
        d=dd if d is None else np.minimum(d,dd)
d=cv2.GaussianBlur(d,(0,0),0.8)
np.save(W+'d.npy',d)
def poly(pts):
    m=np.zeros((H,Wd),np.uint8); cv2.fillPoly(m,[np.array(pts,np.int32)],1); return m.astype(bool)
regions={
 'tl': [(0,0),(450,0),(450,160),(395,215),(380,282),(328,282),(328,330),(250,345),(190,470),(100,470),(0,470)],
 'br': [(610,1920),(1080,1920),(1080,1540),(990,1540),(930,1535),(800,1560),(760,1600),(700,1605),(625,1640),(625,1700),(560,1710),(560,1830),(640,1830)],
}
lum=lab[...,0]
g=np.asarray(Image.fromarray(np.asarray(Image.open(W+'src/card.jpg').convert('L'))))
arch=np.zeros((H,Wd),bool)
prof={}
for y in range(140,1779):
    r=np.where(g[y,540:]>140)[0]
    xr=540+r.max() if (len(r) and y<1500) else 982
    xr=min(xr,982); prof[y]=xr
    arch[y,1080-xr:xr+1]=True
np.save(W+'arch_prof.npy',np.array([prof[y] for y in range(140,1779)]))
inner=ndi.binary_erosion(arch,iterations=3)
darkbg=(~arch)&(lum<95)
for name,pts in regions.items():
    P=poly(pts)
    hard=(d>22)&P&~darkbg
    hin=hard&inner
    hin=ndi.binary_opening(hin,iterations=1)
    hard=(hard&~inner)|hin
    hard=ndi.binary_closing(hard,iterations=2)
    filled=ndi.binary_fill_holes(hard)
    holes=filled&~hard
    lbl,n=ndi.label(holes)
    for i in range(1,n+1):
        m=lbl==i; ar=m.sum(); md=d[m].mean()
        if ar>300: print(name,'hole',i,ar,round(md,1),np.argwhere(m).mean(0).astype(int))
        if ar>2500 and md<20: filled[m]=False
    keep=ndi.binary_opening(filled,iterations=2)
    lbl,n=ndi.label(keep); sizes=ndi.sum(keep,lbl,range(1,n+1))
    keep=np.isin(lbl,[i+1 for i,s in enumerate(sizes) if s>300])
    core=ndi.binary_erosion(keep,iterations=2)
    soft=np.clip((d-8)/22,0,1)
    alpha=np.where(core,1.0,np.where(ndi.binary_dilation(keep,iterations=2),soft,0))*P
    np.save(W+f'alpha_{name}.npy',alpha)
    ys,xs=np.where(alpha>0.02); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    A=alpha[...,None]
    F=np.clip(np.where(A>0.05,(a-(1-A)*plate)/np.maximum(A,0.05),a),0,255)
    rgba=np.dstack([F,alpha*255]).astype(np.uint8)[y0:y1,x0:x1]
    Image.fromarray(rgba,'RGBA').save(W+f'layer_{name}.png')
    print(name,'bbox',x0,y0,x1-x0,y1-y0)
