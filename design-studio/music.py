# Edit one track per design: python3 music.py  (WORK = folder with mus/*.wav and up/c1.wav, c2.wav at 48 kHz; result in WORK/music/mN.wav)
# Couple designs: cut from the shop's earlier wedding / engagement videos. Birthday designs: the two supplied clips, looped on a matching beat.
# No pitch or speed change. Every track is levelled to -16 LUFS and fades out with the video.
import os, re, glob, json, wave, subprocess as sp, numpy as np
from concurrent.futures import ThreadPoolExecutor
W=os.environ['WORK']; os.makedirs(W+'/music',exist_ok=True); here=os.path.dirname(os.path.abspath(__file__))
def rd(p):
    w=wave.open(p); assert w.getframerate()==48000; return np.frombuffer(w.readframes(-1),dtype='<i2').reshape(-1,w.getnchannels()).astype(np.float64)/32768
def wr(p,x):
    w=wave.open(p,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()); w.close()
def loop(x,out,back,T,xf=.35):  # play to `out`, continue from `back`; equal-power crossfade after fine alignment
    r=48000; n=int(xf*r); ref=x[int(out*r):int(out*r)+n].mean(1); best=None
    for d in range(-1200,1201,4):
        b=int(back*r)+d; y=x[b:b+n].mean(1); c=(ref*y).sum()/np.sqrt((ref**2).sum()*(y**2).sum()+1e-9)
        if best is None or c>best[0]: best=(c,b)
    c,b=best; o=int(out*r); t=np.linspace(0,np.pi/2,n)[:,None]; y=x[:o+n].copy()
    while len(y)<T*r+n: tail=y[-n:]*np.cos(t)+x[b:b+n]*np.sin(t); y=np.concatenate([y[:-n],tail,x[b+n:o+n]])
    return y[:int(T*r)],c
D={}
for f in sorted(glob.glob(here+'/lib/d[1-4].js')):
    for m in re.finditer(r"^  D\[(\d+)\] = .*?music: \{ (?:a: ([\d.]+), )?file: '(\w+)', T: ([\d.]+) \}",open(f).read(),re.S|re.M): D[int(m[1])]=(m[3],float(m[2] or 0),float(m[4]))
LP={'b1':(13.95,5.76),'b2':(18.93,3.09)}
def go(n):
    k,a,T=D[n]; r=48000; note=''
    if k in LP: x,c=loop(rd(f'{W}/up/c{k[1]}.wav'),*LP[k],T); note=f' loop match {c:.2f}'
    else:
        s=rd(f'{W}/mus/{k}.wav'); L=len(s)/r; m=s.mean(1)
        if a: g=np.arange(max(0,a-1.5),min(a+1.5,L-T),.02); a=float(min(g,key=lambda t:(m[int(t*r):int((t+.12)*r)]**2).mean()))
        assert a+T<=L+.05,(n,k,a,T,L); x=s[int(a*r):int((a+T)*r)].copy()
    N=len(x); fi=int((.6 if a else .12)*r); fo=int(3*r); x[:fi]*=np.sin(np.linspace(0,np.pi/2,fi))[:,None]; x[-fo:]*=np.cos(np.linspace(0,np.pi/2,fo))[:,None]
    t=f'{W}/music/t{n}.wav'; wr(t,x)
    q=sp.run(['ffmpeg','-hide_banner','-i',t,'-af','loudnorm=I=-16:TP=-1.5:print_format=json','-f','null','-'],capture_output=True,text=True).stderr; q=json.loads(q[q.rindex('{'):q.rindex('}')+1]); gain=-16-float(q['input_i'])
    sp.run(['ffmpeg','-y','-v','error','-i',t,'-af',f'volume={gain}dB,alimiter=limit=.84:level=0:attack=5:release=80','-ar','48000','-ac','2',f'{W}/music/m{n}.wav'],check=True); os.remove(t)
    o=sp.run(['ffmpeg','-hide_banner','-i',f'{W}/music/m{n}.wav','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    return f"m{n} {k} from {a:.2f} len {N/r:.1f} gain {gain:+.1f} -> {re.findall(r'I: +(-?[0-9.]+) LUFS',o)[-1]} LUFS peak {re.findall(r'Peak: +(-?[0-9.]+)',o)[-1]}{note}"
with ThreadPoolExecutor(4) as e: print(*e.map(go,sorted(D)),sep='\n')
