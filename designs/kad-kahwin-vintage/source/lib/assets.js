// static SVG assets rendered to PNG
(function(G){
const A = {};
function vignette(id, col, op){ return `<radialGradient id="${id}" cx="0.5" cy="0.48" r="0.75"><stop offset="0.45" stop-color="${col}" stop-opacity="0"/><stop offset="1" stop-color="${col}" stop-opacity="${op}"/></radialGradient>`; }
A.bg_d1 = () => ({ w:1080, h:1920, svg:`<defs>${Orn.damaskPattern('dm','#2c3a15','#5a6a33',0.9,0.42)}${vignette('vg','#141b08',0.75)}<radialGradient id="gl" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#6f7f3e" stop-opacity="0.55"/><stop offset="1" stop-color="#6f7f3e" stop-opacity="0"/></radialGradient></defs>
 <rect width="1080" height="1920" fill="#46552a"/><ellipse cx="540" cy="960" rx="700" ry="1000" fill="url(#gl)"/><rect width="1080" height="1920" fill="url(#dm)"/><rect width="1080" height="1920" fill="url(#vg)"/>` });
A.bg_d2 = () => ({ w:1080, h:1920, svg:`<defs>${Orn.damaskPattern('dm','#1a2913','#34492a',1.0,0.35)}${vignette('vg','#0a1206',0.8)}<radialGradient id="gl" cx="0.5" cy="0.4" r="0.5"><stop offset="0" stop-color="#4a6434" stop-opacity="0.6"/><stop offset="1" stop-color="#4a6434" stop-opacity="0"/></radialGradient></defs>
 <rect width="1080" height="1920" fill="#253a1e"/><ellipse cx="540" cy="900" rx="620" ry="900" fill="url(#gl)"/><rect width="1080" height="1920" fill="url(#dm)"/><rect width="1080" height="1920" fill="url(#vg)"/>` });
A.bg_d3 = () => ({ w:1080, h:1920, svg:`<defs>${Orn.damaskPattern('dm','#5c6136','#8c9058',0.8,0.4)}${vignette('vg','#3b3f1c',0.55)}</defs>
 <rect width="1080" height="1920" fill="#767b48"/><rect width="1080" height="1920" fill="url(#dm)"/><rect width="1080" height="1920" fill="url(#vg)"/>` });
A.frame_d1 = () => { const fr = Orn.ovalFrame({rx:360,ry:520,id:'fa'}); return { w:1020, h:1580, svg:`<defs>${fr.defs}</defs><g transform="translate(510,800)">${fr.body}</g>` }; };
A.songket = () => ({ w:1080, h:110, svg:`<g transform="translate(0,14)">${Orn.songketBorder(1080,{color:'#e8d39a', h:78, w:80, gap:44})}</g>` });
A.crest_d1 = () => { return { w:700, h:340, svg:`<defs>${Orn.goldGrad('cg',0,0,1,1)}${Orn.goldFilter('cf',1.1)}</defs><g transform="translate(350,250)" fill="url(#cg)" filter="url(#cf)">${Orn.crest(1.35)}</g>` }; };
G.ASSETS = A;
})(window);
