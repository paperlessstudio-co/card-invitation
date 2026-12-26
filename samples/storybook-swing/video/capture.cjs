// node capture.cjs <folder halaman> <folder bingkai> [saat,saat,...]
const {chromium}=require('playwright'),http=require('http'),fs=require('fs');const [,,SITE,OUT,ONLY]=process.argv,FPS=30,N=45*FPS,WK=4;
const srv=http.createServer((q,r)=>{const f=SITE+q.url;if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.setHeader('content-type',f.endsWith('html')?'text/html':'image/webp');r.end(fs.readFileSync(f))}).listen(8124);
(async()=>{const list=ONLY?ONLY.split(',').map(s=>Math.round(s*FPS)):[...Array(N).keys()];const t=Date.now();
await Promise.all([...Array(WK).keys()].map(async w=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:2});p.on('pageerror',e=>{console.log(e.message);process.exit(1)});
await p.goto('http://localhost:8124/video.html');await p.evaluate(()=>Promise.all([400,500,600].map(k=>document.fonts.load(k+' 30px Mali'))).then(()=>go));
// setiap pekerja ambil blok berturutan
const a=Math.floor(list.length*w/WK),z=Math.floor(list.length*(w+1)/WK);for(const n of list.slice(a,z)){await p.evaluate(v=>frame(v),n/FPS);await p.screenshot({path:`${OUT}/${String(n).padStart(5,'0')}.jpg`,type:'jpeg',quality:95})}await b.close()}));
console.log(list.length,'bingkai',(Date.now()-t)/1000,'s');srv.close()})()
