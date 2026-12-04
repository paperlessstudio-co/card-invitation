import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
W='/tmp/claude-0/s/035931334921/scratchpad/e01/'
O=W+'build/assets/'
import os; os.makedirs(O,exist_ok=True)
def sstep(e0,e1,x):
    t=np.clip((x-e0)/(e1-e0),0,1); return t*t*(3-2*t)
def recolour(rgb):
    lab=cv2.cvtColor(rgb.astype(np.float32)/255,cv2.COLOR_RGB2LAB)
    L,a,b=lab[...,0],lab[...,1],lab[...,2]
    C=np.hypot(a,b); h=np.degrees(np.arctan2(b,a))
    wr=sstep(48,30,h)*sstep(5,14,C)          # red family weight
    # --- red family -> soft blush pink
    Lr=46+0.56*L
    Cr=C*0.66
    hr=h-11
    ar=Cr*np.cos(np.radians(hr)); br_=Cr*np.sin(np.radians(hr))
    # --- warm neutrals/gold -> champagne
    gold=sstep(18,35,C)                       # stronger chroma = gold
    Ln=L+ (3*gold) + 1.0
    Cn=C*(0.80-0.08*gold)
    hn=h-6
    an=Cn*np.cos(np.radians(hn))+1.6; bn=Cn*np.sin(np.radians(hn))
    out=np.stack([Lr*wr+Ln*(1-wr), ar*wr+an*(1-wr), br_*wr+bn*(1-wr)],-1)
    out[...,0]=np.clip(out[...,0],0,100)
    return np.clip(cv2.cvtColor(out.astype(np.float32),cv2.COLOR_LAB2RGB)*255,0,255).astype(np.uint8)
card=np.asarray(Image.open(W+'card_clean.png').convert('RGB'))
plate=np.asarray(Image.open(W+'plate_clean.png').convert('RGB'))
arch=np.load(W+'arch_mask.npy')
# arch layer
aal=cv2.GaussianBlur(arch.astype(np.float32),(0,0),0.8)
rp=recolour(plate).astype(np.float32)
rp=np.clip(rp+np.random.default_rng(1).normal(0,1.1,rp.shape[:2])[...,None],0,255).astype(np.uint8)
Image.fromarray(np.dstack([rp,(aal*255).astype(np.uint8)]),'RGBA').save(O+'arch.png')
# shadow layer
sh=np.zeros_like(aal); sh[14:,6:]=aal[:-14,:-6]
sh=cv2.GaussianBlur(sh,(0,0),16)*0.42
shc=np.zeros(arch.shape+(3,),np.uint8); shc[:]=(150,86,98)
Image.fromarray(np.dstack([shc,(sh*255).astype(np.uint8)]),'RGBA').save(O+'arch_shadow.png')
rc=recolour(card)
for n in ['tl','br']:
    al=np.load(W+f'alpha_{n}.npy')
    ys,xs=np.where(al>0.004); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    rgba=np.dstack([rc,(al*255).astype(np.uint8)])[y0:y1,x0:x1]
    Image.fromarray(rgba,'RGBA').save(O+f'rose_{n}.png')
    print(n,x0,y0,x1-x0,y1-y0)
Image.fromarray(rc).resize((540,960)).save(W+'rc_prev.png')
