# Melodi piano/kotak muzik lembut, karangan asal
import numpy as np,wave,sys
S=44100;D=45;m=np.zeros((S*(D+4),2));rng=np.random.default_rng(3)
f=lambda n:440*2**((n-69)/12)
def note(t,n,v,l=3.2,bright=1.,pan=0):
    k=np.arange(int(S*l))/S;h=f(n);y=sum(a*bright**i*np.sin(2*np.pi*h*(i+1)*(1+.0004*i*i)*k)*np.exp(-k*(1.1+.7*i)*(h/330)**.4) for i,a in enumerate([1,.42,.18,.09,.04]))
    y*=np.minimum(1,k/.006)*np.minimum(1,(l-k)/.3)*v;i=int(t*S);m[i:i+len(y),0]+=y*(1-pan*.4);m[i:i+len(y),1]+=y*(1+pan*.4)
def pad(t,ns,l,v):
    k=np.arange(int(S*l))/S;e=np.minimum(1,k/1.2)*np.minimum(1,(l-k)/1.2)
    for n in ns:
        for d,c in((-.6,0),(.6,1)):
            i=int(t*S);m[i:i+len(k),c]+=v*e*(np.sin(2*np.pi*(f(n)+d)*k)+.25*np.sin(4*np.pi*(f(n)+d)*k))
b=.75;bar=4*b # 80 bpm, 15 bar = 45 s
CH=[[48,55,64,67],[45,52,60,64],[41,53,57,60],[43,50,59,62]]*3+[[45,52,60,64],[41,53,57,60],[48,55,64,67]]
ME=[[(0,76),(1.5,79),(2,84),(3,83)],[(0,81),(1,79),(2,76)],[(0,77),(1,81),(1.5,79),(2.5,77)],[(0,74),(2,79)],
[(0,76),(.5,79),(1,84),(2,88),(3,86)],[(0,84),(1.5,83),(2,81)],[(0,81),(1,84),(2,81),(3,79)],[(0,79),(1,77),(2,74)],
[(0,76),(1.5,79),(2,84),(3,86)],[(0,88),(1,86),(2,84)],[(0,81),(1,79),(2,77),(3,81)],[(0,79),(2,83)],[(0,81),(1.5,84),(2,88)],[(0,84),(1,81),(2,77),(3,79)],[(0,76),(1,79),(2,84)]]
for i,(c,q) in enumerate(zip(CH,ME)):
    T=i*bar;pad(T,c[1:],bar+1.1,.014)
    for j,x in enumerate([0,1,2,3,2,3,1,2]):
        if i==14 and j>4:break
        note(T+j*b/2+rng.uniform(0,.012),c[x],.10 if j else .15,2.6,.7,-.4)
    for t,n in q:note(T+t*b+rng.uniform(0,.014),n,.17,3.,.8,.35)
o=m.copy()
for d,g in((.031,.22),(.047,.18),(.083,.14),(.131,.11),(.211,.08),(.337,.05)):
    k=int(d*S);o[k:]+=g*m[:-k][:,::-1]
o=o[:S*D];o[-3*S:]*=np.linspace(1,0,3*S)[:,None]**1.3;o*=.6/np.abs(o).max()
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(S);w.writeframes((o*32767).astype('<i2').tobytes())
