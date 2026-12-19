(function(G){
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease={
 lin:t=>t, out:t=>1-Math.pow(1-t,3), in:t=>t*t*t, io:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,
 back:t=>{const c1=1.4,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2)}, sine:t=>-(Math.cos(Math.PI*t)-1)/2
};
function tw(t,t0,t1,e='out'){return ease[e](clamp((t-t0)/(t1-t0)));}
function win(t,a,b,c,d,e='out'){ // fade in a->b, out c->d
 return Math.min(tw(t,a,b,e), 1-tw(t,c,d,'io'));}
const lerp=(a,b,k)=>a+(b-a)*k;
function rng(seed){return function(){seed|=0;seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
// split text into spans for per-letter animation
function letters(el){const txt=el.textContent;el.textContent='';return [...txt].map(ch=>{const s=document.createElement('span');s.textContent=ch;s.style.display='inline-block';if(ch===' ')s.style.width='.3em';el.appendChild(s);return s;});}
// particles (petals / sparkles)
function particles(container,n,seed,kind,colors){
 const R=rng(seed);const ps=[];
 for(let i=0;i<n;i++){const d=document.createElement('div');d.className='pt';const sz=kind==='spark'?3+R()*6:14+R()*16;
  d.style.cssText=`position:absolute;left:0;top:0;width:${sz}px;height:${kind==='spark'?sz:sz*0.7}px;will-change:transform,opacity;`+
  (kind==='spark'?`border-radius:50%;background:radial-gradient(circle,#fff8d8 0%,#f2cf6e 40%,rgba(242,207,110,0) 70%);`:`border-radius:80% 10% 80% 10%;background:linear-gradient(135deg,${colors[i%colors.length]},${colors[(i+1)%colors.length]});opacity:.9;box-shadow:inset -2px -2px 4px rgba(0,0,0,.15)`);
  container.appendChild(d);ps.push({el:d,x:R()*1080,y:R()*1920,sp:0.4+R()*0.8,ph:R()*6.28,rs:(R()-.5)*3,sz});}
 return function(t,op=1){for(const p of ps){let x,y,o;
  if(kind==='spark'){x=p.x+Math.sin(t*0.4*p.sp+p.ph)*30;y=(p.y-t*30*p.sp)%1920;if(y<0)y+=1920;o=op*(0.3+0.7*Math.abs(Math.sin(t*1.5*p.sp+p.ph)));p.el.style.transform=`translate(${x}px,${y}px)`;}
  else{y=(p.y+t*90*p.sp)%2050-60;x=p.x+Math.sin(t*0.9*p.sp+p.ph)*60;o=op;p.el.style.transform=`translate(${x}px,${y}px) rotate(${t*60*p.rs+p.ph*50}deg) rotateX(${Math.sin(t*2+p.ph)*60}deg)`;}
  p.el.style.opacity=o;}};
}
G.E={clamp,ease,tw,win,lerp,rng,letters,particles};
})(window);
