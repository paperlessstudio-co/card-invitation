# cut the song from the TikTok recording (without its end sting), start in a quiet gap, fade softly, even out loudness
import sys, os, subprocess as sp, json, re, wave, numpy as np
from concurrent.futures import ThreadPoolExecutor
S=os.environ['WORK']  # folder with mus/s1.wav … (audio taken from the source videos); edited tracks go to music/
# name: song, wanted start, length, last usable second, fade in, fade out
J={'m1':(1,11.6,42,53.75,.6,1.6),'m1b':(1,0,40,53.75,.15,3.5),'m2':(2,0,33,33.1,0,2),'m3':(3,28.4,42,70.5,.6,1.2),'m3b':(3,0,42,70.5,.1,3.5),'m3c':(3,14,42,70.5,.6,3.5),
'm4':(4,0,40,47.3,.1,3.5),'m4b':(4,7.2,40,47.3,.8,2.5),'m5':(5,.1,33.2,33.3,0,2.5),'m6':(6,.6,36.6,37.3,.3,2),'m7':(7,.45,36.4,37.0,.3,2.2)}
if len(sys.argv)>1: J={k:J[k] for k in sys.argv[1:]}
def go(k):
    n,a,T,end,fi,fo=J[k]; src=f'{S}/mus/s{n}.wav'
    if a>1:
        w=wave.open(src);r=w.getframerate();x=np.frombuffer(w.readframes(-1),dtype='<i2').reshape(-1,w.getnchannels()).mean(1)/32768
        g=np.arange(max(0,a-1.5),min(a+1.5,end-T)+1e-6,.02); a=float(min(g,key=lambda t:(x[int(t*r):int((t+.12)*r)]**2).mean()))
    assert a+T<=end+.02,(k,a,T,end)
    f=f'atrim={a}:{a+T},asetpts=PTS-STARTPTS'+(f',afade=t=in:d={fi}:curve=qsin' if fi else '')+f',afade=t=out:st={T-fo}:d={fo}:curve=qsin'
    m=sp.run(['ffmpeg','-hide_banner','-i',src,'-af',f+',loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr
    q=json.loads(m[m.rindex('{'):m.rindex('}')+1]); gain=-16-float(q['input_i'])
    sp.run(['ffmpeg','-y','-v','error','-i',src,'-af',f+f',volume={gain}dB,alimiter=limit=.84:level=0:attack=5:release=80','-ar','48000','-ac','2',f'{S}/music/{k}.wav'],check=True)
    o=sp.run(['ffmpeg','-hide_banner','-i',f'{S}/music/{k}.wav','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    i=re.findall(r'I:\s+(-?[\d.]+) LUFS',o)[-1]; pk=re.findall(r'Peak:\s+(-?[\d.]+)',o)[-1]
    return f'{k} start {a:.2f} len {T} gain {gain:+.1f} dB -> {i} LUFS peak {pk}'
with ThreadPoolExecutor(4) as e: print(*e.map(go,J),sep='\n')
