import numpy as np, cv2
from PIL import Image
S='./'  # expects ref/ (template webp from the website) and work/
im=np.array(Image.open(S+'ref/portfolio_E03_themes_navy-satin-and-cream_invitation.webp.png').convert('RGB')).astype(np.float32)
H,W,_=im.shape
r,g,b=im[...,0],im[...,1],im[...,2]
lum=0.299*r+0.587*g+0.114*b
# local paper estimate via large median
med=cv2.medianBlur(im.astype(np.uint8),51).astype(np.float32)
mlum=0.299*med[...,0]+0.587*med[...,1]+0.114*med[...,2]
dev=np.abs(im-med).max(-1)
cand=(dev>10)|(mlum-lum>8)
yy,xx=np.mgrid[0:H,0:W]
region=(xx>=170)&(xx<=918)&(yy>=326)&(yy<=1428)
excl_tl=((xx<212)&(yy<492))|((xx<325)&(yy<430))
navy=(b>r+4)&(lum<200)
br=(xx>878)&(yy>1000)
qbox=(xx>=868)&(xx<=914)&(yy>=1300)&(yy<=1350)&(b>r-22)&(lum<225)
mask=(cand&region&~excl_tl&~(br&~navy))|qbox
mask=mask.astype(np.uint8)
mask=cv2.dilate(mask,np.ones((5,5),np.uint8),iterations=1)
# keep bismillah sprite (gold) separately
bis_box=(325,330,760,450)
# normalized convolution background
k=(0,0)
w=((1-mask)*((lum>165)&(r>b))).astype(np.float32)
num=cv2.GaussianBlur(im*w[...,None],k,18)
den=cv2.GaussianBlur(w,k,18)[...,None]+1e-4
bg=num/den
# fill iteratively for large holes
for s in (40,80):
    hole=den[...,0]<0.05
    num2=cv2.GaussianBlur(im*w[...,None],k,s); den2=cv2.GaussianBlur(w,k,s)[...,None]+1e-4
    bg=np.where(hole[...,None],num2/den2,bg)
# grain: sample residual from clean paper area and tile
rng=np.random.default_rng(3)
resid=(im-cv2.GaussianBlur(im,(0,0),18))
patch=resid[1440:1480,250:700]  # clean paper strip under Qs? check
# horizontal streak noise
noise=rng.normal(0,1.6,(H,W)).astype(np.float32)
noise=cv2.GaussianBlur(noise,(0,0),sigmaX=6,sigmaY=0.8)*2.2
fill=bg+noise[...,None]
m3=cv2.GaussianBlur(mask.astype(np.float32),(0,0),1.2)[...,None]
out=im*(1-m3)+fill*m3
out=np.clip(out,0,255).astype(np.uint8)
Image.fromarray(out).save(S+'work/base_clean.png')
Image.fromarray(mask*255).save(S+'work/mask.png')
# bismillah sprite alpha
x0,y0,x1,y1=bis_box
crop=im[y0:y1,x0:x1]; bgc=bg[y0:y1,x0:x1]
cl=0.299*crop[...,0]+0.587*crop[...,1]+0.114*crop[...,2]
bl=0.299*bgc[...,0]+0.587*bgc[...,1]+0.114*bgc[...,2]
gold=np.array([176,142,84],np.float32)
gl=0.299*gold[0]+0.587*gold[1]+0.114*gold[2]
a=np.clip((bl-cl)/(bl-gl),0,1)
a[a<0.04]=0
spr=np.dstack([np.broadcast_to(gold,crop.shape).astype(np.uint8),(a*255).astype(np.uint8)])
Image.fromarray(spr,'RGBA').save(S+'work/bismillah.png')
print('ok', mask.sum())
