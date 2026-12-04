const {chromium}=require('playwright');const path=require('path');const {spawn}=require('child_process');
(async()=>{
const FPS=30,DUR=35.0,N=Math.round(FPS*DUR);
const out=process.argv[2];
const b=await chromium.launch({args:['--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+path.resolve(__dirname,'../index.html')+'?mode=video'); await p.evaluate(()=>window.READY);
const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','slow','-crf','17','-pix_fmt','yuv420p',out],{stdio:['pipe','inherit','inherit']});
for(let i=0;i<N;i++){await p.evaluate(t=>render(t),i/FPS);
  const buf=await p.screenshot({type:'jpeg',quality:96});
  if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r));
  if(i%150===0) console.log('frame',i);}
ff.stdin.end(); await new Promise(r=>ff.on('close',r)); await b.close();})();
