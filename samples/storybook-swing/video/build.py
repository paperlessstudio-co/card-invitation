# Hasilkan halaman khas video (masa dikawal, tiada butang) daripada site/index.html
# python3 build.py site/index.html video.html [--watermark]   (video 45 saat: kad pembuka 6 s, adegan 34 s, kad penutup)
import pathlib,sys
src,out=map(pathlib.Path,sys.argv[1:3]); s=src.read_text()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
r('.f{transition:opacity 1s}','');r(';transition:opacity .9s,transform .9s,visibility 0s .9s','')
r('<button id="open">Buka Jemputan</button>','<i id="open"></i>')
r('<p class="ser">Khas buat</p><p>Tuan / Puan / Encik / Cik</p>','<p class="ser">Dengan penuh rasa kesyukuran, kami</p><p>[Nama Penuh Bapa]<br>&amp;<br>[Nama Penuh Ibu]</p><p class="ser" style="margin-top:8px">menjemput Dato’ | Datin | Tuan | Puan<br>Encik | Cik seisi keluarga ke majlis<br>perkahwinan anakanda kami</p>')
r('</section>\n<section id="more">','''<div id="end"><p class="ser">Atur cara</p><dl id="prog2"></dl><hr><p class="ser">Lokasi</p><p data-place></p><hr><p class="ser">Hubungi</p><p>[Nama Waris 1] · 01X-XXX XXXX<br>[Nama Waris 2] · 01X-XXX XXXX</p><hr><p>Kehadiran dan doa restu anda<br>amat kami hargai</p><p class="scr"><span data-a></span> <i>&amp;</i> <span data-b></span></p></div></section>\n<section id="more">''')
r('</style>','''#end{position:absolute;inset:auto 7%;top:50%;padding:36px 20px 24px;text-align:center;background:#fffaf0f2;border-radius:24px;outline:1.5px solid #d9b98c;outline-offset:-10px;box-shadow:0 10px 34px #5a3c2b55;opacity:0}#end p{margin:0}#end .ser{font-size:29px;margin-bottom:6px}#end hr{border:0;border-top:1px solid #dcc6a4;margin:14px 30px}#wm{position:absolute;left:0;right:0;top:93.2%;text-align:center;font:italic 600 21px "Cormorant Garamond",serif;letter-spacing:.08em;color:#fffdf5;opacity:.9;text-shadow:0 1px 5px #3b271f}#end .scr{font-size:58px;margin-top:12px}#end dl{font-size:17px}main{max-width:none}</style>''')
r("$('#map').href","$('#prog2').innerHTML=$('#prog').innerHTML;$('#map').href")
r("$('#'+n).classList.toggle('off',!on)","const q=(a,b)=>Math.min(1,Math.max(0,(t-a)/1))*(1-Math.min(1,Math.max(0,(t-b)/1)));$('#'+n).classList.remove('off');$('#'+n).style.opacity=t0==null?0:Math.max(q(s[0],s[1]),q(s[2],99))")
r("ready.then(()=>calm?draw():requestAnimationFrame(loop));","""const cl=v=>Math.min(1,Math.max(0,v)),ez=v=>v*v*(3-2*v);
window.go=Promise.all([ready,document.fonts.ready]);window.frame=v=>{t0=v<6?null:6000;done=true;crowd=v<6?0:cl((v-6.3)/1.3);draw(v*1000);const o=ez(cl((v-6)/.9)),c=$('#cover');c.style.opacity=1-o;c.style.transform=`translateY(${-30*o}px) scale(${1+.04*o})`;const e=ez(cl((v-39.2)/1.2)),d=$('#end');d.style.opacity=e;if(e)$('#cards').style.opacity=1-e;d.style.transform=`translateY(calc(-50% + ${26*(1-e)}px))`};""")
if '--watermark' in sys.argv: r('<div id="end">','<div id="wm">@paperlessstudio.co</div><div id="end">'); s=s.replace('#wm{','#wm{z-index:5;')
out.write_text(s)
