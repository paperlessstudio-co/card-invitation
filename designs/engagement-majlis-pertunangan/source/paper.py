# Procedural cold-press watercolour paper with diagonal fibrous relief
import numpy as np
from PIL import Image, ImageFilter
import sys
W,H=2480,(int(sys.argv[1]) if len(sys.argv)>1 else 3508)
OUT=sys.argv[2] if len(sys.argv)>2 else 'paper.jpg'
rng=np.random.default_rng(7)
def blur(a,r):
    im=Image.fromarray(((a-a.min())/(a.max()-a.min())*255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r)),dtype=np.float32)/255
def noise(scale):
    h,w=H//scale+2,W//scale+2
    n=rng.random((h,w)).astype(np.float32)
    im=Image.fromarray((n*255).astype(np.uint8)).resize((W+scale*2,H+scale*2),Image.BICUBIC)
    return np.asarray(im,dtype=np.float32)[:H,:W]/255
# Layered noise, stretched diagonally for the "torn felt" streaks
h=0.45*noise(28)+0.30*noise(12)+0.18*noise(5)+0.07*noise(2)
# Directional smear: rotate, blur horizontally, rotate back
im=Image.fromarray((h*255).astype(np.uint8)).rotate(-18,resample=Image.BICUBIC,expand=True)
a=np.asarray(im,dtype=np.float32)
k=np.ones(9)/9
a=np.apply_along_axis(lambda r: np.convolve(r,k,'same'),1,a)
im=Image.fromarray(a.clip(0,255).astype(np.uint8)).rotate(18,resample=Image.BICUBIC,expand=False)
cw,ch=im.size; im=im.crop(((cw-W)//2,(ch-H)//2,(cw-W)//2+W,(ch-H)//2+H))
h=np.asarray(im,dtype=np.float32)/255
h=blur(h,1.2)
# Emboss lighting from top-left
gy,gx=np.gradient(h)
shade=(-gx*0.8-gy*1.0)
shade=shade/ (np.abs(shade).std()*3.2)
base=np.array([244,243,239],dtype=np.float32)
out=base[None,None,:]+shade[...,None]*np.array([12,12,13])[None,None,:]
out+= (rng.random((H,W,1))-0.5)*3
Image.fromarray(out.clip(0,255).astype(np.uint8)).save(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),OUT),quality=93)
