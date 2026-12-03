"""Real-ESRGAN x4 upscaler (minimal RRDBNet implementation, CPU, tiled).
Usage: python upscale.py weights.pth num_block in.png out.png"""
import sys, torch, torch.nn as nn, torch.nn.functional as F, numpy as np
from PIL import Image
class RDB(nn.Module):
    def __init__(s, nf=64, gc=32):
        super().__init__()
        s.conv1=nn.Conv2d(nf,gc,3,1,1); s.conv2=nn.Conv2d(nf+gc,gc,3,1,1)
        s.conv3=nn.Conv2d(nf+2*gc,gc,3,1,1); s.conv4=nn.Conv2d(nf+3*gc,gc,3,1,1)
        s.conv5=nn.Conv2d(nf+4*gc,nf,3,1,1); s.l=nn.LeakyReLU(0.2,True)
    def forward(s,x):
        x1=s.l(s.conv1(x)); x2=s.l(s.conv2(torch.cat((x,x1),1)))
        x3=s.l(s.conv3(torch.cat((x,x1,x2),1))); x4=s.l(s.conv4(torch.cat((x,x1,x2,x3),1)))
        return s.conv5(torch.cat((x,x1,x2,x3,x4),1))*0.2+x
class RRDB(nn.Module):
    def __init__(s,nf,gc):
        super().__init__(); s.rdb1=RDB(nf,gc); s.rdb2=RDB(nf,gc); s.rdb3=RDB(nf,gc)
    def forward(s,x): return s.rdb3(s.rdb2(s.rdb1(x)))*0.2+x
class RRDBNet(nn.Module):
    def __init__(s,nb,nf=64,gc=32):
        super().__init__()
        s.conv_first=nn.Conv2d(3,nf,3,1,1); s.body=nn.Sequential(*[RRDB(nf,gc) for _ in range(nb)])
        s.conv_body=nn.Conv2d(nf,nf,3,1,1); s.conv_up1=nn.Conv2d(nf,nf,3,1,1); s.conv_up2=nn.Conv2d(nf,nf,3,1,1)
        s.conv_hr=nn.Conv2d(nf,nf,3,1,1); s.conv_last=nn.Conv2d(nf,3,3,1,1); s.l=nn.LeakyReLU(0.2,True)
    def forward(s,x):
        f=s.conv_first(x); f=f+s.conv_body(s.body(f))
        f=s.l(s.conv_up1(F.interpolate(f,scale_factor=2,mode='nearest')))
        f=s.l(s.conv_up2(F.interpolate(f,scale_factor=2,mode='nearest')))
        return s.conv_last(s.l(s.conv_hr(f)))
w,nb,src,dst=sys.argv[1],int(sys.argv[2]),sys.argv[3],sys.argv[4]
m=RRDBNet(nb); sd=torch.load(w,map_location='cpu'); sd=sd.get('params_ema',sd.get('params',sd))
m.load_state_dict(sd,strict=True); m.eval(); torch.set_num_threads(4)
img=np.asarray(Image.open(src).convert('RGB')).astype(np.float32)/255.
H,W,_=img.shape; T=256; P=16; out=np.zeros((H*4,W*4,3),np.float32)
with torch.no_grad():
    for y in range(0,H,T):
        for x in range(0,W,T):
            y0,x0=max(y-P,0),max(x-P,0); y1,x1=min(y+T+P,H),min(x+T+P,W)
            t=torch.from_numpy(img[y0:y1,x0:x1].transpose(2,0,1)).unsqueeze(0)
            o=m(t)[0].numpy().transpose(1,2,0)
            ty1,tx1=min(y+T,H),min(x+T,W)
            out[y*4:ty1*4,x*4:tx1*4]=o[(y-y0)*4:(y-y0)*4+(ty1-y)*4,(x-x0)*4:(x-x0)*4+(tx1-x)*4]
Image.fromarray((np.clip(out,0,1)*255+0.5).astype(np.uint8)).save(dst)
print('saved',dst,out.shape)
