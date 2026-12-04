const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920}});
const base='file://'+path.resolve(__dirname,'../index.html');
const mode=process.argv[2]; const times=process.argv.slice(3).map(Number);
await p.goto(base+'?mode='+mode); await p.evaluate(()=>window.READY);
for(const t of times){await p.evaluate(t=>render(t),t);await p.screenshot({path:path.resolve(__dirname,`../../snap_${mode}_${t}.png`)});}
await b.close();})();
