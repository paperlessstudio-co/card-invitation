# Puts the designs of info.py into the website catalogue: pictures and video in public/portfolio/<CODE>/, entry in src/data/designs.json.
# OUT = folder with the finished DesignN_*_Watermark files. Codes already in designs.json are left alone.
import os,json,hashlib,subprocess as sp,re,pathlib
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import info
R=pathlib.Path(__file__).resolve().parent.parent; OUT=pathlib.Path(os.environ['OUT']); J=R/'src/data/designs.json'; ALL=json.loads(J.read_text())
ST={1:'Pastel Playful Floral Romantic',2:'Playful Floral Vintage Illustrated',3:'Elegant Minimal Vintage Floral',4:'Pastel Playful Romantic Floral',5:'Floral Illustrated Romantic Playful',6:'Elegant Luxury Romantic Classic',7:'Romantic Playful Floral',8:'Floral Playful Illustrated',9:'Elegant Luxury Classic Vintage',10:'Floral Romantic Vintage',11:'Floral Elegant Modern',12:'Elegant Romantic Floral Classic',13:'Floral Playful Illustrated',14:'Floral Romantic Playful',15:'Romantic Illustrated Pastel Floral',16:'Illustrated Playful Pastel',17:'Illustrated Playful Pastel Vintage',18:'Illustrated Playful Pastel',19:'Illustrated Playful Pastel',20:'Floral Traditional Romantic',21:'Elegant Romantic Classic Floral',22:'Floral Traditional Romantic Islamic',23:'Floral Luxury Classic',24:'Elegant Luxury Modern Vintage',25:'Floral Elegant Playful',26:'Elegant Minimal Modern Luxury',27:'Romantic Illustrated Elegant Floral',28:'Elegant Classic Luxury Minimal',30:'Elegant Vintage Romantic Floral',31:'Floral Elegant Modern Illustrated',32:'Illustrated Playful Romantic Floral',33:'Elegant Luxury Floral',34:'Floral Traditional Playful',35:'Floral Playful Illustrated Romantic'}
PA={'Soft Pastel':[1,15,17,18,32,35],'Sage & Green':[2,3,14,28,33],'Blush & Rose':[4,7,10,16,20,22],'Powder Blue':[5,8,19,27],'Burgundy & Plum':[6,9,12,13,23,25,30,31,34],'Lilac & Lavender':[11,26],'Champagne & Gold':[21],'Mocha & Earth':[24]}
PA={n:k for k,v in PA.items() for n in v}; PA[10]='Powder Blue'
COL={'W':'wedding','E':'engagement','B':'birthday'}; PRE={'W':'Wedding ','E':'Engagement ','B':'Birthday '}
have={d['code'] for d in ALL}
def go(a):
    n,v=a; c=v['code']; P=R/'public/portfolio'/c; P.mkdir(parents=True,exist_ok=True); F=[OUT/f'Design{n}_{k}' for k in('Front_Watermark.png','Back_Watermark.png','Video_Watermark.mp4')]
    for f,k in((F[0],'invitation'),(F[1],'page-2')):
        im=Image.open(f).convert('RGB'); im.resize((1080,1528),Image.LANCZOS).save(P/f'{k}.webp',quality=82,method=6); im.resize((540,764),Image.LANCZOS).save(P/f'{k}-sm.webp',quality=80,method=6)
    sp.run(['ffmpeg','-y','-v','error','-i',str(F[2]),'-vf','scale=720:1280:flags=lanczos','-c:v','libx264','-preset','slow','-crf','26','-maxrate','1500k','-bufsize','3000k','-pix_fmt','yuv420p','-threads','1','-c:a','aac','-b:a','128k','-movflags','+faststart',str(P/'preview.mp4')],check=True)
    T=float(sp.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(P/'preview.mp4')],capture_output=True,text=True).stdout)
    p=f'portfolio/{c}/'; k=c[0]
    return dict(code=c,catalogueCode=c,category=k,kind='portfolio',labels=['new'],slug=re.sub(r'[^a-z0-9]+','-',v['name'].lower()).strip('-'),name=PRE[k]+v['name'],collection=COL[k],sub=re.sub(r'[^a-z0-9]+','-',v['sub'].lower()),occasion=re.sub(r' \(.*','',v['ev']),theme=v['theme'],summary=v['short'],description=v['full'],styles=ST[n].split(),palette=PA[n],language='Bahasa Melayu',formats=['static','video'],featured=False,added='2026-12-26',order=250+n,
      colourways=[dict(name=v['cust'],palette=PA[n],swatches=[h for _,h in v['sw'][:4]],image=p+'invitation.webp',thumb=p+'invitation-sm.webp')],mockups=[],pages=[dict(image=p+'page-2.webp',thumb=p+'page-2-sm.webp',alt='Back of the card')],
      video=dict(src=p+'preview.mp4',poster=p+'invitation.webp',aspect='9/16',duration=round(T,1),audio=True),source=dict(folder='Paperless Studio originals',files=[dict(name=f.name,driveId='',sha256=hashlib.sha256(f.read_bytes()).hexdigest(),bytes=f.stat().st_size) for f in F]))
with ThreadPoolExecutor(4) as e: new=list(e.map(go,[(n,v) for n,v in info.D.items() if v['code'] not in have]))
J.write_text(json.dumps(ALL+new,indent=2,ensure_ascii=False)+'\n'); print('added',len(new),[d['code'] for d in new])
