let sd=7;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};const r=(a,b)=>a+(b-a)*R();const pick=a=>a[Math.floor(R()*a.length)];
const INK='#6a4632';
const P=(d,f,w=2.4,x='')=>`<path d="${d}" fill="${f}" stroke="${w?INK:'none'}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
const L=(d,c=INK,w=2,o=1,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const E=(x,y,a,b,f,w=0,o=1,t='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${w?INK:'none'}" stroke-width="${w}" opacity="${o}" ${t}/>`;
const G=(x,y,s,a,c,f='')=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" ${f}>${c}</g>`;
const blur=(c,b)=>`<g filter="url(#b${b})">${c}</g>`;
// ---------- botany
const leaf=(x,y,l,a,c=pick(['#7f9a5c','#6b8a55','#93a968','#5d7d52']),wd=.3)=>G(x,y,1,a,P(`M0 0C${l*.25} ${-l*wd} ${l*.7} ${-l*wd} ${l} 0C${l*.7} ${l*wd} ${l*.25} ${l*wd} 0 0`,c,2)+`<path d="M${l*.05} 0C${l*.3} ${l*wd*.8} ${l*.7} ${l*wd*.7} ${l*.95} 1Z" fill="#33552f" opacity=".2"/>`+L(`M2 0H${l*.88}`,'#e9efc6',1.6,.65)+[.3,.5,.7].map(t=>L(`M${l*t} 0l${l*.1} ${-l*wd*.45}M${l*t} 0l${l*.1} ${l*wd*.45}`,'#e9efc6',1.1,.5)).join(''));
const petal=(w,h)=>`M0 0C${-w} ${-h*.25} ${-w*1.05} ${-h*.95} ${-w*.25} ${-h}C${-w*.05} ${-h*.93} ${w*.1} ${-h*.94} ${w*.3} ${-h}C${w*1.05} ${-h*.9} ${w} ${-h*.25} 0 0Z`;
function peony(x,y,s,h=0){const C=[['url(#pk1)','#e58f9b'],['url(#pc1)','#eaa98c'],['url(#cr1)','#e2c39c']][h];let o='';
 [[8,70,100,0],[8,60,84,22],[7,48,66,8],[6,37,50,30],[5,27,36,10]].forEach(([n,w,H,off],k)=>{for(let i=0;i<n;i++){const a=off+i*360/n+r(-5,5);o+=G(0,0,1,a,P(petal(w*.5*r(.93,1.1),H*r(.94,1.05)),C[0],2)+L(`M0 ${-H*.35}L${r(-4,4)} ${-H*.8}`,C[1],2.2,.55)+L(`M${-w*.12} ${-H*.4}L${-w*.2} ${-H*.78}M${w*.12} ${-H*.4}L${w*.2} ${-H*.75}`,C[1],1.5,.45))}
  o+=E(0,0,H*.62,H*.62,C[1],0,.13)});
 o+=E(0,0,13,13,'#e9b750',1.6);for(let i=0;i<11;i++)o+=E(Math.cos(i)*r(5,15),Math.sin(i*1.7)*r(5,15),3,3,'#fbe08a',1);
 return G(x,y,s,r(0,360),o)}
function hibiscus(x,y,s,a=0,red=0){let o='';for(let i=0;i<5;i++)o+=G(0,0,1,i*72,P('M0 0C-34 -22 -66 -62 -44 -100C-32 -116 -14 -104 -4 -113C10 -122 34 -112 45 -98C64 -62 30 -22 0 0Z',red?'url(#hr)':'url(#hp)',2.2)+[-22,-9,5,19].map(k=>L(`M0 -14Q${k*.6} -50 ${k*1.4} -88`,red?'#a92f3c':'#d0607a',1.6,.5)).join(''));
 o+=E(0,0,17,17,'#a52a43',0,.55);o+=L('M0 0Q22 -26 34 -74','#f4d6a2',8)+L('M0 0Q22 -26 34 -74',INK,1.2,.5);for(let i=0;i<13;i++)o+=E(r(20,44),r(-88,-44),3.6,3.6,'#f6c64c',1.1);return G(x,y,s,a,o)}
function frangi(x,y,s,a=0){let o='';for(let i=0;i<5;i++)o+=G(0,0,1,i*72,P('M0 0C-30 -14 -34 -58 -8 -72C14 -76 30 -48 20 -22C14 -8 6 -2 0 0Z','url(#fr)',2)+L('M2 -14Q2 -36 -4 -58','#e7b75d',1.3,.4));return G(x,y,s,a,o+E(0,0,5,5,'#e8a53a'))}
function daisy(x,y,s,c='#fffaf0'){let o='';const n=7;for(let i=0;i<n;i++)o+=G(0,0,1,i*360/n,P(petal(8,24),c,1.6));return G(x,y,s,r(0,60),o+E(0,0,7,7,'#eebc45',1.5))}
const bell=(x,y,h,a)=>{let o=L(`M0 0Q8 ${-h*.6} 44 ${-h}`,'#6d8b52',4);for(let i=0;i<6;i++){const t=.45+i*.1,px=44*t*t+4,py=-h*t;o+=L(`M${px} ${py}q12 -4 15 6`,'#6d8b52',2)+G(px+15,py+6,1,0,P('M-8 0C-10 12 -13 16 -14 20Q-7 16 0 21Q7 16 14 20C12 14 10 10 8 0Q0 -6 -8 0Z','#fffdf4',1.8))}return G(x,y,1,a,o)};
const tuft=(x,y,s,c=pick(['#8ca35c','#7a9654','#a3b56c']))=>{let o='';for(let i=0;i<6;i++){const k=r(-20,20);o+=L(`M${k*.3} 0Q${k*.5} ${-r(12,24)} ${k} ${-r(24,44)}`,c,3.2,.9)}return G(x,y,s,0,o)};
function bush(x,y,w,h,cs,fl){let o='';for(let i=0;i<26;i++){const a=r(Math.PI,2*Math.PI),q=Math.sqrt(R());o+=E(x+Math.cos(a)*w*q*.8,y+Math.sin(a)*h*q*.8,r(.2,.32)*w,r(.22,.34)*h,pick(cs),0,.9)}
 for(let i=0;i<70;i++){const a=r(Math.PI,2*Math.PI),q=Math.sqrt(R());o+=G(x+Math.cos(a)*w*q,y+Math.sin(a)*h*q,1,r(0,360),`<path d="M0 0Q9 -8 20 0Q9 7 0 0" fill="${pick([...cs,'#c6cf86','#4f7048'])}" opacity=".85"/>`)}
 if(fl)for(let i=0;i<13;i++){const a=r(Math.PI*1.05,1.95*Math.PI),q=r(.3,.95);o+=daisy(x+Math.cos(a)*w*q,y+Math.sin(a)*h*q,r(.45,.7),fl)}return o}
function palm(x,y,h,s,b=30){let o=P(`M${x-9*s} ${y}Q${x+b-10*s} ${y-h*.5} ${x+b*1.6-5*s} ${y-h}L${x+b*1.6+5*s} ${y-h}Q${x+b+10*s} ${y-h*.5} ${x+11*s} ${y}Z`,'#b08a63',1.8);for(let i=1;i<9;i++){const t=i/9;o+=L(`M${x+b*1.6*t*(1.1-.1*t)-7*s} ${y-h*t}q${8*s} 5 ${14*s} 0`,INK,1.2,.5)}
 const X=x+b*1.6,Y=y-h;for(const a of[-172,-150,-120,-92,-62,-32,-8,14,166]){const l=r(95,122)*s,c=pick(['#6f8f55','#84a160','#5f8250']);let f=`M0 0Q${l*.5} ${-l*.22} ${l} ${l*.16}`;let q='';for(let i=1;i<13;i++){const t=i/13,px=l*t,py=2*t*(1-t)*-l*.22+t*t*l*.16;q+=`M${px} ${py}l${9*s} ${22*s*(1.15-t*.7)}M${px} ${py}l${11*s} ${-13*s*(1.1-t)}`}o+=G(X,Y,1,Math.abs(a)>90?a+180:a,`<g ${Math.abs(a)>90?'transform="scale(-1 1)"':''}>${L(f,c,4*s)+L(q,c,3.6*s)}</g>`)}
 return o+[[-8,6],[7,8],[0,13]].map(p=>E(X+p[0]*s,Y+p[1]*s,8*s,9*s,'#a98a4e',1.5)).join('')}
const egret=(x,y,s,f=1)=>`<g transform="translate(${x} ${y}) scale(${s*f} ${s})">${L('M-4 34L-6 84M12 34L14 84','#5a5148',3.4)}${P('M-54 12C-34 -20 6 -26 26 -6C36 8 26 34 0 36C-22 36 -36 22 -54 12Z','#fffdf6')}${P('M14 -6C22 -24 6 -40 12 -62C16 -80 36 -82 42 -68C38 -62 30 -64 28 -56C24 -40 40 -26 28 4Z','#fffdf6')}${P('M40 -73L74 -62L40 -63Z','#eeb24a',1.8)}${E(33,-70,2.6,2.6,'#3b2a22')}${L('M-44 12C-24 0 -4 4 8 18M-34 18C-18 12 -8 14 0 24','#b9c2c0',2.6,.9)}</g>`;
// ---------- layers
function back(){let o=`<rect width="1080" height="1920" fill="url(#sky)"/>`;
 o+=blur(E(250,330,250,250,'#fff3cf',0,.9)+[[820,300,240,46],[640,360,190,34],[930,420,220,40],[170,470,220,36],[420,215,200,34]].map(c=>E(...c,'#fffaf0',0,.85)+E(c[0]+40,c[1]+22,c[2]*.7,c[3]*.6,'#f5cfc0',0,.5)).join(''),18);
 for(const[a,op]of[[14,.3],[24,.24],[36,.2]])o+=blur(`<path d="M210 250L${210+Math.sin(a/57)*1300-60} 1100L${210+Math.sin(a/57)*1300+70} 1100Z" fill="#fff6d8" opacity="${op}"/>`,18);
 const hill=(d,f)=>P(d+'V1100H0Z',f,0);
 o+=hill('M0 690C120 590 220 600 330 660C450 560 560 540 690 640C800 570 940 560 1080 650','url(#h1)');
 o+=hill('M0 740C160 660 280 700 400 730C540 660 680 680 800 730C900 690 1000 690 1080 720','url(#h2)');
 o+=hill('M0 790C150 730 330 770 480 785C650 740 860 760 1080 780','url(#h3)');
 for(let i=0;i<60;i++){const x=r(0,1080);o+=E(x,790+r(-14,12),r(14,30),r(12,26),pick(['#86a06a','#9bb078','#73905f','#aabb84']),0,.85)}
 // paddy
 o+=P('M0 800C300 780 700 790 1080 796V1300H0Z','#c3cc7e',0);
 const T=[805,828,858,898,950,1014,1092,1300];T.slice(0,-1).forEach((y,i)=>{const y2=T[i+1];o+=P(`M-10 ${y}Q300 ${y-14} 560 ${y+4}T1090 ${y}V${y2+6}Q700 ${y2-12} 420 ${y2+4}T-10 ${y2}Z`,['#cfd58c','#b4c574','#c9d083','#a5bb6a','#bccb7a','#a4ba69','#b3c674'][i],0);o+=L(`M-10 ${y}Q300 ${y-14} 560 ${y+4}T1090 ${y}`,'#8a8a4e',1.6+i*.35,.6);
  const n=110-i*8;for(let k=0;k<n;k++){const x=r(0,1080),yy=r(y+8,y2-2),q=.35+i*.17;o+=L(`M${x} ${yy}q${-3*q} ${-12*q} ${-8*q} ${-20*q}M${x} ${yy}q${2*q} ${-14*q} ${7*q} ${-21*q}M${x} ${yy}v${-23*q}`,pick(['#8ea655','#7d9850','#dbe09c','#99ae5c']),1.2+i*.25,.75)}});
 // stream
 o+=P('M660 806C760 830 620 868 760 912C940 965 800 1030 930 1100C1000 1150 960 1240 900 1330H1090V1010C1010 960 1040 930 950 880C860 840 830 830 730 804Z','url(#wa)',2);
 for(let i=0;i<34;i++){const y=r(835,1190),x=(y<900?r(730,850):y<1000?r(850,1010):r(940,1070)),w=r(14,46)*(y/1000);o+=L(`M${x} ${y}q${w/2} ${r(-5,5)} ${w} 0`,pick(['#ffffff','#5f9db0','#dff1ee']),2.4,.7)}
 // house
 o+=palm(56,850,300,1.05,-14)+palm(262,838,262,.75,-8)+palm(1010,815,250,.8,-20)+palm(925,806,165,.55,14);
 let h='';[[-120,0],[-62,0],[0,0],[62,0],[118,0]].forEach(([x])=>h+=P(`M${x-6} 60h12v66h-12Z`,'#8e6547',1.8));
 h+=P('M-130 -30H126V66H-130Z','url(#wood)');for(let x=-112;x<126;x+=18)h+=L(`M${x} -28V64`,INK,1.1,.35);
 [[-96],[62]].forEach(([x])=>{h+=P(`M${x} -14h40v50h-40Z`,'#5b7f80',2)+P(`M${x-15} -14h15v50h-15Z`,'#e4c58d',1.6)+P(`M${x+40} -14h15v50h-15Z`,'#e4c58d',1.6)+L(`M${x+20} -14v50M${x} 10h40`,'#f4e3bb',2)});
 h+=P('M-22 -18h40v84h-40Z','#6e4a35',2)+P('M-170 -24L-112 -122H108L166 -24Q0 -38 -170 -24Z','url(#roof)');for(let i=0;i<7;i++)h+=L(`M${-160+i*8} ${-40-i*12}Q0 ${-52-i*12} ${156-i*8} ${-40-i*12}`,INK,1.2,.35);
 h+=P('M-52 -90L0 -168L52 -90Z','url(#roof)')+P('M-28 -94L0 -138L28 -94Z','#efd6a2',1.8)+L('M-14 -94L0 -138L14 -94M0 -94V-138',INK,1.2,.6)+L('M0 -168l-9 -20M0 -168l9 -20',INK,4);
 for(let i=0;i<5;i++)h+=P(`M${-30-i*3} ${66+i*13}h${56+i*6}v8h${-56-i*6}Z`,'#c69a6c',1.7);
 o+=G(205,835,.86,0,h);o+=bush(70,968,80,50,['#7f9c5b','#95ac68','#6c8b52'],'#f7b9bf')+bush(335,962,58,34,['#8aa562','#a2b56e'],'#fff');
 // bridge
 o+=P('M690 985Q850 905 1030 978L1030 1000Q850 930 690 1008Z','#b98a5e')+[720,775,830,885,940,995].map(x=>{const y=990-Math.sin((x-690)/340*Math.PI)*42;return P(`M${x-5} ${y-50}h10v56h-10Z`,'#a87a52',1.8)}).join('')+L('M705 940Q850 868 1010 932','#a87a52',8)+L('M705 936Q850 864 1010 928',INK,1.6,.7);
 o+=egret(905,1068,.92)+egret(1006,1092,.8,-1);[[860,1130],[985,1170],[1040,1128]].forEach(([x,y])=>o+=P(`M${x-26} ${y}a26 9 0 1 1 26 9l3 -9Z`,'#7fa266',1.7)+G(x+8,y-5,.42,0,[-50,-25,0,25,50].map(a=>G(0,0,1,a,P(petal(13,42),'#f6bcc6',2.6))).join('')));
 return o}
function mid(){let o='';
 o+=P('M-20 1250C150 1190 330 1225 540 1240C760 1255 930 1190 1100 1236V1940H-20Z','url(#gr)',0);
 for(let i=0;i<420;i++){const y=r(1240,1900);o+=L(`M${r(0,1080)} ${y}q${r(-6,6)} -10 ${r(-9,9)} ${-r(16,30)}`,pick(['#8da35c','#a9b86e','#c9d18a','#7b9550']),2.6,.6)}
 o+=blur(E(540,1462,270,30,'#4f6a3d',0,.45),18);
 for(let i=0;i<24;i++)o+=tuft(r(10,1070),r(1236,1290),r(.6,1.1));
 for(let i=0;i<55;i++){const x=r(20,1060),y=r(1290,1560);o+=daisy(x,y,r(.3,.55),pick(['#fffaf0','#fbd3d6','#f9e3a4']))}
 o+=bush(1030,1290,95,74,['#8aa562','#a2b56e','#75935a'],'#fbd0d4');
 // trunk
 o+=P('M-30 1330C60 1290 60 1150 40 980C20 800 60 640 10 420L-30 380Z','url(#bark)',2.6);for(let i=0;i<26;i++){const y=r(470,1290);o+=L(`M${r(-10,30)} ${y}q${r(-8,14)} 26 ${r(-6,8)} ${r(40,70)}`,INK,2,.35)}
 o+=P('M-20 640C80 560 160 400 330 330C540 262 760 300 1000 262L1006 280C770 330 560 304 356 372C220 420 130 590 -20 760Z','url(#bark)',2.6);
 o+=P('M760 292C850 250 920 200 1000 190L1004 200C930 222 870 262 800 300Z','#b69678',2.2);
 for(let i=0;i<20;i++){const x=r(230,900);o+=L(`M${x} ${330-(x-330)*.06+r(-10,20)}q30 -8 56 -8`,INK,1.7,.35)}
 return o}
function branchTop(){let o='';const cl=(x,y,s,n)=>{let q='';for(let i=0;i<9;i++)q+=leaf(0,0,r(105,150),i*40+r(-12,12),undefined,.22);for(let i=0;i<n;i++)q+=frangi(Math.cos(i*2.4)*(i?46:0),Math.sin(i*2.4)*(i?40:0),r(.55,.72),r(0,72));return G(x,y,s,0,q)};
 o+=cl(120,470,.95,5)+cl(40,330,1.1,4)+cl(300,340,.8,4)+cl(1010,205,1.05,5)+cl(930,300,.75,3)+cl(1050,330,.85,3)+cl(30,640,.8,3)+cl(560,300,.55,3)+cl(745,290,.6,2);return o}
function couple(rope=true,people=true,O={}){let o='';
 const seat=1176;
 if(rope)for(const x of[322,758]){o+=L(`M${x} 325L${x} ${seat+6}`,INK,11)+L(`M${x} 325L${x} ${seat+6}`,'#dcb988',7.5);for(let y=340;y<seat;y+=13)o+=L(`M${x-4} ${y+5}l8 -7`,'#8b6443',1.6,.7);
  for(let y=430;y<1130;y+=54)o+=leaf(x,y,r(30,44),r(20,60),undefined,.3)+leaf(x,y+20,r(30,44),r(120,160),undefined,.3);for(let y=460;y<1120;y+=150)o+=G(x,y,1,0,pick([0,1])?frangi(0,0,.38,20):'')+peony(x,y+60,.24,pick([0,1,2]))}
 if(!people){o+=P(`M292 ${seat}h496v26h-496Z`,'url(#wood)');for(let i=0;i<9;i++)o+=L(`M${310+i*52} ${seat+r(6,20)}h34`,INK,1.3,.4);return o+peony(500,1160,.42,0)+peony(552,1152,.46,2)+peony(600,1162,.38,1)}
 // veil behind
 o+=P('M452 770C370 780 344 900 330 1040C318 1160 282 1260 256 1350C310 1376 380 1372 440 1350L560 1120C560 960 540 800 452 770Z','url(#veil)',2);
 for(let i=0;i<7;i++)o+=L(`M${400+i*8} ${860+i*6}Q${352+i*13} 1120 ${280+i*22} ${1350+i*2}`,'#cfb79c',2,.55);
 for(let i=0;i<13;i++){const x=262+i*8;o+=E(x,1354+i*1.2,6,6,'#fffaf0',1.3)}
 o+=P(`M292 ${seat}h496v26h-496Z`,'url(#wood)');for(let i=0;i<9;i++)o+=L(`M${310+i*52} ${seat+r(6,20)}h34`,INK,1.3,.4);
 // ---- groom
 let g='';
 g+=P('M556 1220L566 1330Q592 1342 620 1330L626 1220Z','url(#iv)')+P('M654 1220L660 1330Q686 1342 714 1328L726 1220Z','url(#iv)')+P('M556 1240H626L624 1272Q590 1284 558 1272ZM654 1240H726L722 1272Q690 1284 656 1272Z','#8a7358',0,'opacity=".3"');
 g+=L('M592 1270L594 1326M688 1270L688 1326','#cbb498',2.4,.8);
 g+=G(0,-34,1,0,P('M552 1366Q556 1352 590 1356Q624 1352 624 1370Q626 1396 588 1396Q544 1396 552 1366Z','#4a362f')+P('M650 1366Q654 1352 686 1356Q722 1352 722 1370Q724 1396 686 1396Q644 1396 650 1366Z','#4a362f'));
 g+=P('M566 910C590 886 690 886 714 910C738 960 738 1070 734 1128L550 1128C546 1060 548 960 566 910Z','url(#iv)');
 g+=P('M548 1092Q640 1112 736 1092C758 1130 766 1200 748 1240C730 1268 660 1268 642 1240C624 1270 552 1270 534 1240C520 1200 530 1130 548 1092Z','url(#gold)');
 let s='';for(let y=1100;y<1290;y+=26)for(let x=540;x<750;x+=26)s+=`<path d="M${x} ${y}l10 10l-10 10l-10 -10Z" fill="none" stroke="#fff0bd" stroke-width="2"/><circle cx="${x+13}" cy="${y+23}" r="2.6" fill="#8d5e24"/>`;
 g+=`<clipPath id="sp"><path d="M548 1092Q640 1112 736 1092C758 1130 766 1200 748 1240C730 1268 660 1268 642 1240C624 1270 552 1270 534 1240C520 1200 530 1130 548 1092Z"/></clipPath><g clip-path="url(#sp)" opacity=".85">${s}<path d="M640 1090Q634 1200 652 1290" stroke="${INK}" stroke-width="2.4" fill="none"/><path d="M534 1250Q640 1276 746 1246" stroke="#8d5e24" stroke-width="9" fill="none" opacity=".25"/><path d="M548 1186q42 -30 84 2M654 1188q42 -32 84 -2" stroke="#fff3c4" stroke-width="12" fill="none" opacity=".55"/><path d="M520 1215Q590 1235 642 1212T765 1215V1280H520Z" fill="#6b4218" opacity=".3"/></g>`;
 g+=L('M640 908V1050','#cbb498',2.4)+[946,978,1010,1042].map(y=>E(640,y,4.4,4.4,'#e6bd62',1.4)).join('');
 g+=P('M612 878Q640 896 668 878L672 912Q640 926 608 912Z','url(#iv)')+L('M640 894V918',INK,1.6,.7);
 g+=P('M668 960q14 -8 28 0v28q-14 6 -28 0Z','#fffaf0',1.7)+G(683,952,.2,0,peony(0,0,1,0));
 g+=P('M706 908C750 930 770 1020 760 1086C752 1120 720 1134 694 1132L690 1104C712 1096 718 1080 714 1050C708 1010 704 980 700 960Z','url(#iv)')+P('M694 1104C676 1100 658 1110 656 1122C660 1136 684 1138 698 1132Z','url(#skin)',2.1);
 // head
 let hd=P('M616 868h48v26q-24 16 -48 0Z','url(#skin)',2)+E(573,822,12,16,'#efbf98',2.1)+E(707,822,12,16,'#efbf98',2.1)+P('M574 800C570 742 710 742 706 800C712 856 684 888 640 888C596 888 568 856 574 800Z','url(#skin)')
 ;
 if(O.gBeard)hd+=P('M575 826C578 876 612 892 640 892C670 892 702 876 705 826C700 852 684 866 664 864Q640 862 616 864C596 866 580 852 575 826Z','#3a2923',1.6,'opacity=".88"')+P('M622 846Q632 837 640 843Q648 837 658 846Q648 849 640 847Q632 849 622 846Z','#3a2923',0);
 const hat=O.gHat||'songkok';
 hd+=hat=='rambut'?P('M567 816C548 744 580 698 640 696C704 694 732 746 712 816C708 792 704 778 694 764C664 774 624 764 604 748C600 774 576 784 567 816Z','#3a2923',2)+L('M604 748Q622 720 660 714M624 758Q650 736 688 740','#6b4c3e',2.4,.7)
 :P('M570 806C566 770 576 752 594 748L690 748C706 754 714 776 709 806C700 798 698 786 694 774Q640 790 588 774C584 788 580 800 570 806Z','#3a2923',2)+(hat=='tengkolok'?P('M596 716C606 690 636 680 660 684L704 628C722 654 716 690 700 716Z','url(#gold)')+P('M572 766C564 726 598 704 646 702C690 700 716 726 708 766Q640 788 572 766Z','url(#gold)')+L('M578 748Q640 720 704 742M584 734Q640 706 698 724M666 688Q694 676 706 648','#fff0bd',3,.8)+L('M576 757Q640 778 705 757',INK,1.6,.5)
 :P('M578 762L590 700Q640 682 692 700L704 762Q640 784 578 762Z','url(#sk)')+L('M588 708Q640 692 694 708','#6b6770',2.4,.6));
 hd+=face(640,826,-1)+(O.gGlass?spec(640,822):'');g+=`<g transform="rotate(-7 640 880)">${hd}</g>`;
 // ---- bride
 let b='';
 b+=P('M376 1200C366 1260 360 1310 354 1352Q440 1382 524 1354C526 1300 526 1250 520 1200Z','url(#iv)');
 for(const[x,y]of[[386,378],[412,404],[440,436],[470,470],[494,500]])b+=L(`M${x} 1262Q${(x+y)/2} 1310 ${y} 1360`,'#cbb498',2.2,.7);
 for(let i=0;i<12;i++)b+=daisy(364+i*13.8,1346+Math.sin(i/11*3.14)*18,.34,'#fff');
 b+=G(0,-30,1,0,P('M398 1388q12 -8 30 2q2 14 -16 14q-20 0 -14 -16ZM462 1388q12 -8 30 0q4 14 -14 16q-22 0 -16 -16Z','#e9b9ae',2));
 b+=P('M390 930C376 1010 356 1120 342 1200C334 1252 366 1268 440 1264C512 1268 544 1252 538 1200C536 1110 532 1010 520 930Z','url(#lace)');
 for(let i=0;i<30;i++){const y=r(1080,1235);b+=daisy(r(368,520),y,r(.2,.34),pick(['#fffdf8','#fbe3dc']))}
 b+=L('M346 1240Q372 1264 440 1258Q510 1264 534 1240','#d9b98c',5,.9)+L('M360 1196q36 -28 74 -2M452 1194q36 -28 72 2','#d3b899',3,.8)+`<path d="M345 1218Q440 1236 537 1218Q536 1262 440 1262Q344 1264 345 1218Z" fill="#a98668" opacity=".22"/>`;
 b+=P('M398 930C360 960 344 1050 356 1096C372 1126 420 1126 450 1118L448 1090C420 1090 402 1076 404 1056Z','url(#lace)')+P('M510 930C546 960 560 1040 548 1088C536 1120 500 1126 474 1120L472 1092C498 1088 506 1074 504 1050Z','url(#lace)');
 // hijab
 if(O.bHair)b+=P('M456 726C380 726 376 806 382 860C386 910 366 950 388 984C420 1000 500 1000 526 982C546 946 526 910 530 860C538 800 530 726 456 726Z','url(#hair)')+P('M388 940C404 918 430 914 438 912L476 912C486 914 510 918 524 940L530 1000H380Z',(O.bOut||PAL.lace)[0],0)+P('M436 872h42v44q-21 22 -42 0Z','url(#skin)',2)+L('M388 940C404 918 430 914 437 913Q457 940 477 913C486 914 510 918 524 940')+P('M456 756C414 756 406 800 409 836C412 876 436 896 458 896C482 896 501 874 504 836C507 800 498 756 456 756Z','url(#skin)',2.1)+P('M403 850C394 782 418 744 456 744C496 744 520 782 510 850C506 812 496 792 474 772C452 792 414 800 403 850Z','url(#hair)',2)+L('M474 772Q440 780 416 812M476 774Q498 790 506 820','#7d5a48',2,.6)+face(457,836,1);
 else {
 b+=P('M456 730C388 730 376 800 380 860C380 910 366 950 372 990Q450 1040 540 988C544 940 530 910 530 860C536 796 522 730 456 730Z','url(#hj)');
 b+=P('M456 758C414 758 404 800 408 836C412 876 436 896 458 896C482 896 502 874 505 836C508 800 498 758 456 758Z','url(#skin)',2.1);
 b+=face(457,836,1);
 b+=L('M408 850Q420 912 470 918Q510 910 512 850M388 930Q450 976 524 916M384 966Q460 1006 534 952M400 780Q412 746 456 744','#c9ae92',2.4,.85);
 }
 if(O.bGlass)b+=spec(457,832);
 // crown + top veil
 b+=P('M452 716C370 718 356 830 352 930C372 900 372 780 456 744C530 760 536 830 548 900C556 800 528 716 452 716Z','url(#veil)',2);
 for(let i=0;i<9;i++){const a=Math.PI*(1.1+i*.1);b+=(i%2?frangi(456+Math.cos(a)*72,804+Math.sin(a)*70,.24,i*30):peony(456+Math.cos(a)*72,804+Math.sin(a)*70,.19,i%4?1:0))}
 // bouquet
 let q='';for(let i=0;i<12;i++)q+=leaf(0,0,r(56,82),r(150,390),undefined,.25);q+=L('M-8 30L-16 84M0 30L0 90M8 30L14 84','#6b8a55',5)+peony(-34,-6,.38,0)+peony(32,-10,.4,2)+peony(-2,-38,.38,1)+peony(4,14,.42,0)+frangi(-44,-40,.3)+frangi(48,-42,.3)+frangi(-20,34,.28)+P('M-16 44q16 8 32 0l3 16q-19 8 -38 0Z','#f1b7ba',2)+L('M-6 60q-22 22 -14 50M8 60q24 20 14 52','#e99aa3',5);
 b+=G(460,1078,1,0,q)+P('M438 1112q14 -10 30 0q6 14 -8 18q-24 2 -22 -18Z','url(#skin)',2)+P('M466 1112q14 -8 28 2q0 14 -14 16q-18 0 -14 -18Z','url(#skin)',2);
 const id=(t,k)=>t.replace(/url\(#(iv|skin)\)/g,(m,n)=>`url(#${n}${k})`);o+=id(g,'G')+id(b,'B');return o}
const spec=(x,y)=>[-1,1].map(k=>`<circle cx="${x+k*24}" cy="${y}" r="18" fill="#ffffff" fill-opacity=".22" stroke="#4a3328" stroke-width="3"/>`).join('')+L(`M${x-6} ${y-2}q6 -5 12 0M${x-42} ${y-3}l-9 -3M${x+42} ${y-3}l9 -3`,'#4a3328',3);
function face(x,y,d){const e=k=>L(`M${x+k*24-10} ${y-3}q10 9 20 0`,'#3b271f',3.6)+(d>0?L(`M${x+k*24+k*9} ${y-2}l${k*6} 4M${x+k*24+k*4} ${y+2}l${k*4} 6`,'#3b271f',2.2):'')+L(`M${x+k*24-10} ${y-22}q10 ${d>0?-6:-7} 20 0`,'#5a3b2c',d>0?2.6:4,.85);
 return blur(E(x-33,y+17,14,9,'#ec8d85',0,.6)+E(x+33,y+17,14,9,'#ec8d85',0,.6),3)+e(-1)+e(1)+L(`M${x-3} ${y+9}q4 5 7 0`,'#b9775a',2.4)+(d>0?`<path d="M${x-11} ${y+26}q11 5 22 0q-11 15 -22 0Z" fill="#cf6470"/>`+L(`M${x-14} ${y+24}q14 7 28 0`,'#a8454f',2.2):L(`M${x-13} ${y+24}q13 13 26 0`,'#9d4f45',3))}
function props(){return basket()+cat()}
function basket(){let o='';
 o+=blur(E(170,1442,130,16,'#4f6a3d',0,.5)+E(890,1432,130,16,'#4f6a3d',0,.5),18);
 // basket w/ mangosteen & rambutan
 let b=L('M-88 -34C-80 -170 80 -170 88 -34',INK,15)+L('M-88 -34C-80 -170 80 -170 88 -34','#c89a62',10);
 const ms=(x,y)=>E(x,y,27,25,'url(#mg)',2.2)+[0,72,144,216,288].map(a=>G(x,y-17,1,a,P('M0 0q-11 -8 0 -16q11 8 0 16','#8ea75c',1.4))).join('');
 const rb=(x,y)=>{let q='';for(let i=0;i<22;i++){const a=i*.286;q+=L(`M${x+Math.cos(a)*21} ${y+Math.sin(a)*20}q${Math.cos(a)*7} ${Math.sin(a)*4} ${Math.cos(a+.3)*13} ${Math.sin(a+.3)*13}`,'#c94a3c',2.6)}return q+E(x,y,23,22,'url(#rb)',1.8)};
 b+=ms(-52,-52)+rb(-6,-66)+ms(42,-58)+rb(68,-42)+rb(-74,-36)+ms(4,-38);
 b+=P('M-98 -36Q0 -12 98 -36L78 44Q0 66 -78 44Z','url(#bk)');for(let i=0;i<4;i++)b+=L(`M${-92+i*5} ${-14+i*17}Q0 ${8+i*17} ${92-i*5} ${-14+i*17}`,INK,1.7,.55);for(let i=-5;i<6;i++)b+=L(`M${i*17} ${-20-Math.abs(i)*2}L${i*14} ${54-Math.abs(i)*1.6}`,INK,1.7,.5);b+=L('M-98 -36Q0 -12 98 -36',INK,10)+L('M-98 -36Q0 -12 98 -36','#dcb47a',6.5);
 o+=G(170,1392,1.05,0,b);
 return o}
function cat(stripe='#6f7480'){let o='';
 const f='url(#cat)';let c=P('M52 44C110 50 118 -14 92 -34C84 -40 76 -30 82 -22C96 0 84 22 46 18Z',f);
 c+=P('M-46 48C-62 0 -40 -50 0 -54C40 -50 66 0 52 48Q4 64 -46 48Z',f)+P('M-22 40C-30 4 -20 -34 0 -38C20 -34 30 4 22 40Q0 50 -22 40Z','#fffaf1',0)+P('M-32 50q-2 -16 12 -16q15 0 14 16q-12 7 -26 0ZM8 50q-2 -16 12 -16q15 0 14 16q-12 7 -26 0Z','#fffaf1',2);
 c+=P('M-46 -84L-44 -128L-16 -108Q0 -112 16 -108L44 -128L46 -84C54 -50 28 -34 0 -34C-28 -34 -54 -50 -46 -84Z',f)+P('M-39 -98L-38 -116L-24 -106ZM39 -98L38 -116L24 -106Z','#f3b8ae',0)+P('M0 -96C-10 -78 -30 -68 -28 -52Q-14 -36 0 -36Q14 -36 28 -52C30 -68 10 -78 0 -96Z','#fffaf1',0);
 c+=L('M-31 -74q8 8 17 0M14 -74q8 8 17 0','#3b271f',3.4)+`<path d="M-5 -62h10l-5 6Z" fill="#d9797a"/>`+L('M0 -56q-5 8 -11 3M0 -56q5 8 11 3','#6a4632',2.2)+L('M-30 -58l-26 -5M-30 -52l-25 4M30 -58l26 -5M30 -52l25 4',INK,1.5,.6)+L('M-12 -106l3 14M0 -108v14M12 -106l-3 14M-44 0l14 4M-46 16l14 3M48 0l-14 4M50 16l-14 3',stripe,3.6,.75);
 c+=L('M-28 -36Q0 -22 28 -36','#e58f9b',8)+G(0,-28,.17,0,peony(0,0,1,0));
 o+=G(888,1382,1.12,0,c);return o}
function front(){let o='';
 const fill=(n,f)=>{for(let i=0;i<n;i++)o+=f(i)};
 o+=blur(P('M-20 1700Q540 1800 1100 1700V1940H-20Z','#4f6c44',0,'opacity=".75"'),18);
 fill(70,()=>{const x=r(-20,1100),e=Math.abs(x-540)/540;return leaf(x,1930-r(0,60)-e*e*250*R(),r(80,150),r(-160,-20))});
 [[40,1560,-20],[80,1500,-34]].forEach(a=>o+=bell(a[0],a[1]+130,170,a[2]));
 fill(18,i=>leaf(i%2?r(-10,60):r(1020,1090),r(1440,1800),r(90,140),i%2?r(-80,20):r(160,260)));
 o+=hibiscus(48,1690,.85,20)+peony(28,1540,.68,2)+hibiscus(1044,1672,.86,-24)+peony(1062,1520,.7,1)+peony(20,1400,.44,0)+peony(1068,1392,.46,2);
 o+=peony(150,1852,1.12,0)+hibiscus(330,1868,.78,10,1)+peony(500,1892,.82,2)+peony(690,1880,.86,1)+hibiscus(828,1862,.72,-14,1)+peony(975,1850,1.14,0);
 [[262,1788],[418,1812],[590,1822],[760,1800],[888,1770],[70,1770],[1040,1770]].forEach(p=>o+=frangi(...p,r(.42,.56),r(0,72)));
 fill(26,()=>daisy(r(10,1070),r(1800,1905),r(.5,.8),pick(['#fffaf0','#f9dd86','#fbd0d4'])));return o}
const g=(id,a,b,c,t='linear')=>t=='linear'?`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/>${c?`<stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/>`:`<stop offset="1" stop-color="${b}"/>`}</linearGradient>`:`<radialGradient id="${id}" cx=".5" cy="1" r="1"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
const defs=`<defs>${g('sky','#bcdce2','#f7e8d0','#fbe3cf')}${g('h1','#b5cbd2','#d3ddd2')}${g('h2','#a3bfb4','#cddabb')}${g('h3','#93ad86','#bccb94')}${g('wa','#c6e3e6','#86bccb')}${g('gr','#b9c678','#90a95e','#6d8a4e')}${g('wood','#d6a876','#b17f55')}${g('roof','#b9705a','#8d4f42')}${g('bark','#c2a283','#94755c')}
${g('iv','#fffaf0','#efdfc8')}${g('lace','#fffaf2','#f4e2d2')}${g('hj','#fffdf8','#efe0cc')}<linearGradient id="veil" x2="0" y2="1"><stop stop-color="#fffdf8" stop-opacity=".95"/><stop offset="1" stop-color="#fbf0e4" stop-opacity=".84"/></linearGradient>${g('skin','#f8d3b0','#eebb94')}${g('sk','#4a4650','#26222a')}${g('gold','#e8c063','#c2913d')}${g('cat','#a9aeb8','#868c98')}${g('mg','#8a4a6d','#532a47')}${g('rb','#ee7357','#c8402f')}${g('bk','#dcb074','#ae7b46')}
${g('pk1','#dd7389','#f0a4ae','#fbd6d6','r')}${g('pc1','#e69378','#f5bd9f','#fde0cb','r')}${g('cr1','#efc58f','#fae6c4','#fffaf0','r')}${g('hp','#c4486a','#ee8fa4','#fac6cd','r')}${g('hr','#a32638','#dc5a5c','#f08d80','r')}${g('fr','#f3bb49','#fdeeb9','#fffdf5','r')}
<filter id="b18" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter><filter id="b3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="wc" x="0" y="0" width="1080" height="1920" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/>
<feTurbulence type="fractalNoise" baseFrequency=".011 .014" numOctaves="5" seed="11" result="p"/><feColorMatrix in="p" values="0 0 0 0 1  0 0 0 0 .97  0 0 0 0 .88  1 0 0 0 -.42" result="w"/><feComposite in="w" in2="d" operator="in" result="wl"/>
<feColorMatrix in="p" values="0 0 0 0 .62  0 0 0 0 .42  0 0 0 0 .38  0 .55 0 0 -.29" result="k"/><feComposite in="k" in2="d" operator="in" result="dk"/>
<feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="3" result="g"/><feColorMatrix in="g" values="0 0 0 0 .42  0 0 0 0 .32  0 0 0 0 .25  0 0 .36 0 -.15" result="gg"/><feComposite in="gg" in2="d" operator="in" result="gr"/>
<feMerge><feMergeNode in="d"/><feMergeNode in="wl"/><feMergeNode in="dk"/><feMergeNode in="gr"/></feMerge><feColorMatrix type="saturate" values="1.16"/></filter></defs>`;
const PAL={iv:['#fffaf0','#efdfc8'],lace:['#fffaf2','#f4e2d2'],hj:['#fffdf8','#efe0cc'],skin:['#f8d3b0','#eebb94'],hair:['#4b3228','#2f1f19'],gold:['#e8c063','#c2913d']};
const ids=(o={})=>g('ivG',...(o.gOut||PAL.iv))+g('ivB',...(o.bOut||PAL.iv))+g('skinG',...(o.gSkin||PAL.skin))+g('skinB',...(o.bSkin||PAL.skin))+g('hair',...PAL.hair);
const paint=(o={})=>{let d=defs.replace('</defs>',ids(o)+'</defs>');const sw=(id,c)=>{if(c)d=d.replace(new RegExp('<linearGradient id="'+id+'".*?</linearGradient>'),g(id,...c))};sw('lace',o.bOut);sw('hj',o.bScarf);sw('gold',o.gSong);sw('cat',o.cat);
 if(o.bScarf)d=d.replace(/(id="veil".*?stop-color=")#fffdf8(".*?stop-color=")#fbf0e4/,(m,a,b)=>a+o.bScarf[0]+b+o.bScarf[1]);return d};
const wrap=(c,k=1,o)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">${paint(o)}<g filter="url(#wc)"><g transform="translate(540 960) scale(${k}) translate(-540 -960)">${c}</g></g></svg>`;
// Watak pilihan pelanggan: warna = [terang, gelap]; bHair/bGlass/gGlass/gBeard = ya/tidak; gHat = songkok | tengkolok | rambut
export const character=(o={})=>{sd=4242;return wrap(couple(true,true,o),1,o)};
export const pet=(o)=>wrap(cat(o.stripe),1,o);
export const layers=()=>({back:wrap(back(),1.03),mid:wrap(mid(),1.03),swing:wrap(couple(true,false)),couple:character(),props:wrap(props()),basket:wrap(basket()),cat:pet({}),top:wrap(branchTop()),front:wrap(front())});
