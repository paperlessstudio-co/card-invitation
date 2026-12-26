"""Replace the old couple photo in the Amirul & Najihah invitation with a 3-photo collage.

usage: swap_photos.py old.mp4 old.pdf outdir [--stills] [--slide]
--slide: prints slide in from the left/right screen edges instead of dropping in.
Only the photo scene (13.6-19.3 s) and PDF page 3 change; audio is copied.
"""
import sys, subprocess, io, math, os
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
HERE=os.path.dirname(os.path.abspath(__file__)); W,H,FPS=1080,1920,30
F0,F1=408,579                      # replaced frames [F0,F1)
X0,Y0,X1,Y1=166,357,926,1474       # area holding the old photo, names and date
WIN=15
SLIDE='--slide' in sys.argv; SIDE=(-1,1,-1)      # -1 = from the left edge, 1 = from the right
# file, crop(left,top,right,bottom), photo size, tilt, home centre, landing time
P=[('1-berdiri.jpg',(90,275,602,915),(326,408),4.0,(374,1052),.15),
   ('2-newspaper.jpg',(0,160,646,968),(326,408),-3.5,(718,1060),1.10),
   ('3-lambai.jpg',(0,0,648,432),(630,420),-2.0,(541,618),2.05)]
BIG=[(540,800),(540,800),(541,760)]; ZOOM=[1.5,1.5,1.07]; HOLD=.72

def print_card(name,crop,size,k):
    """Photo print with deckled paper border, gold hairline; k = pixel scale."""
    im=Image.open(f'{HERE}/photos/{name}').convert('RGB').crop(crop)
    w,h=round(size[0]*k),round(size[1]*k); im=im.resize((w,h),Image.LANCZOS)
    a=np.asarray(im)/255.; a=a**.88; a=a*np.array([1.02,1.0,.965])   # gentle lift, warm
    im=Image.fromarray((a.clip(0,1)*255).astype('uint8'))
    b=round(15*k); pw,ph=w+2*b,h+2*b; pad=round(6*k)
    rng=np.random.default_rng(len(name)*7+w)
    def edge(n):
        x=np.linspace(0,1,n); r=np.interp(x,np.linspace(0,1,n//max(1,int(5*k))+2),rng.normal(0,1.5*k,n//max(1,int(5*k))+2)); return r
    pts=[(pad+x,pad+e) for x,e in zip(range(pw),edge(pw))]+[(pad+pw+e,pad+y) for y,e in zip(range(ph),edge(ph))]
    pts+=[(pad+pw-x,pad+ph+e) for x,e in zip(range(pw),edge(pw))]+[(pad+e,pad+ph-y) for y,e in zip(range(ph),edge(ph))]
    m=Image.new('L',(pw+2*pad,ph+2*pad),0); ImageDraw.Draw(m).polygon(pts,fill=255)
    c=Image.new('RGBA',m.size,(250,245,233,0)); c.putalpha(m)
    d=ImageDraw.Draw(c); g=round(6*k); t=max(1,round(1.4*k))
    d.rectangle((pad+b-g,pad+b-g,pad+b+w+g,pad+b+h+g),outline=(184,148,82,255),width=t)
    c.paste(im,(pad+b,pad+b)); return c

def place(base,card,cx,cy,scale,tilt,alpha,k,lift):
    """Composite card (rendered at 2x) at centre with soft shadow."""
    if alpha<=0: return
    s=scale/2*1.0; a=math.radians(tilt); co,si=math.cos(a),math.sin(a)
    w,h=card.width*s*k,card.height*s*k; bw=int(abs(w*co)+abs(h*si))+int(90*k); bh=int(abs(w*si)+abs(h*co))+int(90*k)
    ox,oy=int(cx*k-bw/2),int(cy*k-bh/2); fx,fy=cx*k-ox,cy*k-oy; q=1/(s*k)
    src=card
    if q>1.6: src=card.resize((card.width//2,card.height//2),Image.LANCZOS); q/=2
    M=(co*q,-si*q,src.width/2-q*(co*fx-si*fy), si*q,co*q,src.height/2-q*(si*fx+co*fy))
    sp=src.transform((bw,bh),Image.AFFINE,M,Image.BICUBIC)
    m=sp.getchannel('A'); sh=Image.new('L',(bw,bh),0); sh.paste(m,(int((3+5*lift)*k),int((7+16*lift)*k)))
    sh=sh.filter(ImageFilter.GaussianBlur((8+10*lift)*k)).point(lambda v:int(v*.42*alpha))
    base.paste((58,24,18),(ox,oy),sh)
    base.paste(sp.convert('RGB'),(ox,oy),m.point(lambda v:int(v*alpha)))

ease=lambda x:(lambda x:x*x*(3-2*x))(min(1,max(0,x)))
out3=lambda x:1-(1-min(1,max(0,x)))**3

def text_sprites(pg):
    """Lift the original names and date lettering from PDF page 3 (2x)."""
    a=np.asarray(pg).astype(float); r=[]
    for box in ((330,1880,1830,2180),(700,2330,1460,2440)):
        x0,y0,x1,y1=box; c=a[y0:y1,x0:x1]; bg=np.percentile(c.reshape(-1,3),70,axis=0)
        al=((bg[1]-c[...,1])/(bg[1]-24)).clip(0,1); al=np.where(al<.09,0,al)
        ys,xs=np.where(al>.3); s=np.s_[max(0,ys.min()-6):ys.max()+7,max(0,xs.min()-6):xs.max()+7]
        r.append(Image.fromarray((al[s]*255).astype('uint8')))
    return r

def scene(plate,t,k,cards,txt,end=5.7):
    im=plate.copy(); fo=1-ease((t-(end-.42))/.36)
    order=[]
    for i,(n,c,s,tilt,home,t0) in enumerate(P):
        if t<t0: continue
        a=out3((t-t0)/.3); land=out3((t-t0)/.42)
        g=ease((t-t0-HOLD)/.6)
        z=(1+(.03 if i==2 else .16)*(1-land))*(ZOOM[i]+(.0 if i==2 else .02)*min(1,(t-t0)/HOLD)); 
        cx,cy=[BIG[i][j]*(1-g)+home[j]*g for j in(0,1)]
        cy-=(1-land)*46; scale=z*(1-g)+g; ti=tilt*(.45+.55*g)+(1-land)*3
        if SLIDE:
            r=(1-min(1,(t-t0)/.6))**4                   # fast in, soft stop
            a=1; land=1-r
            scale=(ZOOM[i]+(.0 if i==2 else .02)*min(1,(t-t0)/HOLD))*(1-g)+g
            cx=BIG[i][0]*(1-g)+home[0]*g+SIDE[i]*930*r; cy=BIG[i][1]*(1-g)+home[1]*g
            ti=tilt*(.45+.55*g)-SIDE[i]*9*r
        order.append((cards[i],cx,cy,scale,ti,a,1-land*.6-.4*g))
    for o in order:
        place(im,o[0],o[1],o[2],o[3],o[4],o[5],k,max(0,o[6]))
    for j,(sp,wd,cy,t0,du) in enumerate(((txt[0],560,1348,3.15,.95),(txt[1],236,1438,3.85,.4))):
        if t<=t0: continue
        w=round(wd*k); h=round(sp.height*w/sp.width); m=np.asarray(sp.resize((w,h),Image.LANCZOS)).astype(float)
        if j==0: m=m*((t-t0)/du*1.12*w-np.arange(w)).__truediv__(.12*w).clip(0,1)[None]
        else: m=m*ease((t-t0)/du)
        im.paste((112,20,32),(round(540*k-w/2),round(cy*k-h/2)),Image.fromarray(m.astype('uint8')))
    return Image.blend(plate,im,fo) if fo<1 else im

def feather(k,w,h):
    m=Image.new('L',(w,h),0); e=5*k
    ImageDraw.Draw(m).rectangle((X0*k+e,Y0*k+e/2,X1*k-e,Y1*k-e),fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(2*k)))[...,None]/255.

def init(fr,pl,cd,tx): global G; G=(fr,pl,cd,tx,feather(1,W,H))
def job(i):
    fr,pl,cd,tx,fe=G; f=fr[i]
    t=(i+BASE-F0)/FPS
    if SLIDE:   # prints cross the flowers and frame, so draw on the full moving picture
        base=Image.fromarray((f*(1-fe)+pl*fe).round().clip(0,255).astype('uint8'))
        sub=4 if any(0<=t-q[-1]+1/FPS<.4 for q in P) else 1      # motion blur while sliding
        new=np.mean([np.asarray(scene(base,t+j/sub*.6/FPS,1,cd,tx)).astype(np.float32) for j in range(sub)],axis=0)
    else: new=np.asarray(scene(Image.fromarray(pl),t,1,cd,tx)).astype(np.float32)
    # keep the original falling petals: they are what differs from the local temporal median
    box=np.s_[Y0:Y1:2,X0:X1:2]; med=np.median(fr[i-WIN:i+WIN+1][(slice(None),)+box],axis=0)
    c=f[box].astype(np.float32); d=abs(c-med).max(-1); red=(c[...,0]>c[...,1]*1.5)&(c[...,0]>95)&(c[...,2]>c[...,1]*1.04)
    m=Image.fromarray(((d>26)&red).astype('uint8')*255).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MaxFilter(5))
    m=m.resize((X1-X0,Y1-Y0),Image.BILINEAR).filter(ImageFilter.GaussianBlur(1))
    pm=np.zeros((H,W,1),np.float32); pm[Y0:Y1,X0:X1,0]=np.asarray(m)/255.
    new=new*(1-pm)+f*pm
    if SLIDE: return new.round().clip(0,255).astype('uint8').tobytes()
    return (f*(1-fe)+new*fe).round().clip(0,255).astype('uint8').tobytes()
BASE=F0-WIN

def main():
    vid,pdf,out=sys.argv[1:4]; stills='--stills' in sys.argv
    raw=subprocess.run(['ffmpeg','-v','error','-i',vid,'-vf',f'select=between(n\\,{BASE}\\,{F1+WIN})','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE,check=True).stdout
    fr=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3)
    ix=[410-BASE,412-BASE,414-BASE,577-BASE,579-BASE,581-BASE,583-BASE]; pl=np.median(fr[ix],axis=0).astype('uint8')
    raw=subprocess.run(['pdfimages','-j','-f','3','-l','3',pdf,out+'/_p'],check=True)
    pg=Image.open(out+'/_p-000.jpg').convert('RGB'); pg.load(); os.remove(out+'/_p-000.jpg')
    cards=[print_card(n,c,s,2) for n,c,s,*_ in P]; txt=text_sprites(pg)
    # PDF page 3
    p2=np.asarray(Image.fromarray(pl).resize((2160,3840),Image.LANCZOS)).astype(float); o=np.asarray(pg).astype(float)
    s=np.s_[2560:2900:4,400:1700:4]; p2+=np.median((o[s]-p2[s]).reshape(-1,3),axis=0)
    fe=feather(2,2160,3840); base=Image.fromarray(p2.clip(0,255).astype('uint8'))
    n=np.asarray(scene(base,5.0,2,cards,txt,end=99)).astype(float)
    page=Image.fromarray((o*(1-fe)+n*fe).round().clip(0,255).astype('uint8')); page.save(out+'/page3.jpg',quality=95,subsampling=0)
    ids=range(F0-BASE,F1-BASE)
    if stills: ids=[F0-BASE+int(t*30) for t in (.3,.8,1.3,1.9,2.4,3.0,3.6,4.6)]
    with Pool(os.cpu_count(),init,(fr,pl,cards,txt)) as p:
        if stills:
            for i,b in zip(ids,p.imap(job,ids)): Image.frombytes('RGB',(W,H),b).save(f'{out}/s{i:03d}.png')
            return
        enc=subprocess.Popen(['ffmpeg','-v','error','-y','-i',vid,'-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-',
          '-filter_complex',f'[1:v]setpts=PTS+{F0}/30/TB[n];[0:v][n]overlay=eof_action=pass:format=yuv444,format=yuv420p[v]','-map','[v]','-map','0:a','-c:a','copy',
          '-c:v','libx264','-crf','17','-preset','medium','-movflags','+faststart',f'{out}/Jemputan_Perkahwinan_Amirul_Najihah.mp4'],stdin=subprocess.PIPE)
        for b in p.imap(job,ids): enc.stdin.write(b)
        enc.stdin.close(); assert enc.wait()==0
if __name__=='__main__': main()
