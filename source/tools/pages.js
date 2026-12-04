// Render the card and the settled state of each video scene as 2x PNGs (no petals/sparkles/light sweep)
const {chromium}=require('playwright');const path=require('path');
(async()=>{const outDir=process.argv[2];
const b=await chromium.launch({args:['--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:2});
const base='file://'+path.resolve(__dirname,'../index.html');
const hide=()=>{for(const id of ['petals','sparks','sweep'])document.getElementById(id).style.visibility='hidden'};
await p.goto(base+'?mode=static');await p.evaluate(()=>window.READY);await p.evaluate(hide);
await p.screenshot({path:path.join(outDir,'card.png')});
await p.goto(base+'?mode=video');await p.evaluate(()=>window.READY);
const shots=[['1_tajuk',6.4],['2_jemputan',13.3],['3_kalendar',19.7],['4_doa',25.1],['5_monogram',34.5]];
for(const [n,t] of shots){await p.evaluate(t=>render(t),t);await p.evaluate(hide);await p.screenshot({path:path.join(outDir,n+'.png')});}
await b.close();})();
