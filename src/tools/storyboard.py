from PIL import Image, ImageDraw, ImageFont
d='/tmp/claude-0/s/175449556547/scratchpad/sbf'
items=[('3.5','1 · Dewan','0–7s'),('8.2','2 · Tirai Dibuka','7–9s'),('13.2','3 · Pasangan','9–16s'),('20.5','4 · Salam','16–23s'),('29.0','5 · Pengantin Perempuan','23–31s'),('36.4','6 · Pengantin Lelaki','31–39s'),('45.5','7 · Butiran Majlis','39–47s'),('52.6','8 · Doa','47–54s'),('59.0','9 · Penutup','54–60s')]
tw,th=540,810; pad=40; lab=90
W=3*tw+4*pad; H=3*(th+lab)+4*pad+120
sheet=Image.new('RGB',(W,H),(246,238,223)); dr=ImageDraw.Draw(sheet)
F='/home/user/card-invitation/src/fonts/'
title=ImageFont.truetype(F+'Allura.ttf',90); cap=ImageFont.truetype(F+'Cormorant.ttf',34); cap.set_variation_by_axes([600]); small=ImageFont.truetype(F+'Cormorant.ttf',26); small.set_variation_by_axes([500])
dr.text((W/2,80),'Amirah & Halim — Storyboard (Draf)',font=title,fill=(122,82,54),anchor='mm')
for i,(t,name,rng) in enumerate(items):
    im=Image.open(f'{d}/t{float(t):.2f}.png').convert('RGB').resize((tw,th),Image.LANCZOS)
    x=pad+(i%3)*(tw+pad); y=140+pad+(i//3)*(th+lab+pad)
    sheet.paste(im,(x,y)); dr.rectangle([x-1,y-1,x+tw,y+th],outline=(157,173,134),width=2)
    dr.text((x,y+th+14),name,font=cap,fill=(94,63,42)); dr.text((x+tw,y+th+20),rng,font=small,fill=(125,141,103),anchor='ra')
sheet.save('/home/user/card-invitation/draft/DRAFT_Storyboard_Amirah-Halim.jpg',quality=92)
