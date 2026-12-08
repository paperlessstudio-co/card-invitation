const C={wine:'#6B1E2E',wineD:'#4E1320',wineL:'#8E3446',olive:'#6B7240',oliveD:'#4C5230',oliveL:'#A3A673',ivory:'#F5EEDF',kain:'#EADFC8',soga:'#8A6A4A',ink:'#3A2420'};

// hibiscus: fill, line colour, dot colour
function hib(x,y,s,rot,fill,line,dots,sw=2.2,center){
  let p='';
  for(let i=0;i<5;i++){
    const a=i*72;
    p+=`<g transform="rotate(${a})">
      <path d="M0,0 C-20,-10 -32,-40 -18,-54 Q-10,-62 -2,-55 Q6,-63 15,-56 C30,-42 20,-10 0,0Z" fill="${fill}" stroke="${line}" stroke-width="${sw}" stroke-linejoin="round"/>
      <path d="M0,-8 C-3,-24 -2,-36 -1,-46" fill="none" stroke="${line}" stroke-width="${sw*.6}" stroke-linecap="round"/>
      <path d="M-4,-24 C-10,-30 -14,-36 -14,-44 M3,-26 C9,-32 12,-38 12,-46" fill="none" stroke="${line}" stroke-width="${sw*.45}" stroke-linecap="round"/>
      <g fill="${dots}"><circle cx="-8" cy="-14" r="1.4"/><circle cx="8" cy="-15" r="1.4"/><circle cx="-18" cy="-32" r="1.2"/><circle cx="17" cy="-33" r="1.2"/></g>
    </g>`;
  }
  const cc=center||line;
  p+=`<path d="M0,0 C6,-12 10,-30 22,-46" fill="none" stroke="${cc}" stroke-width="${sw*1.1}" stroke-linecap="round"/>
      <g fill="${cc}"><circle cx="24" cy="-49" r="3.4"/><circle cx="18" cy="-44" r="2.2"/><circle cx="28" cy="-43" r="2.2"/><circle cx="16" cy="-36" r="1.8"/></g>
      <circle r="6" fill="${cc}"/>`;
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})">${p}</g>`;
}
function leaf(x,y,s,rot,fill,line,sw=2){
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})">
    <path d="M0,0 C18,-16 22,-48 0,-80 C-22,-48 -18,-16 0,0Z" fill="${fill}" stroke="${line}" stroke-width="${sw}" stroke-linejoin="round"/>
    <path d="M0,-4 L0,-70 M0,-22 L-10,-34 M0,-22 L10,-34 M0,-40 L-9,-51 M0,-40 L9,-51" stroke="${line}" stroke-width="${sw*.6}" fill="none" stroke-linecap="round"/>
  </g>`;
}
// awan larat swirl (Malay cloud scroll)
function awan(x,y,s,rot,line,sw=2.4,fl=1){
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s*fl},${s})" fill="none" stroke="${line}" stroke-width="${sw}" stroke-linecap="round">
    <path d="M0,0 C30,-4 52,-26 46,-50 C42,-66 22,-68 16,-56 C11,-46 20,-38 28,-44"/>
    <path d="M0,0 C-24,10 -40,34 -30,56 C-23,70 -4,68 -2,56 C0,47 -9,42 -15,47"/>
    <path d="M18,-14 C34,-12 50,-2 54,12"/>
  </g>`;
}
function dotsTrail(pts,col,r=2.2){return pts.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`).join('')}

// dense batik field (wine ground, olive flowers, ivory wax-lines)
function batikField(w,h,seed=1,opts={}){
  const ground=opts.ground||C.wine, f=opts.flower||C.olive, l=opts.line||C.ivory, lf=opts.leaf||C.oliveD;
  let rnd=seed; const R=()=>{rnd=(rnd*9301+49297)%233280;return rnd/233280};
  let g=`<rect width="${w}" height="${h}" fill="${ground}"/><rect width="${w}" height="${h}" fill="url(#cecek)"/>`;
  const step=opts.step||300;
  for(let yy=-60, row=0; yy<h+120; yy+=step*0.8, row++){
    for(let xx=(row%2?step/2:0)-60; xx<w+120; xx+=step){
      const s=(opts.scale||1.5)*(0.85+R()*0.3);
      g+=leaf(xx+70*s/1.5,yy+30,s*.9,110+R()*40,lf,l,2.4/s*1.5);
      g+=leaf(xx-60*s/1.5,yy+40,s*.8,-120-R()*40,lf,l,2.4/s*1.5);
      g+=awan(xx+step/2-40,yy+step*0.4,s*.9,R()*360,l,2.4/s*1.5);
      g+=hib(xx,yy,s,R()*72,f,l,l,2.2/s*1.5,C.ivory);
    }
  }
  return g;
}

function archPath(x,y,w,h){
  const r=x+w, b=y+h, cx=x+w/2, sh=w*0.34;
  return `M${x},${b} L${x},${y+sh*1.2} C${x},${y+sh*0.55} ${x+w*0.16},${y+sh*0.35} ${x+w*0.32},${y+sh*0.22} Q${cx-w*0.06},${y+sh*0.12} ${cx},${y} Q${cx+w*0.06},${y+sh*0.12} ${r-w*0.32},${y+sh*0.22} C${r-w*0.16},${y+sh*0.35} ${r},${y+sh*0.55} ${r},${y+sh*1.2} L${r},${b}Z`;
}
const paper=(w,h)=>`<svg class="abs" width="${w}" height="${h}" style="mix-blend-mode:multiply"><rect width="${w}" height="${h}" filter="url(#paper)"/></svg>`;
const BISM='بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';
const SVG_DEFS=`
<filter id="paper" x="0" y="0" width="100%" height="100%">
  <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="4" result="n"/>
  <feColorMatrix type="matrix" values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .18  0 0 0 .09 0"/>
</filter>
<pattern id="rebungW" width="90" height="150" patternUnits="userSpaceOnUse">
  <rect width="90" height="150" fill="#6B1E2E"/>
  <path d="M0,150 L45,8 L90,150Z" fill="#6B7240" stroke="#F5EEDF" stroke-width="2.2"/>
  <path d="M17,150 L45,58 L73,150Z" fill="#6B1E2E" stroke="#F5EEDF" stroke-width="1.6"/>
  <path d="M45,72 C36,92 36,112 45,128 C54,112 54,92 45,72Z" fill="#A3A673" stroke="#F5EEDF" stroke-width="1.4"/>
  <g fill="#F5EEDF"><circle cx="45" cy="34" r="2.4"/><circle cx="45" cy="46" r="2"/><circle cx="31" cy="118" r="1.8"/><circle cx="59" cy="118" r="1.8"/><circle cx="25" cy="138" r="1.8"/><circle cx="65" cy="138" r="1.8"/></g>
</pattern>
<pattern id="rebungV" width="150" height="90" patternUnits="userSpaceOnUse">
  <rect width="150" height="90" fill="#6B1E2E"/>
  <path d="M0,0 L142,45 L0,90Z" fill="#6B7240" stroke="#F5EEDF" stroke-width="2.2"/>
  <path d="M0,17 L92,45 L0,73Z" fill="#6B1E2E" stroke="#F5EEDF" stroke-width="1.6"/>
  <path d="M78,45 C58,36 38,36 22,45 C38,54 58,54 78,45Z" fill="#A3A673" stroke="#F5EEDF" stroke-width="1.4"/>
  <g fill="#F5EEDF"><circle cx="116" cy="45" r="2.4"/><circle cx="104" cy="45" r="2"/><circle cx="32" cy="31" r="1.8"/><circle cx="32" cy="59" r="1.8"/><circle cx="12" cy="25" r="1.8"/><circle cx="12" cy="65" r="1.8"/></g>
</pattern>
<pattern id="cecek" width="26" height="26" patternUnits="userSpaceOnUse">
  <circle cx="6" cy="6" r="1.6" fill="#F5EEDF" opacity=".55"/><circle cx="19" cy="19" r="1.6" fill="#F5EEDF" opacity=".55"/>
</pattern>`;
