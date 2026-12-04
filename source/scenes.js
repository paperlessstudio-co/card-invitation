// ---------- content ----------
const DIV = '<span class="div"><b></b> <i></i> <b></b></span>';
const BIS = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';
const T = (y,cls,size,html,t=0,anim='fade',extra='') => ({y,cls,size,html,t,anim,extra});
const CAL = (() => { // Disember 2026: 1 Dis = Selasa
  let h='<table class="cal"><tr>'+['A','I','S','R','K','J','S'].map(d=>`<th>${d}</th>`).join('')+'</tr>';
  let d=1-2; for(let r=0;r<5;r++){h+='<tr>';for(let c=0;c<7;c++,d++){
    h+= (d<1||d>31)?'<td></td>':`<td data-d="${d}" class="${d===12?'on':''}">${d===12?'<div class="hl"></div>':''}<span>${d}</span></td>`;}h+='</tr>';}
  return h+'</table>';})();
const SCENES = {
 title:{start:0,end:7.4,els:[
  T(436,'ar',60,BIS,1.9),
  T(585,'cap',32,'Majlis',2.05),
  T(636,'capd',50,'PERTUNANGAN',2.15,'fade','letter-spacing:.2em'),
  T(738,'scr',150,'Sakinah',2.45,'wipe'),
  T(880,'amp',130,'&amp;',3.05),
  T(990,'scr',150,'Hisham',3.15,'wipe'),
  T(1180,'',22,DIV,3.6),
  T(1240,'capd',42,'SABTU <span style="color:var(--gold)">|</span> 12 . 12 . 2026',3.7),
  T(1330,'ar',58,'وَخَلَقْنَاكُمْ أَزْوَاجًا',4.0),
  T(1425,'ital',32,'“Dan Kami ciptakan kamu berpasang-pasangan.”',4.15,'fade','color:var(--rosed)'),
  T(1478,'cap',21,'Surah An-Naba’ · 78:8',4.3),
 ]},
 invite:{start:7.2,end:14.2,els:[
  T(404,'ar',50,'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ',0.35),
  T(500,'body',35,'Dengan penuh rasa kesyukuran ke hadrat Ilahi,',0.55),
  T(550,'body',35,'kami sekeluarga dengan segala hormatnya menjemput',0.65),
  T(608,'ital',32,'Dato’ | Datin | Tuan | Puan | Encik | Cik',0.8),
  T(660,'body',35,'ke Majlis Pertunangan dua hati yang kami kasihi:',0.95),
  T(728,'scr',96,'Nor Sakinah',1.3,'wipe'),
  T(848,'ital',25,'puteri kepada',1.9),
  T(882,'body',29,'Saiful bin Syahadan &amp; Ayang binti Yusof',2.0,'fade','font-weight:600'),
  T(906,'amp',96,'&amp;',2.25),
  T(986,'scr',96,'Mohd Norhisham',2.4,'wipe'),
  T(1106,'ital',25,'putera kepada',3.0),
  T(1140,'body',29,'Mohd Alaudin bin Suud &amp;',3.1,'fade','font-weight:600'),
  T(1178,'body',29,'Sadarwati @ Andi Wati binti A Mohd Noor',3.2,'fade','font-weight:600'),
  T(1248,'',22,DIV,3.4),
  T(1290,'cap',22,'Pada',3.5),
  T(1328,'capd',38,'SABTU <span style="color:var(--gold)">|</span> 12 DISEMBER 2026',3.6),
  T(1398,'cap',22,'Bertempat di',3.75),
  T(1436,'body',38,'Homestay Taman Bahagia 2, Sandakan',3.85,'fade','font-weight:700'),
 ]},
 cal:{start:14.0,end:20.6,els:[
  T(500,'cap',23,'Yang akan berlangsung pada',0.4),
  T(548,'scr',112,'Disember',0.7,'wipe'),
  T(690,'cap',30,'2026',1.15,'fade','color:var(--goldd);font-weight:600'),
  {y:752,cls:'',size:38,html:CAL,t:1.3,anim:'cal'},
  T(1192,'',22,DIV,2.6),
  T(1240,'capd',40,'SABTU <span style="color:var(--gold)">|</span> 12 . 12 . 2026',2.7),
  T(1300,'ital',34,'3 Rejab 1448H  ·  Jam 10.00 Pagi',2.85,'fade','color:var(--rosed)'),
  T(1372,'cap',21,'Bertempat di',3.0),
  T(1406,'body',33,'Lot 80, Lorong Bahagia 2,',3.1,'fade','font-weight:700'),
  T(1448,'body',33,'Homestay Taman Bahagia 2,',3.2,'fade','font-weight:700'),
  T(1490,'body',33,'Batu 7, Sandakan, Sabah',3.3,'fade','font-weight:700'),
 ]},
 doa:{start:20.4,end:26.0,els:[
  T(500,'ar',56,BIS,0.35),
  T(614,'scr',100,'Doa Buat Mereka',0.6,'wipe'),
  T(770,'',22,DIV,1.2),
  T(840,'body',34,'Ya Allah, rahmatilah ikatan pertunangan ini dan',1.35,'fade','font-style:italic'),
  T(898,'body',34,'limpahkanlah keberkatan-Mu ke atas dua hati yang',1.45,'fade','font-style:italic'),
  T(956,'body',34,'telah Engkau pertemukan.',1.55,'fade','font-style:italic'),
  T(1046,'body',34,'Teguhkanlah iman mereka, satukanlah kasih mereka',1.75,'fade','font-style:italic'),
  T(1104,'body',34,'dalam ketaatan kepada-Mu, peliharalah mereka',1.85,'fade','font-style:italic'),
  T(1162,'body',34,'daripada segala dugaan, dan permudahkanlah',1.95,'fade','font-style:italic'),
  T(1220,'body',34,'perjalanan mereka menuju ke gerbang pernikahan',2.05,'fade','font-style:italic'),
  T(1278,'body',34,'yang Engkau redhai.',2.15,'fade','font-style:italic'),
  T(1370,'cap',22,'Aamiin Ya Rabbal ‘Alamin',2.4),
 ]},
 mono:{start:25.8,end:99,els:[
  {y:490,cls:'',size:10,html:'<svg width="420" height="420" viewBox="0 0 420 420" style="overflow:visible"><circle class="ring" cx="210" cy="210" r="196" fill="none" stroke="#c4a57c" stroke-width="3" pathLength="1"/><circle class="ring" cx="210" cy="210" r="182" fill="none" stroke="#c4a57c" stroke-width="1.4" pathLength="1"/><rect x="203" y="7" width="14" height="14" transform="rotate(45 210 14)" fill="#c4a57c"/><rect x="203" y="399" width="14" height="14" transform="rotate(45 210 406)" fill="#c4a57c"/></svg>',t:0.3,anim:'ring'},
  T(628,'scr',128,'S<span class="amp" style="font-size:1.05em;margin:0 .1em">&amp;</span>H',0.7,'wipe'),
  T(940,'body',36,'Kehadiran serta doa restu daripada',1.6),
  T(1004,'body',36,'Dato’ | Datin | Tuan | Puan | Encik | Cik',1.7),
  T(1068,'body',36,'amatlah kami hargai.',1.8),
  T(1146,'',22,DIV,2.1),
  T(1196,'scr',104,'Sakinah <span class="amp" style="font-size:1.05em">&amp;</span> Hisham',2.3,'wipe'),
  T(1352,'capd',38,'12 . 12 . 2026',3.1),
  T(1414,'cap',22,'Homestay Taman Bahagia 2 · Sandakan',3.25,'fade','color:var(--goldd)'),
 ]},
};
const STATIC = {start:0,end:99,els:[
  T(282,'ar',56,BIS),
  T(405,'cap',28,'Majlis'),
  T(446,'capd',46,'PERTUNANGAN',0,'fade','letter-spacing:.2em'),
  T(522,'body',32,'Dengan penuh rasa kesyukuran ke hadrat Ilahi,'),
  T(566,'body',32,'kami sekeluarga menjemput'),
  T(610,'ital',30,'Dato’ | Datin | Tuan | Puan | Encik | Cik'),
  T(654,'body',32,'ke majlis pertunangan dua hati yang kami kasihi'),
  T(708,'scr',92,'Nor Sakinah'),
  T(818,'ital',24,'puteri kepada'),
  T(848,'body',28,'Saiful bin Syahadan &amp; Ayang binti Yusof',0,'fade','font-weight:600'),
  T(884,'amp',64,'&amp;'),
  T(960,'scr',92,'Mohd Norhisham'),
  T(1072,'ital',24,'putera kepada'),
  T(1102,'body',28,'Mohd Alaudin bin Suud &amp;',0,'fade','font-weight:600'),
  T(1136,'body',28,'Sadarwati @ Andi Wati binti A Mohd Noor',0,'fade','font-weight:600'),
  T(1180,'',20,DIV),
  T(1210,'cap',22,'Pada'),
  T(1242,'capd',38,'SABTU <span style="color:var(--gold)">|</span> 12 DISEMBER 2026'),
  T(1288,'ital',29,'3 Rejab 1448H  ·  Jam 10.00 Pagi',0,'fade','color:var(--rosed)'),
  T(1342,'cap',21,'Bertempat di'),
  T(1374,'body',31,'Lot 80, Lorong Bahagia 2,',0,'fade','font-weight:700'),
  T(1413,'body',31,'Homestay Taman Bahagia 2,',0,'fade','font-weight:700'),
  T(1452,'body',31,'Batu 7, Sandakan, Sabah',0,'fade','font-weight:700'),
  T(1506,'ar',40,'وَخَلَقْنَاكُمْ أَزْوَاجًا'),
  T(1568,'ital',25,'“Dan Kami ciptakan kamu berpasang-pasangan.”',0,'fade','color:var(--rosed)'),
  T(1606,'cap',17,'Surah An-Naba’ · 78:8'),
]};
// ---------- build DOM ----------
const MODE = new URLSearchParams(location.search).get('mode')||'video';
const root=document.getElementById('scenes');
const built=[];
function build(name,sc){
  const div=document.createElement('div'); div.className='scene'; root.appendChild(div);
  const els=sc.els.map(e=>{const n=document.createElement('div'); n.className='el '+e.cls;
    n.style.top=e.y+'px'; n.style.fontSize=e.size+'px'; n.style.cssText+=e.extra||''; n.innerHTML=e.html; div.appendChild(n); return {e,n};});
  built.push({name,sc,div,els});
}
if(MODE==='static') build('static',STATIC); else for(const k in SCENES) build(k,SCENES[k]);
// ---------- helpers ----------
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return 1-Math.pow(1-x,3)};
const eio=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// petals
const PET=[];const pr=rng(7);const pe=document.getElementById('petals');
const PCOL=[['#f4c3cc','#e39aab'],['#f7d6db','#eab0bd'],['#f3e3cf','#dcc09a'],['#efb7c3','#d98a9e']];
for(let i=0;i<18;i++){const d=document.createElement('div');d.className='petal';const c=PCOL[i%4];
  d.style.background=`linear-gradient(135deg,${c[0]},${c[1]})`;d.style.opacity=.85;pe.appendChild(d);
  PET.push({d,x0:pr()*1080,t0:pr()*36-4,dur:9+pr()*6,sway:40+pr()*70,ph:pr()*6.28,sc:.6+pr()*.6,rot:pr()*360,rs:(pr()-.5)*260});}
const SPK=[];const sr=rng(3);const sp=document.getElementById('sparks');
for(let i=0;i<26;i++){const d=document.createElement('div');d.className='spark';sp.appendChild(d);
  SPK.push({d,x:120+sr()*840,y:200+sr()*1550,ph:sr()*6.28,f:.4+sr()*.8,s:.6+sr()*1.4});}
// ---------- render(t) ----------
function elState(e,n,lt){
  const a=lt-e.t;
  if(e.anim==='wipe'){const p=eio(a/1.0);n.style.clipPath=`inset(-60px ${(1-p)*100}% -60px -60px)`;n.style.opacity=clamp(a/0.25);n.style.filter=`blur(${(1-ease(a/0.6))*3}px)`;return;}
  if(e.anim==='ring'){n.querySelectorAll('.ring').forEach(c=>{c.style.strokeDasharray=1;c.style.strokeDashoffset=1-eio(a/1.4);});n.style.opacity=clamp(a/0.3);return;}
  if(e.anim==='cal'){n.style.opacity=clamp(a/0.5);n.querySelectorAll('th').forEach((th,i)=>{th.style.opacity=clamp((a-i*0.05)/0.4)});
    n.querySelectorAll('td[data-d]').forEach(td=>{const d=+td.dataset.d;const k=clamp((a-0.3-d*0.03)/0.4);td.style.opacity=k;
      const hl=td.querySelector('.hl');if(hl){const q=ease((a-1.6)/0.6);hl.style.transform=`scale(${q})`;hl.style.opacity=q;td.style.color=q>0.5?'#fffaf5':'';}});return;}
  const p=ease(a/0.9);n.style.opacity=clamp(a/0.7);n.style.transform=`translateY(${(1-p)*16}px)`;n.style.filter=`blur(${(1-p)*5}px)`;
}
window.render=function(t){
  // arch intro
  const ai=ease(t/1.1);
  document.getElementById('arch').style.opacity=MODE==='static'?1:0.35+0.65*ai;
  document.getElementById('shadow').style.opacity=MODE==='static'?1:ai;
  document.getElementById('arch').style.transform=document.getElementById('shadow').style.transform=MODE==='static'?'':`scale(${1.03-0.03*ai})`;
  // roses
  const ri=MODE==='static'?1:ease((t-0.25)/1.6);
  const th1=MODE==='static'?0.09:0.09+1.27*Math.sin(2*Math.PI*(t-2.4)/18);
  const th2=MODE==='static'?-0.2:-0.2+1.19*Math.sin(2*Math.PI*(t-14.5)/22);
  const tl=document.getElementById('rtl'),br=document.getElementById('rbr');
  tl.style.transformOrigin='-82px 84px'; br.style.transformOrigin='431px 434px';
  tl.style.transform=`translate(${(1-ri)*-300}px,${(1-ri)*-260}px) scale(${0.85+0.15*ri}) rotate(${th1+(1-ri)*9}deg)`;
  br.style.transform=`translate(${(1-ri)*300}px,${(1-ri)*260}px) scale(${0.85+0.15*ri}) rotate(${th2-(1-ri)*9}deg)`;
  tl.style.opacity=br.style.opacity=clamp(ri*1.6);
  // sweep: intro + between scenes
  const band=document.querySelector('#sweep .band');
  const sweeps=MODE==='static'?[]:[0.9,7.0,13.8,20.2,25.6];let sx=-900;
  for(const s of sweeps){if(t>=s&&t<s+1.6){sx=-700+eio((t-s)/1.6)*2200;}}
  band.style.left=sx+'px';
  // scenes
  for(const b of built){const {sc,div,els}=b;
    if(MODE==='static'){els.forEach(({e,n})=>elState(e,n,99));div.style.opacity=1;continue;}
    const lt=t-sc.start;
    if(t<sc.start-0.01||t>sc.end+0.01){div.style.display='none';continue;}
    div.style.display='';
    const out=clamp((t-(sc.end-0.7))/0.7);
    div.style.opacity=1-out; div.style.filter=out>0?`blur(${out*8}px)`:'';
    els.forEach(({e,n})=>elState(e,n,lt));
  }
  // petals
  PET.forEach(p=>{const u=(t-p.t0)/p.dur; if(MODE==='static'||u<0||u>1){p.d.style.display='none';return;}
    p.d.style.display='';const y=-60+u*2050,x=p.x0+Math.sin(p.ph+u*6)*p.sway;
    p.d.style.transform=`translate(${x}px,${y}px) rotate(${p.rot+p.rs*u*p.dur/10}deg) scale(${p.sc},${p.sc*(0.6+0.4*Math.abs(Math.cos(p.ph+u*9)))})`;});
  SPK.forEach(s=>{const v=MODE==='static'?0:Math.max(0,Math.sin(s.ph+t*s.f*3))**3*clamp((t-0.5)/1);
    s.d.style.opacity=v;s.d.style.transform=`translate(${s.x}px,${s.y-t*6}px) scale(${s.s})`;});
};
window.READY=document.fonts.ready.then(()=>{render(MODE==='static'?99:0);return true});
