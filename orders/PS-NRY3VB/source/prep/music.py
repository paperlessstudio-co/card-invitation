"""33 s E04 track -> 56 s: repeats a passage at the point where it matches best. python3 music.py in.m4a out.m4a"""
import numpy as np,subprocess,sys
SR=44100;x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2)
T=56.0;hop=1024;m=x.mean(1);n=(len(m)-4096)//hop
F=np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(m,4096)[::hop][:n]*np.hanning(4096),axis=1))
f=np.fft.rfftfreq(4096,1/SR);k=(f>60)&(f<4000);b=np.round(12*np.log2(f[k]/55)*2).astype(int)
S=np.stack([F[:,k][:,b==i].sum(1) for i in np.unique(b)],1);S=np.log1p(S);S-=S.mean(1,keepdims=True);S/=np.linalg.norm(S,axis=1,keepdims=True)+1e-9
w=int(3*SR/hop);best=[]
for lag in range(int((T-len(m)/SR)*SR/hop),int(27*SR/hop)):
    sim=(S[lag:]*S[:n-lag]).sum(1);c=np.convolve(sim,np.ones(w)/w,'valid')
    lo=int(2*SR/hop);hi=min(len(c),n-lag-int(4*SR/hop))
    if hi>lo: j=lo+c[lo:hi].argmax();best.append((c[j],lag,j+w//2))
print('rms/s',[round(float(np.sqrt((m[i*SR:(i+1)*SR]**2).mean())),3) for i in range(int(len(m)/SR))])
s,lag,j=max(best);B=j*hop;A=B+lag*hop
seg=lambda i:m[i:i+8192];o=max(range(-900,900,3),key=lambda d:float(seg(A)@seg(B+d)));B+=o
print(f'similarity {s:.3f}: at {A/SR:.2f}s back to {B/SR:.2f}s; length {(A+len(m)-B)/SR:.1f}s')
c=int(.3*SR);t=np.linspace(0,np.pi/2,c)[:,None]
y=np.concatenate([x[:A],x[A:A+c]*np.cos(t)+x[B:B+c]*np.sin(t),x[B+c:]])[:int(T*SR)].copy()
fo=int(2.5*SR);y[-fo:]*=np.linspace(1,0,fo)[:,None]**1.3
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-c:a','aac','-b:a','192k',sys.argv[2]],input=y.astype(np.float32).tobytes(),check=True)
