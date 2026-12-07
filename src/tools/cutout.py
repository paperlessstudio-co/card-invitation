import numpy as np, sys
from PIL import Image, ImageDraw, ImageFilter
from collections import deque
src=np.asarray(Image.open('card.png').convert('RGB')).astype(np.float32)
PAPER=np.array([253,242,227],np.float32)
def cut(name, box, erase=(), thr=20, keep_largest=0, open_px=0, keep_min=0):
    x0,y0,x1,y1=box
    a=src[y0:y1,x0:x1].copy()
    for (ex0,ey0,ex1,ey1) in erase: a[ey0-y0:ey1-y0, ex0-x0:ex1-x0]=PAPER
    d=np.abs(a-PAPER).max(axis=2)
    fg=d>thr
    if open_px:
        m=Image.fromarray((fg*255).astype(np.uint8))
        m=m.filter(ImageFilter.MinFilter(open_px)).filter(ImageFilter.MaxFilter(open_px))
        fg=fg & (np.asarray(m)>0)  # thin lines removed
        fgd=np.asarray(Image.fromarray((fg*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)))>0
        fg=fgd & (d>thr)
    h,w=fg.shape
    # background = non-fg connected to border
    bg=np.zeros_like(fg); q=deque()
    for x in range(w):
        for y in (0,h-1):
            if not fg[y,x] and not bg[y,x]: bg[y,x]=1; q.append((y,x))
    for y in range(h):
        for x in (0,w-1):
            if not fg[y,x] and not bg[y,x]: bg[y,x]=1; q.append((y,x))
    while q:
        y,x=q.popleft()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny,nx=y+dy,x+dx
            if 0<=ny<h and 0<=nx<w and not bg[ny,nx] and not fg[ny,nx]:
                bg[ny,nx]=1; q.append((ny,nx))
    solid=~bg
    if keep_largest or keep_min:
        lab=np.zeros((h,w),np.int32); sizes=[0]; cur=0
        for sy in range(h):
            for sx in range(w):
                if solid[sy,sx] and not lab[sy,sx]:
                    cur+=1; n=0; lab[sy,sx]=cur; q=deque([(sy,sx)])
                    while q:
                        y,x=q.popleft(); n+=1
                        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
                            ny,nx=y+dy,x+dx
                            if 0<=ny<h and 0<=nx<w and solid[ny,nx] and not lab[ny,nx]:
                                lab[ny,nx]=cur; q.append((ny,nx))
                    sizes.append(n)
        sizes=np.array(sizes); order=np.argsort(-sizes)
        keep=[i for i in order[:keep_largest] if sizes[i]>0 and i>0] if not keep_min else [i for i in range(1,len(sizes)) if sizes[i]>=keep_min]
        solid=np.isin(lab,keep)
    # soft edge: alpha from colour distance near boundary
    soft=np.clip((d-5)/(thr+6-5),0,1)
    alpha=np.where(solid,1.0,0.0)
    edge=np.asarray(Image.fromarray((solid*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)))>0
    alpha=np.where(edge & ~solid, soft*0.9, alpha)
    # within solid but paper-like near the outer edge -> also soften
    inner=np.asarray(Image.fromarray((solid*255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)))>0
    alpha=np.where(solid & ~inner, np.maximum(soft,0.35), alpha)
    al=Image.fromarray((alpha*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    # colour decontam: un-mix paper from soft pixels
    A=np.maximum(np.asarray(al).astype(np.float32)/255,1e-3)[...,None]
    rgb=np.where(A<0.98, np.clip((a-PAPER*(1-A))/A,0,255), a)
    rgb=np.where(A<0.98, 0.5*rgb+0.5*a, rgb)
    out=np.dstack([rgb, np.asarray(al)]).astype(np.uint8)
    Image.fromarray(out,'RGBA').save(f'assets/{name}.png')
    print(name, out.shape)
which=sys.argv[1:]
J={
 'couple': dict(box=(185,605,845,1238), erase=[(770,690,840,775),(215,585,280,640)], thr=22, keep_largest=1),
 'flor_tl': dict(box=(0,0,372,456), erase=[(326,80,372,115),(228,236,372,456)], thr=13, keep_min=250),
 'flor_bl': dict(box=(8,1236,346,1522), erase=[(66,1236,94,1266),(220,1236,346,1407)], thr=13, keep_min=250),
 'flor_br': dict(box=(640,1055,1024,1522), erase=[(640,1055,814,1408),(814,1055,852,1185),(930,1055,958,1102)], thr=13, keep_min=250),
 'bow': dict(box=(388,62,636,198), thr=18, keep_largest=1),
 'plaque': dict(box=(222,1232,802,1402), thr=12, keep_largest=1),
}
for k in (which or J): cut(k, **J[k])
