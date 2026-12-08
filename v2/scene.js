// Timeline engine. window.seek(t) renders the frame at time t (seconds).
const I = window.INFO;
const $ = id => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => (x = clamp(x), x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const prog = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const DUR = window.DUR || 44;
const S = { bis: [11.8, 15.6], names: [16.2, 22.4], parents: [23.0, 29.2], details: [29.8, 35.6], close: [36.2, 999] };
const BUMPS = [15.9, 22.7, 29.5, 35.9];

// ---------- content ----------
const G = 'gold';
const rule = w => `<svg width="${w}" height="10" viewBox="0 0 ${w} 10"><defs><linearGradient id="rg${w}" x1="0" x2="1"><stop offset="0" stop-color="#B89B62" stop-opacity="0"/><stop offset=".25" stop-color="#C7AE74"/><stop offset=".5" stop-color="#EBDDB2"/><stop offset=".75" stop-color="#B89B62"/><stop offset="1" stop-color="#B89B62" stop-opacity="0"/></linearGradient></defs><line x1="0" y1="5" x2="${w}" y2="5" stroke="url(#rg${w})" stroke-width="1"/><path d="M${w / 2} 1.5 L${w / 2 + 3.5} 5 L${w / 2} 8.5 L${w / 2 - 3.5} 5Z" fill="#B89B62"/></svg>`;
const ceng = s => `<svg width="${s * 2.4}" height="${s * 2.4}" viewBox="-12 -12 24 24"><defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9C7D47"/><stop offset=".45" stop-color="#EBDBAE"/><stop offset="1" stop-color="#A3844C"/></linearGradient></defs><g transform="rotate(45)" fill="url(#cg)">${[0, 90, 180, 270].map(a => `<path transform="rotate(${a})" d="M0 0 C3.5 -3.5 2.5 -9 0 -10 C-2.5 -9 -3.5 -3.5 0 0Z"/>`).join('')}<circle r="1.4"/></g></svg>`;

const LINES = [
  // Bismillah
  { s: 'bis', d: 0, top: 396, html: 'بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيْمِ', css: `font-family:Amiri;font-size:40px;direction:rtl`, cls: G },
  { s: 'bis', d: .8, top: 470, html: rule(150) },
  // Couple
  { s: 'names', d: 0, top: 390, html: I.title, css: 'font-size:10.5px;letter-spacing:.5em;color:#6B5547;padding-left:.5em', cls: 'caps lp' },
  { s: 'names', d: .35, top: 428, html: I.bride, css: 'font-size:52px;font-weight:300', cls: 'serif it lp' },
  { s: 'names', d: .8, top: 500, html: '&amp;', css: 'font-size:50px;font-weight:400', cls: 'serif it ' + G },
  { s: 'names', d: 1.1, top: 556, html: I.groom, css: 'font-size:52px;font-weight:300', cls: 'serif it lp' },
  { s: 'names', d: 1.6, top: 650, html: rule(140) },
  // Parents (on vellum)
  { s: 'parents', d: .3, top: 462, html: I.bride, css: 'font-size:10.5px;letter-spacing:.38em;padding-left:.38em', cls: 'caps lp' },
  { s: 'parents', d: .5, top: 482, html: 'puteri kepada', css: 'font-size:16px;color:#7A6352', cls: 'serif it' },
  { s: 'parents', d: .7, top: 508, html: I.brideParents, css: 'font-size:22.5px', cls: 'serif lp' },
  { s: 'parents', d: 1.0, top: 556, html: ceng(9) },
  { s: 'parents', d: 1.2, top: 602, html: I.groom, css: 'font-size:10.5px;letter-spacing:.38em;padding-left:.38em', cls: 'caps lp' },
  { s: 'parents', d: 1.4, top: 622, html: 'putera kepada', css: 'font-size:16px;color:#7A6352', cls: 'serif it' },
  { s: 'parents', d: 1.6, top: 648, html: I.groomParents, css: 'font-size:22.5px', cls: 'serif lp' },
  // Details
  { s: 'details', d: 0, top: 392, html: I.day, css: 'font-size:13px;letter-spacing:.55em;padding-left:.55em', cls: 'caps lp' },
  { s: 'details', d: .45, top: 418, html: `<div style="position:relative;height:130px">
      <span class="caps lp" style="position:absolute;left:0;width:200px;top:58px;font-size:11px;letter-spacing:.32em;text-align:right">${I.m}</span>
      <span style="position:absolute;left:222px;top:18px;width:1px;height:96px;background:linear-gradient(#B89B6200,#C7AE74,#B89B6200)"></span>
      <span class="serif lp" style="position:absolute;left:0;width:540px;top:-6px;font-size:118px;font-weight:300;line-height:1">${I.d}</span>
      <span style="position:absolute;left:318px;top:18px;width:1px;height:96px;background:linear-gradient(#B89B6200,#C7AE74,#B89B6200)"></span>
      <span class="caps lp" style="position:absolute;left:340px;width:200px;top:58px;font-size:11px;letter-spacing:.32em;text-align:left">${I.y}</span></div>` },
  { s: 'details', d: .95, top: 578, html: rule(160) },
  { s: 'details', d: 1.15, top: 606, html: 'Lokasi', css: 'font-size:9.5px;letter-spacing:.45em;color:#7A6352;padding-left:.45em', cls: 'caps' },
  { s: 'details', d: 1.35, top: 626, html: I.venue, css: 'font-size:32px', cls: 'serif lp' },
  // Closing
  { s: 'close', d: 1.0, top: 566, html: `${I.short[0]} <span class="${G}">&amp;</span> ${I.short[1]}`, css: 'font-size:42px;font-weight:300', cls: 'serif it lp' },
  { s: 'close', d: 1.45, top: 628, html: I.dateNum, css: 'font-size:11px;letter-spacing:.45em;padding-left:.45em', cls: 'caps lp' },
];
const content = $('content');
LINES.forEach(L => {
  const el = document.createElement('div');
  el.className = 'ln ' + (L.cls || '');
  el.style.cssText = `top:${L.top}px;line-height:1.1;${L.css || ''}`;
  el.innerHTML = L.html; L.el = el; content.appendChild(el);
});
// vellum sheet
const vel = document.createElement('div'); vel.id = 'vellum';
vel.innerHTML = `<div class="sheet"></div><svg width="350" height="560" viewBox="0 0 350 560"><defs><linearGradient id="vg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A3844C"/><stop offset=".5" stop-color="#EBDDB2"/><stop offset="1" stop-color="#A3844C"/></linearGradient></defs>
  <path d="M.5 560 L.5 238 C.5 112 154 56 175 .8 C196 56 349.5 112 349.5 238 L349.5 560" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="1"/>
  <path d="M12 560 L12 242 C12 124 160 70 175 22 C190 70 338 124 338 242 L338 560" fill="none" stroke="url(#vg)" stroke-width=".8" opacity=".9"/></svg>`;
content.insertBefore(vel, content.firstChild);

// particles: florets inside the card (couple scene) + petals over the whole stage (closing)
const parts = $('parts'), petals = $('petals'), P = [];
{ const R = rng(77);
  for (let i = 0; i < 40; i++) { const e = document.createElement('div'); e.className = R() < .5 ? 'fl' : 'pt'; petals.appendChild(e);
    P.push({ e, x: 20 + R() * 500, t0: 36.0 + R() * 7.5, v: 45 + R() * 45, a: 10 + R() * 26, f: .6 + R() * 1.2, ph: R() * 6, s: .55 + R() * .75, r: R() * 360, vr: (R() - .5) * 160 }); }
  for (let i = 0; i < 9; i++) { const e = document.createElement('div'); e.className = 'fl'; parts.appendChild(e);
    P.push({ e, x: 60 + R() * 420, t0: 16.0 + R() * 5, v: 30 + R() * 20, a: 14 + R() * 18, f: .5 + R() * .6, ph: R() * 6, s: .45 + R() * .4, r: 0, vr: 0 }); }
}
const dust = $('dust'), D = [];
{ const R = rng(5); for (let i = 0; i < 40; i++) { const b = document.createElement('b'); dust.appendChild(b); D.push({ b, x: R() * 540, y: R() * 960, v: 5 + R() * 10, a: 6 + R() * 10, ph: R() * 6, s: .6 + R() * 1.4 }); } }

// ---------- camera / envelope ----------
const K = 0.837, CARD_Y0 = 110, CARD_Y1 = -420;
const CAM_END = { cx: 44 + 270 * K, cy: CARD_Y1 + 480 * K, z: 1 / K };
const FLAT = { cx: 292, cy: 40, z: .62, r: -5 };
function camera(t) {
  let c = { cx: 270, cy: 480, z: 1 + .04 * ease(t / 5.8), r: 0 };
  if (t > 5.9) { const k = ease(prog(t, 5.9, 8.4)); c = { cx: 270, cy: lerp(480, 395, k), z: Math.exp(lerp(Math.log(1.04), Math.log(.74), k)), r: 0 }; }
  if (t > 8.7) { const k = ease(prog(t, 8.7, 11.4)); c = { cx: lerp(270, CAM_END.cx, k), cy: lerp(395, CAM_END.cy, k), z: Math.exp(lerp(Math.log(.74), Math.log(CAM_END.z), k)), r: 0 }; }
  if (t > 38.6) { const k = ease(prog(t, 38.6, 42.0)); c = { cx: lerp(CAM_END.cx, FLAT.cx, k), cy: lerp(CAM_END.cy, FLAT.cy, k), z: Math.exp(lerp(Math.log(CAM_END.z), Math.log(FLAT.z), k)), r: FLAT.r * k };
    const k2 = prog(t, 42.0, 44); c.z *= 1 + .02 * k2; }
  return c;
}
function glint(el, x, y, t, t0, size = 1) {
  const k = prog(t, t0, t0 + .9), o = Math.sin(Math.PI * k);
  set(el, { opacity: o, transform: `translate(${x - 45}px,${y - 45}px) rotate(${k * 90}deg) scale(${(.4 + .9 * o) * size})`, display: o <= .001 ? 'none' : 'block' });
}
const set = (el, css) => { for (const k in css) el.style[k] = css[k]; };

window.seek = function (t) {
  const c = camera(t);
  $('world').style.transform = `translate(270px,480px) rotate(${c.r}deg) scale(${c.z}) translate(${-c.cx}px,${-c.cy}px)`;
  // seal + corsage lift away
  const lift = ease(prog(t, 5.6, 6.6));
  set($('seal'), { transform: `translate(${270 - 75}px,${615 - 75 - 60 * lift}px) scale(${1 + .25 * lift})`, opacity: 1 - lift, display: lift >= 1 ? 'none' : 'block' });
  set($('corsage'), { transform: `translateY(${-40 * lift}px) scale(${1 + .06 * lift})`, transformOrigin: '270px 615px', opacity: 1 - lift, display: lift >= 1 ? 'none' : 'block' });
  // flap
  const th = 180 * ease(prog(t, 6.2, 7.9));
  set($('flapClosed'), { transform: `rotateX(${th}deg)`, display: th < 90 ? 'block' : 'none' });
  set($('flapOpen'), { transform: `rotateX(${th - 180}deg)`, display: th >= 90 ? 'block' : 'none' });
  // card rise
  const r = ease(prog(t, 7.8, 10.2));
  $('card').style.transform = `translateY(${lerp(0, CARD_Y1 - CARD_Y0, r)}px) scale(${K})`;
  // envelope away
  const ea = ease(prog(t, 10.2, 11.0));
  for (const id of ['envBack', 'pocket', 'flapOpen']) { const e = $(id); e.style.opacity = 1 - ea; e.style.display = ea >= 1 ? 'none' : (id === 'flapOpen' ? (th >= 90 ? 'block' : 'none') : 'block'); }
  if (ea >= 1) $('flapClosed').style.display = 'none';
  // layered dolly + scene-change breaths
  const td = Math.max(0, t - 11), bumps = BUMPS.reduce((s, b) => s + Math.exp(-Math.pow((t - b) / .9, 2)), 0);
  const L = { L1: [.0024, .03], floraFront: [.0026, .034], L2: [.0018, .022], L3: [.0013, .015], floraMid: [.0011, .012], L4: [.0008, .009] };
  for (const id in L) $(id).style.transform = `scale(${1 + L[id][0] * td + L[id][1] * bumps})`;
  $('content').style.transform = `scale(${1 + .0004 * td})`;
  // lines
  const sheen = 100 - ((t * 16) % 200);
  for (const Ln of LINES) {
    const [a, b] = S[Ln.s], pi = easeOut(prog(t, a + Ln.d, a + Ln.d + 1.0)), po = ease(prog(t, b, b + .75));
    const o = pi * (1 - po);
    set(Ln.el, { opacity: o, transform: `translateY(${(1 - pi) * 14 - po * 10}px)`, filter: o > .995 ? 'none' : `blur(${(1 - pi) * 6 + po * 4}px)`, display: o < .002 ? 'none' : 'block' });
    if (Ln.cls && Ln.cls.includes('gold')) Ln.el.style.backgroundPosition = `${sheen}% 0`;
    Ln.el.querySelectorAll('.gold').forEach(g => g.style.backgroundPosition = `${sheen}% 0`);
  }
  // vellum
  { const [a, b] = S.parents, pi = ease(prog(t, a - .2, a + 1.0)), po = ease(prog(t, b, b + .8));
    set(vel, { opacity: pi * (1 - po), transform: `translateY(${(1 - pi) * 40 - po * 20}px)`, display: pi * (1 - po) < .002 ? 'none' : 'block' }); }
  // card seal stamp
  { const a = S.close[0], k = prog(t, a, a + .75), o = clamp(k * 3), sc = k < 1 ? 1.45 - .45 * easeOut(k) : 1;
    set($('cardSeal'), { opacity: o, transform: `scale(${sc}) rotate(${(1 - easeOut(k)) * -8}deg)`, display: o <= 0 ? 'none' : 'block', filter: `drop-shadow(0 ${(sc - 1) * 40}px ${6 + (sc - 1) * 30}px rgba(40,25,10,${.15 + (sc - 1) * .2}))` }); }
  // flat-lay props appear once the opening envelope is gone (off-camera)
  for (const id of ['flatUnder', 'flatOver']) $(id).style.display = t > 11.2 ? 'block' : 'none';
  glint($('glint1'), 270 + 20, 600, t, 2.0, 1.1);
  glint($('glint2'), 300, 400, t, S.close[0] + .9, 1.2);
  // particles
  for (const p of P) {
    const dt = t - p.t0;
    if (dt < 0 || dt > 18) { p.e.style.display = 'none'; continue; }
    const y = -30 + dt * p.v, x = p.x + Math.sin(dt * p.f + p.ph) * p.a;
    if (y > 1000) { p.e.style.display = 'none'; continue; }
    set(p.e, { display: 'block', transform: `translate(${x}px,${y}px) rotate(${p.r + p.vr * dt}deg) scale(${p.s})`, opacity: Math.min(1, dt * 2) });
  }
  for (const d of D) {
    const y = ((d.y - t * d.v) % 960 + 960) % 960, x = d.x + Math.sin(t * .4 + d.ph) * d.a;
    set(d.b, { transform: `translate(${x}px,${y}px) scale(${d.s})`, opacity: .15 + .45 * Math.pow(Math.sin(t * .8 + d.ph), 2) });
  }
  // leaf shadow drift
  $('shadow').style.transform = `translate(${22 * Math.sin(t * .21)}px,${14 * Math.sin(t * .16 + 1)}px) rotate(${1.2 * Math.sin(t * .13)}deg)`;
  // fade from / to soft white at very start and end
  { const k = ease(prog(t, 0, 1.6)); $('stage').style.filter = k < 1 ? `blur(${(1 - k) * 7}px) brightness(${.35 + .65 * k})` : 'none'; }
};
window.DURATION = DUR;
window.whenReady = async () => {
  await document.fonts.load("italic 300 40px 'Cormorant Garamond'"); await document.fonts.load("400 40px Amiri"); await document.fonts.load("400 12px Jost");
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })));
  return true;
};
seek(parseFloat(new URLSearchParams(location.search).get('t') || '0'));
