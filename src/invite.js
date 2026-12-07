// Amirah & Halim — animated invitation renderer.
// window.renderFrame(t) draws the frame at time t (seconds) onto #c (1080x1620).
(() => {
const W = 1080, H = 1620, DUR = 60;
const S = 2;                     // backing scale of pre-rendered world layers
const WW = 1500, WH = 2800;      // world size (world units)
const C = window.CONTENT;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const PAL = {
  paper: '#F7EFE2', cream: '#F4EADA', blush: '#EDB2AE', blushD: '#D98C8F', rose: '#E39C9A',
  sage: '#9DAD86', sageL: '#BFCBA9', sageD: '#7D8D67', sageDD: '#5E6C4B',
  brown: '#7A5236', brownD: '#5E3F2A', gold: '#C9A66B', goldL: '#E6CF9C', goldD: '#9C7B45',
};

// ---------- utils ----------
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const E = {
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  o: t => 1 - Math.pow(1 - t, 3),
  i: t => t * t * t,
  s: t => -(Math.cos(Math.PI * t) - 1) / 2,
};
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
function hex(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgba(h, a) { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; }
function mix(h1, h2, t) { const a = hex(h1), b = hex(h2); return '#' + a.map((v, i) => Math.round(lerp(v, b[i], t)).toString(16).padStart(2, '0')).join(''); }
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }

// ---------- watercolour primitives ----------
function petalPath(g, len, wid) {
  g.moveTo(0, 0);
  g.bezierCurveTo(wid * 0.95, -len * 0.22, wid * 0.8, -len * 0.92, wid * 0.1, -len);
  g.quadraticCurveTo(0, -len * 0.9, -wid * 0.1, -len);
  g.bezierCurveTo(-wid * 0.8, -len * 0.92, -wid * 0.95, -len * 0.22, 0, 0);
}
function makeBlossom(r, kind, seed) {
  const R = rng(seed);
  const sz = r * 2.5, c = mk(sz * S, sz * S), g = c.getContext('2d');
  g.scale(S, S); g.translate(sz / 2, sz / 2);
  const tone = kind === 'white' ? { inner: '#FFFDF8', outer: '#F0E4D2', edge: '#D5C1A4' }
    : kind === 'deep' ? { inner: '#F8D3CF', outer: '#DD8E92', edge: '#B86A6F' }
      : { inner: '#FCE6E2', outer: '#EBA6A4', edge: '#C77F80' };
  const rot0 = R() * Math.PI * 2;
  for (let k = 0; k < 5; k++) {
    g.save(); g.rotate(rot0 + k * Math.PI * 2 / 5 + (R() - .5) * .25);
    const len = r * (0.92 + R() * 0.14), wid = r * (0.72 + R() * 0.12);
    const gr = g.createRadialGradient(0, 0, r * 0.08, 0, 0, len);
    gr.addColorStop(0, tone.inner); gr.addColorStop(0.55, mix(tone.inner, tone.outer, .55)); gr.addColorStop(1, tone.outer);
    g.filter = 'blur(0.4px)';
    g.beginPath(); petalPath(g, len, wid); g.fillStyle = gr; g.globalAlpha = 0.95; g.fill();
    g.filter = 'none';
    g.globalAlpha = 0.45; g.strokeStyle = tone.edge; g.lineWidth = 0.7; g.stroke();
    g.globalAlpha = 0.22; g.lineWidth = 0.5;
    for (let v = -1; v <= 1; v++) { g.beginPath(); g.moveTo(0, -len * 0.15); g.quadraticCurveTo(v * wid * 0.2, -len * 0.5, v * wid * 0.32, -len * 0.82); g.stroke(); }
    g.restore();
  }
  g.globalAlpha = 1;
  g.beginPath(); g.arc(0, 0, r * 0.2, 0, Math.PI * 2); g.fillStyle = '#F2D48E'; g.fill();
  for (let k = 0; k < 14; k++) {
    const a = R() * Math.PI * 2, d = r * (0.12 + R() * 0.16);
    g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.035 + .3, 0, Math.PI * 2);
    g.fillStyle = R() < .5 ? '#C58B4B' : '#E0AE5E'; g.fill();
  }
  return { c, sz };
}
function makeLeaf(len, wid, seed, tone = 0) {
  const R = rng(seed);
  const c = mk((wid * 2.4) * S, (len * 1.1) * S), g = c.getContext('2d');
  g.scale(S, S); g.translate(wid * 1.2, len * 1.05);
  const base = mix(PAL.sage, PAL.sageD, tone), light = mix(PAL.sageL, PAL.sage, tone);
  const gr = g.createLinearGradient(-wid, 0, wid, -len);
  gr.addColorStop(0, light); gr.addColorStop(1, base);
  const bend = (R() - .5) * wid * 0.5;
  g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(wid * 1.05 + bend, -len * 0.25, wid * 0.7 + bend, -len * 0.78, bend * 0.6, -len);
  g.bezierCurveTo(-wid * 0.7 + bend, -len * 0.78, -wid * 1.05 + bend, -len * 0.25, 0, 0);
  g.filter = 'blur(0.35px)'; g.fillStyle = gr; g.globalAlpha = 0.92; g.fill(); g.filter = 'none';
  g.globalAlpha = 0.4; g.strokeStyle = PAL.sageDD; g.lineWidth = 0.6; g.stroke();
  g.globalAlpha = 0.35; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(bend * 0.4, -len * 0.5, bend * 0.6, -len * 0.95); g.stroke();
  return { c, len, wid };
}
function makeBabyBreath(r, seed) {
  const R = rng(seed);
  const sz = r * 2.4, c = mk(sz * S, sz * S), g = c.getContext('2d');
  g.scale(S, S); g.translate(sz / 2, sz / 2);
  g.strokeStyle = rgba(PAL.sageD, .5); g.lineWidth = .5;
  const pts = [];
  for (let i = 0; i < 26; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * r; pts.push([Math.cos(a) * d, Math.sin(a) * d]); }
  for (const [x, y] of pts) { g.beginPath(); g.moveTo(0, r * 0.9); g.quadraticCurveTo(x * .3, r * .3, x, y); g.stroke(); }
  for (const [x, y] of pts) {
    g.beginPath(); g.arc(x, y, 1.6 + R() * 1.6, 0, Math.PI * 2);
    g.fillStyle = '#FFFDF7'; g.fill(); g.strokeStyle = 'rgba(170,160,140,.45)'; g.lineWidth = .4; g.stroke();
  }
  return { c, sz };
}
function makeBud(r, seed) {
  const R = rng(seed);
  const c = mk(r * 3 * S, r * 4 * S), g = c.getContext('2d');
  g.scale(S, S); g.translate(r * 1.5, r * 3.2);
  g.strokeStyle = rgba(PAL.sageD, .8); g.lineWidth = .9; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * .3 * (R() - .5), -r, 0, -r * 1.6); g.stroke();
  const gr = g.createRadialGradient(-r * .3, -r * 2.3, 1, 0, -r * 2, r);
  gr.addColorStop(0, '#F9D5D2'); gr.addColorStop(1, '#DE8F92');
  g.beginPath(); g.ellipse(0, -r * 2, r * .8, r, 0, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(180,100,105,.4)'; g.lineWidth = .5; g.stroke();
  g.fillStyle = PAL.sage; g.beginPath(); g.ellipse(0, -r * 1.25, r * .45, r * .3, 0, 0, Math.PI * 2); g.fill();
  return { c, w: r * 3, h: r * 4 };
}

// Sprite banks
let BANK = null;
function buildBank() {
  const R = rng(7);
  BANK = { pink: [], white: [], deep: [], leaf: [], bb: [], bud: [] };
  for (let i = 0; i < 8; i++) BANK.pink.push(makeBlossom(30, 'pink', 100 + i));
  for (let i = 0; i < 6; i++) BANK.white.push(makeBlossom(30, 'white', 200 + i));
  for (let i = 0; i < 4; i++) BANK.deep.push(makeBlossom(30, 'deep', 300 + i));
  for (let i = 0; i < 10; i++) BANK.leaf.push(makeLeaf(46, 15, 400 + i, R()));
  for (let i = 0; i < 5; i++) BANK.bb.push(makeBabyBreath(26, 500 + i));
  for (let i = 0; i < 4; i++) BANK.bud.push(makeBud(7, 600 + i));
}
// draw sprite into a world-space context (g has world transform)
function putBlossom(g, R, kind, x, y, r) {
  const arr = BANK[kind], b = arr[Math.floor(R() * arr.length)];
  const k = r / 30;
  g.save(); g.translate(x, y); g.rotate(R() * Math.PI * 2); g.scale(k, k);
  g.drawImage(b.c, -b.sz / 2, -b.sz / 2, b.sz, b.sz); g.restore();
}
function putLeaf(g, R, x, y, ang, scale) {
  const l = BANK.leaf[Math.floor(R() * BANK.leaf.length)];
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(scale, scale);
  g.drawImage(l.c, -l.wid * 1.2, -l.len * 1.05, l.wid * 2.4, l.len * 1.1); g.restore();
}
function putBB(g, R, x, y, s) {
  const b = BANK.bb[Math.floor(R() * BANK.bb.length)];
  g.save(); g.translate(x, y); g.rotate((R() - .5) * 1.2); g.scale(s, s); g.drawImage(b.c, -b.sz / 2, -b.sz / 2, b.sz, b.sz); g.restore();
}
function putBud(g, R, x, y, ang, s) {
  const b = BANK.bud[Math.floor(R() * BANK.bud.length)];
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s); g.drawImage(b.c, -b.w / 2, -b.h * .8, b.w, b.h); g.restore();
}
// A flower cluster (bouquet blob) around (x,y)
function cluster(g, R, x, y, rad, opt = {}) {
  const { dens = 1, white = .5, deep = .1, leafScale = 1, up = 0 } = opt;
  const n = Math.round(rad * rad / 900 * dens) + 3;
  for (let i = 0; i < n * 1.3; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * rad * 1.1;
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.8;
    putLeaf(g, R, px, py, Math.atan2(py - y, px - x) + Math.PI / 2 + (R() - .5) * .8 - up, (0.7 + R() * 0.6) * leafScale);
  }
  for (let i = 0; i < n * 0.4; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * rad; putBB(g, R, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, .7 + R() * .6); }
  for (let i = 0; i < n * 0.25; i++) { const a = R() * Math.PI * 2, d = rad * (0.7 + R() * 0.4); putBud(g, R, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, a + Math.PI / 2, .8 + R() * .5); }
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * rad * 0.85;
    const roll = R(); const kind = roll < white ? 'white' : roll < white + deep ? 'deep' : 'pink';
    putBlossom(g, R, kind, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, Math.min(24, (0.5 + R() * 0.45) * rad / Math.max(3, Math.sqrt(n)) * 1.9));
  }
}

// ---------- world layers ----------
const L = {};
function layer(name, x0, y0, x1, y1, depth = 1) {
  const c = mk((x1 - x0) * S, (y1 - y0) * S), g = c.getContext('2d');
  g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S);
  L[name] = { c, g, x0, y0, x1, y1, depth };
  return g;
}

const PEAK = { x: 750, y: 70 };
const EAVE_Y = 700;
function gableY(x) { return PEAK.y + Math.abs(x - PEAK.x) * ((EAVE_Y - PEAK.y) / 820); }
const BULBS = [];   // glowing bulbs {x,y,r,ph}
const PENDANTS = [];

function catenary(x0, y0, x1, y1, sag, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push([lerp(x0, x1, u), lerp(y0, y1, u) + sag * 4 * u * (1 - u)]); }
  return pts;
}

function buildBackground() {
  const g = layer('bg', 0, 0, WW, WH, 1);
  const R = rng(11);
  // base wash
  let gr = g.createLinearGradient(0, 0, 0, WH);
  gr.addColorStop(0, '#E9ECDD'); gr.addColorStop(.3, '#F1EEE0'); gr.addColorStop(.75, '#F6EEDF'); gr.addColorStop(1, '#EFE3CF');
  g.fillStyle = gr; g.fillRect(0, 0, WW, WH);
  // garden outside the glass (soft blurred watercolour trees)
  g.save(); g.filter = 'blur(14px)';
  for (let i = 0; i < 70; i++) {
    const x = R() * WW, y = 650 + R() * 1500, r = 70 + R() * 170;
    g.globalAlpha = 0.16 + R() * 0.2; g.fillStyle = R() < .82 ? (R() < .5 ? '#A2B088' : '#BAC6A2') : '#E8C3BE';
    g.beginPath(); g.ellipse(x, y, r, r * (0.7 + R() * .4), R() * 3, 0, Math.PI * 2); g.fill();
  }
  g.filter = 'blur(4px)';
  for (let i = 0; i < 14; i++) { // trunks
    const x = R() * WW; g.globalAlpha = .12; g.strokeStyle = '#8F8A70'; g.lineWidth = 6 + R() * 8;
    g.beginPath(); g.moveTo(x, 2150); g.quadraticCurveTo(x + (R() - .5) * 80, 1700, x + (R() - .5) * 120, 1300 + R() * 300); g.stroke();
  }
  g.restore();
  // soft haze + light rays
  g.save();
  gr = g.createLinearGradient(0, 600, 0, 2200); gr.addColorStop(0, 'rgba(250,246,236,.18)'); gr.addColorStop(1, 'rgba(250,246,236,.42)');
  g.fillStyle = gr; g.fillRect(0, 600, WW, 1600);
  g.filter = 'blur(20px)';
  for (let i = 0; i < 6; i++) {
    const x = 100 + i * 260 + R() * 80; g.globalAlpha = .16;
    g.fillStyle = '#FFFDF6'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 90, 0); g.lineTo(x + 520, 2200); g.lineTo(x + 330, 2200); g.closePath(); g.fill();
  }
  g.restore();

  // roof: receding rafters above gable (outside triangle)
  g.save();
  g.beginPath(); g.moveTo(-10, -10); g.lineTo(WW + 10, -10); g.lineTo(WW + 10, gableY(WW + 10)); g.lineTo(PEAK.x, PEAK.y); g.lineTo(-10, gableY(-10)); g.closePath(); g.clip();
  g.fillStyle = 'rgba(214,222,198,.55)'; g.fillRect(0, 0, WW, EAVE_Y + 100);
  for (let k = 1; k <= 4; k++) {
    const dy = -k * 95;
    g.strokeStyle = rgba(PAL.sageD, .55 - k * .08); g.lineWidth = 9 - k;
    g.beginPath(); g.moveTo(-50, gableY(-50) + dy); g.lineTo(PEAK.x, PEAK.y + dy); g.lineTo(WW + 50, gableY(WW + 50) + dy); g.stroke();
  }
  for (let k = -6; k <= 6; k++) { // purlins converging
    if (!k) continue;
    g.strokeStyle = rgba(PAL.sageD, .35); g.lineWidth = 4;
    const x = PEAK.x + k * 130; g.beginPath(); g.moveTo(x, gableY(x)); g.lineTo(PEAK.x + k * 60, -20); g.stroke();
  }
  g.restore();

  // gable mullions and transoms
  const mull = (x0, y0, x1, y1, w) => {
    g.save(); g.lineCap = 'round';
    g.strokeStyle = rgba(PAL.sageD, .92); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = 'rgba(255,255,245,.35)'; g.lineWidth = w * .22; g.beginPath(); g.moveTo(x0 - w * .25, y0); g.lineTo(x1 - w * .25, y1); g.stroke();
    g.restore();
  };
  for (let k = -5; k <= 5; k++) { const x = PEAK.x + k * 170; mull(x, gableY(x), x, 2150, k === 0 ? 16 : 13); }
  for (const y of [1080, 1520, 1930]) mull(-20, y, WW + 20, y, 12);
  // small diagonal muntins inside gable
  for (let k = 1; k <= 3; k++) { const y = EAVE_Y - 20 + k * 0; }
  // gable edge beams (front)
  g.save(); g.lineCap = 'round';
  g.strokeStyle = PAL.sageDD; g.globalAlpha = .9; g.lineWidth = 22;
  g.beginPath(); g.moveTo(-60, gableY(-60)); g.lineTo(PEAK.x, PEAK.y); g.lineTo(WW + 60, gableY(WW + 60)); g.stroke();
  g.strokeStyle = 'rgba(255,255,240,.3)'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(-60, gableY(-60) + 6); g.lineTo(PEAK.x, PEAK.y + 6); g.lineTo(WW + 60, gableY(WW + 60) + 6); g.stroke();
  g.restore();

  // base skirting + floor
  gr = g.createLinearGradient(0, 2140, 0, WH);
  gr.addColorStop(0, '#E2D5BE'); gr.addColorStop(.15, '#ECE1CD'); gr.addColorStop(1, '#E6D8C1');
  g.fillStyle = gr; g.fillRect(0, 2140, WW, WH - 2140);
  g.fillStyle = rgba(PAL.sageD, .8); g.fillRect(0, 2132, WW, 14);
  // floor planks perspective lines
  g.strokeStyle = 'rgba(160,135,100,.12)'; g.lineWidth = 2;
  for (let k = -12; k <= 12; k++) { g.beginPath(); g.moveTo(PEAK.x + k * 70, 2146); g.lineTo(PEAK.x + k * 260, WH); g.stroke(); }

  // light strings (static wire + bulbs bodies)
  const strings = [
    catenary(PEAK.x, 300, -60, 560, 130, 60), catenary(PEAK.x, 300, WW + 60, 560, 130, 60),
    catenary(PEAK.x, 340, -60, 760, 200, 70), catenary(PEAK.x, 340, WW + 60, 760, 200, 70),
    catenary(-60, 430, WW + 60, 430, 300, 110),
  ];
  g.save(); g.strokeStyle = 'rgba(120,100,70,.55)'; g.lineWidth = 1.6;
  strings.forEach((pts, si) => {
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    pts.forEach(([x, y], i) => { if (i % 3 === 1) BULBS.push({ x, y: y + 4, r: si === 4 ? 4.5 : 5, ph: R() * 6.28, sp: 1.5 + R() * 2.5 }); });
  });
  for (const b of BULBS) { g.fillStyle = '#FFF2CF'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill(); }
  // pendant edison bulbs hanging from gable beam
  for (const k of [-4, -3, -2, 2, 3, 4]) {
    const x = PEAK.x + k * 170, y0 = gableY(x) + 8, len = 70 + (Math.abs(k) % 2) * 50;
    g.strokeStyle = 'rgba(90,80,60,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + len); g.stroke();
    g.fillStyle = PAL.goldD; g.fillRect(x - 5, y0 + len, 10, 10);
    PENDANTS.push({ x, y: y0 + len + 26, r: 15, ph: R() * 6.28 });
    g.fillStyle = '#FFE6B0'; g.beginPath(); g.ellipse(x, y0 + len + 26, 13, 17, 0, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

function buildChandelier() {
  // drawn in local coords: anchor (0,0) at ceiling, body below
  const w = 520, h = 520, c = mk(w * S, h * S), g = c.getContext('2d');
  g.scale(S, S); g.translate(w / 2, 0);
  const R = rng(21);
  const goldGr = (y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, PAL.goldL); gr.addColorStop(1, PAL.goldD); return gr; };
  g.strokeStyle = PAL.goldD; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 150); g.stroke();
  // chain links
  for (let y = 10; y < 150; y += 12) { g.beginPath(); g.ellipse(0, y, 3, 5, 0, 0, Math.PI * 2); g.lineWidth = 1.2; g.stroke(); }
  // crown
  g.fillStyle = goldGr(150, 190); g.beginPath(); g.moveTo(-34, 160); g.quadraticCurveTo(0, 140, 34, 160); g.lineTo(22, 190); g.lineTo(-22, 190); g.closePath(); g.fill();
  // stem
  g.fillStyle = goldGr(190, 330); g.beginPath(); g.ellipse(0, 230, 14, 40, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(0, 300, 26, 18, 0, 0, Math.PI * 2); g.fill();
  // two tiers of arms
  const tiers = [{ y: 290, rx: 200, ry: 46, n: 8 }, { y: 225, rx: 120, ry: 28, n: 6 }];
  const candles = [];
  for (const T of tiers) {
    for (let i = 0; i < T.n; i++) {
      const a = (i + .5) / T.n * Math.PI * 2, ex = Math.cos(a) * T.rx, ey = T.y + Math.sin(a) * T.ry - 30;
      g.strokeStyle = goldGr(T.y - 40, T.y + 20); g.lineWidth = 4;
      g.beginPath(); g.moveTo(0, T.y); g.bezierCurveTo(ex * .4, T.y + 40, ex * .9, T.y + 30, ex, ey); g.stroke();
      candles.push([ex, ey, Math.sin(a)]);
    }
  }
  // crystal drops
  for (let i = 0; i < 46; i++) {
    const a = R() * Math.PI * 2, rr = 60 + R() * 150, x = Math.cos(a) * rr, y = 300 + Math.sin(a) * rr * .22 + 30 + R() * 60;
    g.strokeStyle = 'rgba(200,170,110,.5)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y - 24); g.lineTo(x, y - 8); g.stroke();
    const gr = g.createLinearGradient(x - 5, y - 8, x + 5, y + 10); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, '#E9D7A8');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, y - 8); g.quadraticCurveTo(x + 6, y + 2, x, y + 11); g.quadraticCurveTo(x - 6, y + 2, x, y - 8); g.fill();
  }
  // bottom finial + swags
  g.fillStyle = goldGr(320, 380); g.beginPath(); g.moveTo(-16, 318); g.lineTo(16, 318); g.lineTo(0, 380); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,250,230,.75)'; g.lineWidth = 1.4;
  for (let i = 0; i < 8; i++) { const a0 = i / 8 * Math.PI * 2, a1 = (i + 1) / 8 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a0) * 190, 270 + Math.sin(a0) * 44); g.quadraticCurveTo(Math.cos((a0 + a1) / 2) * 160, 330 + Math.sin((a0 + a1) / 2) * 40, Math.cos(a1) * 190, 270 + Math.sin(a1) * 44); g.stroke(); }
  // candles
  for (const [x, y] of candles) {
    g.fillStyle = '#FFF8EA'; g.fillRect(x - 4, y - 22, 8, 22);
    g.fillStyle = PAL.gold; g.beginPath(); g.ellipse(x, y, 10, 4, 0, 0, Math.PI * 2); g.fill();
  }
  L.chand = { c, w, h, candles, ax: PEAK.x, ay: PEAK.y + 10 };
}

function buildStage() {
  const g = layer('stage', 0, 1150, WW, 2400, 1);
  const R = rng(31);
  // gold double frames (side stands)
  const frame = (x, y, w, h) => {
    g.save(); g.strokeStyle = rgba(PAL.gold, .85); g.lineWidth = 5;
    g.strokeRect(x, y, w, h); g.strokeRect(x + 22, y - 28, w, h + 28);
    g.restore();
  };
  frame(150, 1520, 170, 640); frame(WW - 320, 1520, 170, 640);
  frame(330, 1640, 120, 520); frame(WW - 450, 1640, 120, 520);
  cluster(g, R, 175, 1530, 95, { dens: 1.2 }); cluster(g, R, 340, 1640, 70, { dens: 1.1 });
  cluster(g, R, WW - 175, 1560, 90, { dens: 1.2 }); cluster(g, R, WW - 340, 1650, 65, { dens: 1.1 });

  // platform
  g.save();
  g.fillStyle = 'rgba(120,100,70,.16)'; g.filter = 'blur(12px)'; g.fillRect(250, 2150, 1000, 60); g.filter = 'none';
  let gr = g.createLinearGradient(0, 2060, 0, 2200); gr.addColorStop(0, '#F6EFE3'); gr.addColorStop(1, '#E4D7C1');
  g.fillStyle = gr; g.beginPath(); g.roundRect(240, 2070, 1020, 110, 14); g.fill();
  g.fillStyle = '#EEE4D3'; g.beginPath(); g.roundRect(300, 2165, 900, 70, 10); g.fill();
  g.strokeStyle = 'rgba(160,135,100,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(250, 2120); g.lineTo(1250, 2120); g.stroke();
  g.restore();

  // central floral arch
  const cx = 750, cy = 1720, r = 400, base = 2090;
  const path = [];
  for (let y = base; y > cy; y -= 6) path.push([cx - r, y, -1, 0]);
  for (let a = Math.PI; a <= Math.PI * 2; a += 6 / r) path.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
  for (let y = cy; y < base; y += 6) path.push([cx + r, y, 1, 0]);
  // structure ring
  g.save(); g.strokeStyle = rgba(PAL.gold, .7); g.lineWidth = 6; g.beginPath();
  g.moveTo(cx - r, base); g.lineTo(cx - r, cy); g.arc(cx, cy, r, Math.PI, 0); g.lineTo(cx + r, base); g.stroke(); g.restore();
  const N = path.length;
  const weight = i => { const u = i / N; return 0.45 + 0.9 * Math.exp(-Math.pow((u - .3) / .12, 2)) + 0.7 * Math.exp(-Math.pow((u - .85) / .12, 2)) + .5 * Math.exp(-Math.pow((u - .6) / .1, 2)); };
  // leaves pass
  for (let i = 0; i < N; i += 2) {
    const [x, y, nx, ny] = path[i]; const w = weight(i);
    for (let k = 0; k < 2.5 + w * 2.5; k++) {
      const off = (R() - .3) * 70 * w; putLeaf(g, R, x + nx * off + (R() - .5) * 20, y + ny * off + (R() - .5) * 20, Math.atan2(ny, nx) + Math.PI / 2 + (R() - .5) * 1.6, .8 + R() * .7);
    }
  }
  for (let i = 0; i < N; i += 3) { const [x, y, nx, ny] = path[i]; const w = weight(i); const off = (R() - .3) * 60 * w; putBB(g, R, x + nx * off, y + ny * off, .8 + R() * .6 * w); }
  // trailing vines on the arch
  for (let i = 0; i < N; i += 14) {
    const [x, y, nx, ny] = path[i]; if (ny > -0.2) continue;
    let vx = x, vy = y; const len = 3 + Math.floor(R() * 5);
    for (let k = 0; k < len; k++) { vx += (R() - .5) * 10; vy += 16; putLeaf(g, R, vx + (k % 2 ? 7 : -7), vy, (k % 2 ? 1 : -1) * (1.9 + R() * .5), .55 + R() * .25); }
  }
  for (let i = 0; i < N; i += 3) {
    const [x, y, nx, ny] = path[i]; const w = weight(i);
    if (R() > .22 + w * .38) continue;
    const off = (R() - .4) * 46 * w, roll = R();
    putBlossom(g, R, roll < .58 ? 'white' : roll < .66 ? 'deep' : 'pink', x + nx * off + (R() - .5) * 16, y + ny * off + (R() - .5) * 16, 13 + R() * 11 * (0.6 + w * .6));
  }
  for (let i = 0; i < N; i += 9) { const [x, y, nx, ny] = path[i]; putBud(g, R, x + nx * 50, y + ny * 50, Math.atan2(ny, nx) + Math.PI / 2, 1 + R() * .6); }
  // arch base clusters
  cluster(g, R, cx - r, base - 20, 110, { dens: 1.3 }); cluster(g, R, cx + r, base - 20, 110, { dens: 1.3 });

  // pelamin sofa (blush camel-back)
  const sx = 750, sw = 820, sy = 2060;
  g.save();
  g.fillStyle = 'rgba(120,90,70,.18)'; g.filter = 'blur(10px)'; g.beginPath(); g.ellipse(sx, sy + 10, sw * .52, 24, 0, 0, Math.PI * 2); g.fill(); g.filter = 'none';
  gr = g.createLinearGradient(0, 1820, 0, 2060); gr.addColorStop(0, '#EFC6BD'); gr.addColorStop(1, '#D9A39A');
  g.fillStyle = gr;
  g.beginPath(); // back
  g.moveTo(sx - sw * .45, 1985);
  g.bezierCurveTo(sx - sw * .45, 1880, sx - sw * .3, 1900, sx - sw * .18, 1860);
  g.bezierCurveTo(sx - sw * .08, 1825, sx + sw * .08, 1825, sx + sw * .18, 1860);
  g.bezierCurveTo(sx + sw * .3, 1900, sx + sw * .45, 1880, sx + sw * .45, 1985);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(170,110,100,.45)'; g.lineWidth = 2.5; g.stroke();
  // tufting
  g.fillStyle = 'rgba(170,110,100,.35)';
  for (let row = 0; row < 2; row++) for (let k = -5; k <= 5; k++) { g.beginPath(); g.arc(sx + k * 56 + row * 28, 1915 + row * 34, 3, 0, Math.PI * 2); g.fill(); }
  // seat
  gr = g.createLinearGradient(0, 1975, 0, 2040); gr.addColorStop(0, '#F3D0C8'); gr.addColorStop(1, '#D59C93');
  g.fillStyle = gr; g.beginPath(); g.roundRect(sx - sw * .44, 1975, sw * .88, 60, 18); g.fill();
  // arms
  for (const sgn of [-1, 1]) {
    gr = g.createLinearGradient(sx + sgn * sw * .5, 1930, sx + sgn * sw * .4, 2040); gr.addColorStop(0, '#F1CCC4'); gr.addColorStop(1, '#D49A91');
    g.fillStyle = gr; g.beginPath(); g.roundRect(sx + sgn * sw * .5 - (sgn > 0 ? 70 : 0), 1940, 70, 100, 30); g.fill();
    g.beginPath(); g.ellipse(sx + sgn * (sw * .5 - 35), 1945, 42, 22, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(170,110,100,.4)'; g.lineWidth = 2; g.stroke();
  }
  g.fillStyle = PAL.goldD; for (const k of [-.46, -.2, .2, .46]) g.fillRect(sx + k * sw - 5, 2035, 10, 30);
  g.restore();
}

function buildForeground() {
  const g = layer('fg', -100, 1950, WW + 100, WH, 1.08);
  const R = rng(41);
  // front low hedge across stage
  for (let x = 300; x <= 1200; x += 70) cluster(g, R, x + (R() - .5) * 30, 2265 + (R() - .5) * 20, 70, { dens: .9, white: .45 });
  // big side mounds
  for (let i = 0; i < 7; i++) cluster(g, R, 60 + R() * 260, 2260 + R() * 200, 110 + R() * 50, { dens: 1.1, white: .4 });
  for (let i = 0; i < 7; i++) cluster(g, R, WW - 60 - R() * 260, 2260 + R() * 200, 110 + R() * 50, { dens: 1.1, white: .4 });
  // card florals at the outer corners
  const A = window.ASSETS;
  g.drawImage(A.flor_bl, -60, 2370, A.flor_bl.width * 1.7, A.flor_bl.height * 1.7);
  g.save(); g.translate(WW + 70, 2330); g.drawImage(A.flor_br, -A.flor_br.width * 1.6, 0, A.flor_br.width * 1.6, A.flor_br.height * 1.6); g.restore();
}

// mist sprite
function buildMist() {
  const w = 1800, h = 640, c = mk(w, h), g = c.getContext('2d');
  const R = rng(51);
  g.filter = 'blur(16px)';
  for (let i = 0; i < 260; i++) {
    const x = R() * w, u = x / w, yC = h * .5 + Math.sin(u * 9) * 30;
    const spread = h * .22 * (1 - Math.pow(Math.abs(u - .5) * 2, 3));
    const y = yC + (R() - .5) * 2 * spread, r = 40 + R() * 110 * (1 - Math.abs(u - .5));
    g.globalAlpha = .08 + R() * .12; g.fillStyle = R() < .85 ? '#FFFFFF' : '#F6EEE2';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.filter = 'blur(40px)'; g.globalAlpha = .55; g.fillStyle = '#FFFDF8';
  g.beginPath(); g.ellipse(w / 2, h / 2, w * .4, h * .2, 0, 0, Math.PI * 2); g.fill();
  L.mist = c;
}

// paper grain overlay
function buildGrain() {
  const w = 540, h = 810, c = mk(w, h), g = c.getContext('2d');
  const id = g.createImageData(w, h), R = rng(61);
  for (let i = 0; i < w * h; i++) { const v = 200 + R() * 55; id.data[i * 4] = v; id.data[i * 4 + 1] = v * .97; id.data[i * 4 + 2] = v * .92; id.data[i * 4 + 3] = 255; }
  g.putImageData(id, 0, 0);
  const c2 = mk(w, h), g2 = c2.getContext('2d'); g2.filter = 'blur(0.8px)'; g2.drawImage(c, 0, 0);
  L.grain = c2;
}

// doors (screen space, prerendered per panel)
function buildDoors() {
  const A = window.ASSETS;
  const mkPanel = (side) => {
    const c = mk(560, H), g = c.getContext('2d');
    const x0 = side < 0 ? 0 : 20;
    let gr = g.createLinearGradient(0, 0, 560, H); gr.addColorStop(0, '#A9B893'); gr.addColorStop(1, '#8E9E78');
    g.fillStyle = gr; g.fillRect(x0, 0, 540, H);
    // watercolour mottling
    const R = rng(side < 0 ? 71 : 72); g.save(); g.filter = 'blur(18px)';
    for (let i = 0; i < 40; i++) { g.globalAlpha = .08 + R() * .1; g.fillStyle = R() < .5 ? '#C6D1B2' : '#7F8F6A'; g.beginPath(); g.arc(x0 + R() * 540, R() * H, 40 + R() * 120, 0, 7); g.fill(); }
    g.restore();
    // glass inset
    const ix = x0 + 70, iy = 120, iw = 400, ih = 1380;
    gr = g.createLinearGradient(ix, iy, ix + iw, iy + ih); gr.addColorStop(0, 'rgba(236,240,226,.55)'); gr.addColorStop(1, 'rgba(200,212,182,.45)');
    g.fillStyle = gr; g.beginPath(); g.roundRect(ix, iy, iw, ih, [200, 200, 6, 6]); g.fill();
    g.strokeStyle = 'rgba(90,105,70,.55)'; g.lineWidth = 6; g.stroke();
    g.strokeStyle = 'rgba(255,255,240,.45)'; g.lineWidth = 2; g.beginPath(); g.roundRect(ix + 12, iy + 12, iw - 24, ih - 24, [188, 188, 4, 4]); g.stroke();
    // reflections
    g.save(); g.beginPath(); g.roundRect(ix, iy, iw, ih, [200, 200, 6, 6]); g.clip();
    g.fillStyle = 'rgba(255,255,250,.18)'; g.beginPath(); g.moveTo(ix + 60, iy + ih); g.lineTo(ix + 160, iy + ih); g.lineTo(ix + iw, iy + 380); g.lineTo(ix + iw, iy + 230); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,250,.1)'; g.beginPath(); g.moveTo(ix + 200, iy + ih); g.lineTo(ix + 230, iy + ih); g.lineTo(ix + iw, iy + 820); g.lineTo(ix + iw, iy + 780); g.closePath(); g.fill();
    g.restore();
    // edge bevel
    g.fillStyle = 'rgba(70,80,55,.35)'; g.fillRect(side < 0 ? 534 : 20, 0, 6, H);
    // long gold handle near the seam
    const hx = side < 0 ? 500 : 60;
    gr = g.createLinearGradient(hx - 6, 0, hx + 6, 0); gr.addColorStop(0, PAL.goldD); gr.addColorStop(.45, PAL.goldL); gr.addColorStop(1, PAL.goldD);
    g.fillStyle = gr; g.beginPath(); g.roundRect(hx - 7, 560, 14, 520, 7); g.fill();
    g.fillStyle = PAL.goldD; g.fillRect(hx - (side < 0 ? 7 : -7) - 3, 600, 22 * (side < 0 ? 1 : -1), 10); g.fillRect(hx - (side < 0 ? 7 : -7) - 3, 1030, 22 * (side < 0 ? 1 : -1), 10);
    // card florals ride with the panels
    if (side < 0) g.drawImage(A.flor_tl, -10, -10, A.flor_tl.width * 1.25, A.flor_tl.height * 1.25), g.drawImage(A.flor_bl, -6, H - A.flor_bl.height * 1.25 + 10, A.flor_bl.width * 1.25, A.flor_bl.height * 1.25);
    else g.drawImage(A.flor_br, 560 - A.flor_br.width * 1.3 + 14, H - A.flor_br.height * 1.3 + 14, A.flor_br.width * 1.3, A.flor_br.height * 1.3);
    return c;
  };
  L.doorL = mkPanel(-1); L.doorR = mkPanel(1);
}

// ---------- text rendering ----------
const FONT = {
  script: s => `${s}px Allura`,
  serif: s => `600 ${s}px Cormorant`,
  serifB: s => `600 ${s}px Cormorant`,
  italic: s => `600 ${s}px CormorantItalic`,
  arabic: s => `${s}px Amiri`,
};
const textCache = new Map();
function textSprite(text, font, color, opt = {}) {
  const key = text + '|' + font + '|' + color + '|' + (opt.ls || 0);
  if (textCache.has(key)) return textCache.get(key);
  const m = mk(10, 10).getContext('2d'); m.font = font; if (opt.ls) m.letterSpacing = opt.ls + 'px';
  const tm = m.measureText(text);
  const pad = 60, w = tm.width + pad * 2, asc = tm.actualBoundingBoxAscent, desc = tm.actualBoundingBoxDescent;
  const h = asc + desc + pad * 2;
  const c = mk(w * 1, h * 1), g = c.getContext('2d');
  g.font = font; if (opt.ls) g.letterSpacing = opt.ls + 'px';
  g.fillStyle = color; g.textBaseline = 'alphabetic';
  if (opt.dir) g.direction = opt.dir;
  g.fillText(text, pad, pad + asc);
  const sp = { c, w, h, ax: pad + tm.width / 2, ay: pad + asc, tw: tm.width };
  textCache.set(key, sp); return sp;
}
const scratch = mk(W, 700), sg = scratch.getContext('2d');
// write-on (handwriting reveal), centred at (x, baseline y)
function writeOn(text, size, x, y, p, color = PAL.brown, alpha = 1) {
  if (p <= 0) return;
  const sp = textSprite(text.replace(/ /g, ' \u2009'), FONT.script(size), color);
  const left = clamp(x - sp.ax, 46 - 60, W - 46 - sp.tw - 60), top = y - sp.ay;
  if (p >= 1) { ctx.globalAlpha = alpha; ctx.drawImage(sp.c, left, top); ctx.globalAlpha = 1; return; }
  sg.clearRect(0, 0, scratch.width, scratch.height);
  sg.globalCompositeOperation = 'source-over'; sg.drawImage(sp.c, 0, 0);
  sg.globalCompositeOperation = 'destination-in';
  const feather = 70, edge = 60 + p * (sp.tw + feather);
  const gr = sg.createLinearGradient(edge - feather, 0, edge, 0);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  sg.fillStyle = gr; sg.fillRect(0, 0, sp.w, sp.h);
  sg.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = alpha; ctx.drawImage(scratch, 0, 0, sp.w, sp.h, left, top, sp.w, sp.h); ctx.globalAlpha = 1;
}
// fade-rise line
function fadeLine(text, font, x, y, p, color = PAL.brownD, opt = {}) {
  if (p <= 0) return;
  const sp = textSprite(text, font, color, opt);
  const e = E.o(p);
  ctx.save(); ctx.globalAlpha = e * (opt.alpha ?? 1);
  if (e < 1) ctx.filter = `blur(${(1 - e) * 5}px)`;
  ctx.drawImage(sp.c, clamp(x - sp.ax, 46 - 60, W - 46 - sp.tw - 60), y - sp.ay + (1 - e) * 18);
  ctx.restore();
}
function glow(x, y, rx, ry, a) { // soft cream halo behind text
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(rx, ry);
  const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, 'rgba(252,248,240,.85)'); gr.addColorStop(.6, 'rgba(252,248,240,.55)'); gr.addColorStop(1, 'rgba(252,248,240,0)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

// ---------- camera ----------
const SHOT = {
  A0: [750, 1235, 0.72], A1: [750, 1225, 0.745],
  B0: [750, 1680, 0.94], B1: [750, 1672, 0.965],
  C0: [750, 860, 1.05], C1: [750, 850, 1.08],
  D0: [542, 1968, 1.35], D1: [536, 1964, 1.40],
  E0: [988, 1927, 1.35], E1: [994, 1923, 1.40],
  F0: [750, 1520, 0.86], F1: [750, 1512, 0.89],
};
// [t, shot, easing into this key]
const CAMKEYS = [
  [0, 'A0'], [9.4, 'A1', 's'], [11.4, 'B0', 'io'], [16.0, 'B1', 's'], [17.6, 'C0', 'io'], [23.0, 'C1', 's'],
  [24.8, 'D0', 'io'], [30.6, 'D1', 's'], [32.2, 'E0', 'io'], [37.6, 'E1', 's'], [39.4, 'C0', 'io'], [53.0, 'C1', 's'],
  [55.0, 'F0', 'io'], [60, 'F1', 's'],
];
function camAt(t) {
  for (let i = 1; i < CAMKEYS.length; i++) {
    const [t1, k1, e] = CAMKEYS[i], [t0, k0] = CAMKEYS[i - 1];
    if (t <= t1) {
      const u = E[e](prog(t, t0, t1)), a = SHOT[k0], b = SHOT[k1];
      // interpolate zoom in log space for even perceived speed
      return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), z: Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), u)) };
    }
  }
  const s = SHOT[CAMKEYS[CAMKEYS.length - 1][1]]; return { x: s[0], y: s[1], z: s[2] };
}
function toScreen(cam, wx, wy, depth = 1) {
  return [(wx - cam.x) * cam.z * depth + W / 2, (wy - cam.y) * cam.z * depth + H / 2];
}
function drawLayer(cam, Ly) {
  const d = Ly.depth, z = cam.z * d;
  // visible world rect for this layer
  const vx0 = cam.x - (W / 2) / z, vy0 = cam.y - (H / 2) / z, vx1 = cam.x + (W / 2) / z, vy1 = cam.y + (H / 2) / z;
  const x0 = Math.max(vx0, Ly.x0), y0 = Math.max(vy0, Ly.y0), x1 = Math.min(vx1, Ly.x1), y1 = Math.min(vy1, Ly.y1);
  if (x1 <= x0 || y1 <= y0) return;
  const [sx, sy] = toScreen(cam, x0, y0, d), [ex, ey] = toScreen(cam, x1, y1, d);
  ctx.drawImage(Ly.c, (x0 - Ly.x0) * S, (y0 - Ly.y0) * S, (x1 - x0) * S, (y1 - y0) * S, sx, sy, ex - sx, ey - sy);
}

// ---------- dynamic elements ----------
function drawBulbs(cam, t) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const b of BULBS) {
    const [x, y] = toScreen(cam, b.x, b.y); if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
    const tw = .55 + .45 * Math.pow((Math.sin(t * b.sp + b.ph) + 1) / 2, 2);
    const r = b.r * cam.z * 5;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,236,190,${.55 * tw})`); gr.addColorStop(.25, `rgba(255,222,160,${.22 * tw})`); gr.addColorStop(1, 'rgba(255,220,160,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (const b of PENDANTS) {
    const [x, y] = toScreen(cam, b.x, b.y); if (y < -80 || y > H + 80) continue;
    const tw = .8 + .2 * Math.sin(t * 1.3 + b.ph), r = 70 * cam.z;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,230,170,${.5 * tw})`); gr.addColorStop(1, 'rgba(255,220,160,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}
function drawChandelier(cam, t) {
  const ch = L.chand, [ax, ay] = toScreen(cam, ch.ax, ch.ay), z = cam.z;
  if (ay > H + 50 || ay + ch.h * z < -50) return;
  const sw = Math.sin(t * 0.9) * 0.012;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(sw); ctx.scale(z, z);
  ctx.drawImage(ch.c, -ch.w / 2, 0, ch.w, ch.h);
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y] of ch.candles) {
    const r = 34, a = .45 + .15 * Math.sin(t * 3 + x);
    const gr = ctx.createRadialGradient(x, y - 26, 0, x, y - 26, r);
    gr.addColorStop(0, `rgba(255,236,190,${a})`); gr.addColorStop(1, 'rgba(255,220,160,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - 26 - r, r * 2, r * 2);
  }
  const gr = ctx.createRadialGradient(0, 280, 0, 0, 280, 300);
  gr.addColorStop(0, 'rgba(255,235,190,.22)'); gr.addColorStop(1, 'rgba(255,235,190,0)');
  ctx.fillStyle = gr; ctx.fillRect(-300, -20, 600, 600);
  ctx.restore();
}
function drawCouple(cam, t, alpha) {
  if (alpha <= 0) return;
  const img = window.ASSETS.couple, s = 1.0;
  const wx = 750 - img.width * s / 2, wy = 2250 - img.height * s;
  const breathe = 1 + Math.sin(t * 1.4) * 0.004;
  const [x, y] = toScreen(cam, wx, wy), z = cam.z * s;
  const w = img.width * z, h = img.height * z * breathe;
  ctx.save();
  // soft contact shadow
  ctx.globalAlpha = alpha * .35; ctx.filter = `blur(${14 * cam.z}px)`; ctx.fillStyle = '#8C7258';
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + img.height * z - 6 * cam.z, w * .42, 18 * cam.z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.filter = 'none';
  if (alpha < 1) { // ghost dissolve: a soft offset echo + main
    ctx.globalAlpha = alpha * (1 - alpha) * .9; ctx.filter = `blur(${(1 - alpha) * 8}px)`;
    ctx.drawImage(img, x - (1 - alpha) * 30, y + (1 - alpha) * 10, w, h);
    ctx.filter = 'none';
  }
  ctx.globalAlpha = alpha; ctx.drawImage(img, x, y - (h - img.height * z), w, h);
  ctx.restore();
}
// curtains in screen space
function curtainCurves(side, t, open) {
  const sway = Math.sin(t * 1.1) * 14, sway2 = Math.sin(t * 0.8 + 1) * 10;
  const curves = [];
  const n = 22;
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    const S0 = [lerp(-90, 600, u), -40];
    const C1 = [lerp(-90, 470, u) + sway * u, lerp(250, 120, u)];
    const C2 = [lerp(-90, 120, u) + sway2 * u, lerp(780, 560, u)];
    const E0 = [lerp(-90, -30, u), lerp(1250, 760, u)];
    curves.push([S0, C1, C2, E0]);
  }
  return curves.map(c => c.map(([x, y]) => {
    x = x - open * 760; y = y - open * 260;
    return side < 0 ? [x, y] : [W - x, y];
  }));
}
function bez(c, u) {
  const [a, b, d, e] = c, m = 1 - u;
  return [m * m * m * a[0] + 3 * m * m * u * b[0] + 3 * m * u * u * d[0] + u * u * u * e[0], m * m * m * a[1] + 3 * m * m * u * b[1] + 3 * m * u * u * d[1] + u * u * u * e[1]];
}
const curtC = mk(W / 2, H / 2), curtG = curtC.getContext('2d');
function drawCurtains(t, open, alpha) {
  if (alpha <= 0 || open >= 1) return;
  // drawn at half resolution then scaled up: gives the sheer fabric a soft edge cheaply
  const main = ctx;
  curtG.setTransform(.5, 0, 0, .5, 0, 0); curtG.clearRect(0, 0, W, H);
  const ctx2 = curtG;
  for (const side of [-1, 1]) {
    const cs = curtainCurves(side, t, open);
    const ctx = ctx2;
    ctx.save(); ctx.globalAlpha = alpha;
    for (let k = 0; k < cs.length - 1; k++) {
      const a = cs[k], b = cs[k + 1];
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) { const p = bez(a, i / 24); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
      for (let i = 24; i >= 0; i--) { const p = bez(b, i / 24); ctx.lineTo(p[0], p[1]); }
      ctx.closePath();
      const f = Math.pow(Math.sin(k * 1.37 + 0.6) * .5 + .5, 1.5);
      ctx.fillStyle = `rgba(255,255,252,${.38 + .3 * f})`;
      ctx.fill();
      if (k % 2 === 0) { ctx.strokeStyle = 'rgba(205,200,190,.25)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    }
    // inner hem highlight
    const e = cs[cs.length - 1];
    ctx.beginPath(); for (let i = 0; i <= 30; i++) { const p = bez(e, i / 30); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    // tie-back with small flowers
    const tb = bez(cs[Math.floor(cs.length * .55)], 1);
    ctx.save(); ctx.globalAlpha = alpha;
    const A = window.ASSETS, img = A.flor_tl, s = .42;
    ctx.translate(tb[0] + (side < 0 ? 40 : -40), tb[1] - 30); if (side > 0) ctx.scale(-1, 1);
    ctx.drawImage(img, -40, -60, img.width * s, img.height * s); ctx.restore();
  }
  main.drawImage(curtC, 0, 0, W, H);
}
function drawMist(x, y, scale, alpha, flip = false) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(L.mist, -L.mist.width * scale / 2, -L.mist.height * scale / 2, L.mist.width * scale, L.mist.height * scale);
  ctx.restore();
}
// particles
const SPARK = Array.from({ length: 46 }, (_, i) => { const R = rng(900 + i); return { x: R() * W, y: R() * H, sp: 10 + R() * 26, ph: R() * 6.28, r: 1.2 + R() * 2.4, f: .5 + R() * 1.5 }; });
const PETALS = Array.from({ length: 22 }, (_, i) => { const R = rng(1200 + i); return { x: R() * W, y: R() * H, sp: 50 + R() * 50, ph: R() * 6.28, r: 9 + R() * 8, rs: (R() - .5) * 2, c: R() < .7 ? '#EBA6A4' : '#F6E9E0' }; });
function drawSparkles(t, a) {
  if (a <= 0) return;
  ctx.save();
  for (const s of SPARK) {
    const y = ((s.y - t * s.sp) % H + H) % H, x = s.x + Math.sin(t * .6 + s.ph) * 18;
    const tw = Math.pow((Math.sin(t * s.f * 2 + s.ph) + 1) / 2, 3) * a;
    if (tw < .02) continue;
    const r = s.r * 3;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,250,232,${tw * .9})`); gr.addColorStop(.35, `rgba(232,200,130,${tw * .45})`); gr.addColorStop(1, 'rgba(232,200,130,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}
function drawPetals(t, a, t0) {
  if (a <= 0) return;
  ctx.save();
  for (const p of PETALS) {
    const tt = t - t0, y = ((p.y + tt * p.sp) % (H + 100)) - 50, x = p.x + Math.sin(tt * .9 + p.ph) * 40;
    ctx.save(); ctx.globalAlpha = a * .85; ctx.translate(x, y); ctx.rotate(tt * p.rs + p.ph); ctx.scale(1, .55 + .45 * Math.sin(tt * 2 + p.ph));
    ctx.fillStyle = p.c; ctx.beginPath(); petalPath(ctx, p.r * 1.6, p.r); ctx.fill();
    ctx.strokeStyle = 'rgba(190,120,120,.35)'; ctx.lineWidth = .8; ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}

// ---------- text scenes ----------
function sceneTitle(t) {
  const a = prog(t, 4.6, 5.6) * (1 - prog(t, 9.0, 9.7));
  if (a <= 0) return;
  glow(W / 2, 600, 420, 140, a * .7);
  fadeLine(C.titleArabic, FONT.arabic(58), W / 2, 590, prog(t, 4.6, 5.6), PAL.brown, { alpha: 1 - prog(t, 9.0, 9.7) });
  fadeLine(C.titleLatin, FONT.serifB(34), W / 2, 660, prog(t, 5.0, 6.0), PAL.brownD, { ls: 9, alpha: 1 - prog(t, 9.0, 9.7) });
}
function namesBlock(t, t0, out, yTop = 330) {
  const a = 1 - prog(t, out, out + .6);
  if (a <= 0 || t < t0) return;
  glow(W / 2, yTop + 140, 470, 260, Math.min(prog(t, t0 - .3, t0 + .5), a) * .75);
  writeOn(C.short1, 170, W / 2 - 90, yTop + 60, E.s(prog(t, t0, t0 + 1.1)), PAL.brown, a);
  fadeLine('&', FONT.script(96), W / 2 + 10, yTop + 150, prog(t, t0 + 1.0, t0 + 1.5), PAL.brown, { alpha: a });
  writeOn(C.short2, 170, W / 2 + 70, yTop + 270, E.s(prog(t, t0 + 1.3, t0 + 2.3)), PAL.brown, a);
}
function plaque(t, t0, out, y) {
  const p = prog(t, t0, t0 + .9), a = (1 - prog(t, out, out + .6));
  if (p <= 0 || a <= 0) return;
  const img = window.ASSETS.plaque, s = 1.12, e = E.o(p);
  ctx.save(); ctx.globalAlpha = e * a;
  ctx.drawImage(img, W / 2 - img.width * s / 2, y + (1 - e) * 40, img.width * s, img.height * s);
  ctx.restore();
}
function linesBlock(lines, t, t0, stagger, y0, lh, font, color, fadeOut, opt = {}) {
  const a = 1 - prog(t, fadeOut, fadeOut + .6);
  if (a <= 0) return;
  lines.forEach((ln, i) => { if (ln) fadeLine(ln, font, W / 2, y0 + i * lh, prog(t, t0 + i * stagger, t0 + i * stagger + .8), color, { ...opt, alpha: a }); });
}
function sceneSalam(t) {
  if (t < 17.4 || t > 23.6) return;
  const out = 22.5, a = 1 - prog(t, out, out + .6);
  glow(W / 2, 830, 520, 330, prog(t, 17.4, 18.2) * a * .85);
  fadeLine(C.salamArabic, FONT.arabic(74), W / 2, 640, prog(t, 17.7, 18.6), PAL.brown, { alpha: a });
  linesBlock(C.salam, t, 18.5, .38, 760, 58, FONT.serif(40), PAL.brownD, out);
}
function personScene(t, t0, out, n1, n2, of, parents, nameX, textX) {
  if (t < t0 - .2 || t > out + 1) return;
  const a = 1 - prog(t, out, out + .7);
  // name in the upper area
  glow(nameX, 300, 380, 190, prog(t, t0, t0 + .6) * a * .8);
  writeOn(n1, 128, nameX, 300, E.s(prog(t, t0 + .2, t0 + 1.4)), PAL.brown, a);
  writeOn(n2, 92, nameX, 410, E.s(prog(t, t0 + 1.2, t0 + 2.2)), PAL.brown, a);
  // mist bank with parents
  fadeLine(of, FONT.italic(44), textX, 1040, prog(t, t0 + 2.0, t0 + 2.8), PAL.brown, { alpha: a });
  parents.forEach((p, i) => fadeLine(p, p === '&' ? FONT.script(60) : FONT.serifB(44), textX, 1122 + i * 62, prog(t, t0 + 2.4 + i * .3, t0 + 3.2 + i * .3), PAL.brownD, { alpha: a }));
}
function sceneDetails(t) {
  if (t < 39.0 || t > 47.6) return;
  const out = 46.6, a = 1 - prog(t, out, out + .6);
  glow(W / 2, 850, 520, 380, prog(t, 39.0, 39.8) * a * .9);
  fadeLine(C.titleLatin, FONT.serifB(40), W / 2, 560, prog(t, 39.4, 40.2), PAL.brown, { ls: 10, alpha: a });
  // ornament
  ctx.save(); ctx.globalAlpha = prog(t, 39.6, 40.4) * a; ctx.strokeStyle = PAL.sageD; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W / 2 - 170, 600); ctx.lineTo(W / 2 - 20, 600); ctx.moveTo(W / 2 + 20, 600); ctx.lineTo(W / 2 + 170, 600); ctx.stroke();
  ctx.fillStyle = PAL.blushD; ctx.beginPath(); ctx.arc(W / 2, 600, 6, 0, 7); ctx.fill(); ctx.restore();
  let y = 690, i = 0;
  for (const d of C.details) {
    if (d.k === 'gap') { y += 40; continue; }
    const font = d.k === 'caps' ? FONT.serifB(50) : d.k === 'italic' ? FONT.italic(44) : FONT.serif(42);
    const p = prog(t, 40.0 + i * .42, 40.8 + i * .42);
    fadeLine(d.t, font, W / 2, y, p, d.k === 'italic' ? PAL.brown : PAL.brownD, { alpha: a, ls: d.k === 'caps' ? 6 : 0 });
    y += d.k === 'caps' ? 84 : 64; i++;
  }
}
function sceneDoa(t) {
  if (t < 47.0 || t > 54.4) return;
  const out = 53.2, a = 1 - prog(t, out, out + .6);
  glow(W / 2, 900, 540, 520, prog(t, 47.0, 47.8) * a * .9);
  fadeLine(C.bismillah, FONT.arabic(56), W / 2, 470, prog(t, 47.2, 48.0), PAL.brown, { alpha: a });
  linesBlock(C.doaA, t, 47.8, .35, 560, 50, FONT.serif(36), PAL.brownD, out);
  writeOn(C.doaNames, 96, W / 2, 700, E.s(prog(t, 48.5, 49.6)), PAL.brown, a);
  linesBlock(C.doaB, t, 49.4, .28, 800, 50, FONT.serif(36), PAL.brownD, out);
}
function sceneClosing(t) {
  if (t < 54.8) return;
  const a = 1;
  namesBlock(t, 55.0, 999, 150);
  glow(W / 2, 600, 430, 70, prog(t, 57.0, 57.8) * .8);
  linesBlock(C.closing, t, 57.2, .4, 590, 46, FONT.italic(36), PAL.brownD, 999);
}

// ---------- frame ----------
function vignette() {
  const gr = ctx.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .75);
  gr.addColorStop(0, 'rgba(120,90,60,0)'); gr.addColorStop(1, 'rgba(120,90,60,.16)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
}
window.renderFrame = function (t) {
  const cam = camAt(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, H);
  drawLayer(cam, L.bg);
  drawBulbs(cam, t);
  drawChandelier(cam, t);
  drawLayer(cam, L.stage);
  // couple appears with the curtain reveal and stays
  drawCouple(cam, t, E.s(prog(t, 10.0, 11.6)));
  drawLayer(cam, L.fg);

  // mist banks for close-ups
  const mB = prog(t, 24.0, 25.6) * (1 - prog(t, 30.4, 31.6));
  drawMist(lerp(-500, 470, E.o(prog(t, 24.0, 25.8))), 1160, 1.05, mB);
  const mG = prog(t, 31.6, 33.2) * (1 - prog(t, 37.4, 38.6));
  drawMist(lerp(W + 500, 610, E.o(prog(t, 31.6, 33.4))), 1160, 1.05, mG, true);

  // curtains: hang 0-9.4, draw open 9.4-11.2
  drawCurtains(t, E.io(prog(t, 9.4, 11.2)), 1);

  drawSparkles(t, .75);
  drawPetals(t, prog(t, 47.0, 48.5), 47);

  // text
  sceneTitle(t);
  namesBlock(t, 11.4, 15.6);
  plaque(t, 13.6, 15.6, 1400);
  sceneSalam(t);
  personScene(t, 25.0, 30.2, C.bride1, C.bride2, C.brideOf, C.brideParents, 430, 470);
  personScene(t, 32.6, 37.3, C.groom1, C.groom2, C.groomOf, C.groomParents, 640, 610);
  sceneDetails(t);
  sceneDoa(t);
  sceneClosing(t);
  plaque(t, 57.8, 999, 1425);

  // doors
  if (t < 4.4) {
    const p = E.io(prog(t, 2.5, 4.2)), push = 1 + 0.035 * E.s(prog(t, 0, 2.5)) + p * .08;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(push, push); ctx.translate(-W / 2, -H / 2);
    ctx.drawImage(L.doorL, -p * 640 - 20, 0);
    ctx.drawImage(L.doorR, W / 2 - 20 + p * 640, 0);
    // bow over the seam
    const bow = window.ASSETS.bow, bs = 1.5;
    ctx.globalAlpha = 1 - prog(t, 2.3, 2.9);
    ctx.drawImage(bow, W / 2 - bow.width * bs / 2, 40, bow.width * bs, bow.height * bs);
    ctx.restore();
    // light bloom through the gap
    const bl = Math.sin(Math.PI * prog(t, 2.5, 4.4));
    if (bl > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = bl * .32;
      const gr = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 800);
      gr.addColorStop(0, 'rgba(255,245,220,1)'); gr.addColorStop(1, 'rgba(255,245,220,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  }
  // overall fade in / out
  const fin = 1 - prog(t, 0, .6), fout = prog(t, 59.0, 60);
  if (fin > 0 || fout > 0) { ctx.fillStyle = rgba(PAL.paper, Math.max(fin, fout)); ctx.fillRect(0, 0, W, H); }
  vignette();
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = .07; ctx.drawImage(L.grain, 0, 0, W, H); ctx.restore();
  if (window.WATERMARK) {
    ctx.save(); ctx.font = '600 26px Cormorant'; ctx.letterSpacing = '6px'; ctx.fillStyle = 'rgba(122,82,54,.55)'; ctx.textAlign = 'right';
    ctx.fillText(window.WATERMARK, W - 30, H - 30); ctx.restore();
  }
};
window.DURATION = DUR;

window.INIT = (async () => {
  const names = ['couple', 'flor_tl', 'flor_bl', 'flor_br', 'bow', 'plaque'];
  window.ASSETS = {};
  for (const n of names) window.ASSETS[n] = await loadImg(`assets/${n}.png`);
  await Promise.all([FONT.script(40), FONT.serif(40), FONT.serifB(40), FONT.italic(40), FONT.arabic(40)].map(f => document.fonts.load(f, 'Aa اونداڠن')));
  buildBank(); buildBackground(); buildChandelier(); buildStage(); buildForeground(); buildMist(); buildGrain(); buildDoors();
  window.READY = true;
})();
})();
