// Animated preview scenes. Every scene is plain CSS keyframe animation; the renderer pauses
// all animations and seeks them frame by frame, so output is deterministic and smooth.
import { page, fontLinks } from './page.mjs';
import * as P from './props.mjs';
import * as O from './orn.mjs';
import { palette } from './scene.mjs';
import { shade, tintc } from './surfaces.mjs';
import { rng } from './rng.mjs';

export const VW = 720, VH = 900, DUR = 7;

const base = `
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${VW}px;height:${VH}px;overflow:hidden;background:#111}
.v{position:absolute;inset:0;overflow:hidden}
.bg{position:absolute;inset:-80px;background-size:cover;background-position:center}
.cam{position:absolute;inset:0;transform-origin:50% 50%}
.card{position:absolute}
.card img{display:block;width:100%;height:100%;filter:drop-shadow(0 1px 1px rgba(20,14,8,.35)) drop-shadow(3px 6px 6px rgba(20,14,8,.2)) drop-shadow(14px 22px 24px rgba(20,14,8,.22))}
.light{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 15% 5%,rgba(255,248,235,.4),rgba(255,248,235,0) 55%),radial-gradient(ellipse at 100% 100%,rgba(30,20,10,.3),rgba(30,20,10,0) 60%);mix-blend-mode:soft-light;z-index:50}
.vig{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 160px rgba(20,12,6,.3);z-index:51}
.fade{position:absolute;inset:0;z-index:60;pointer-events:none}
.leaves{position:absolute;left:-200px;top:-200px;width:${VW + 400}px;height:${VH + 400}px;z-index:40;mix-blend-mode:multiply;opacity:.11;filter:blur(10px)}
@keyframes fadeIn{from{opacity:1}to{opacity:0}}
@keyframes fadeOut{from{opacity:0}to{opacity:1}}
`;

const A = (name, dur, delay, ease = 'cubic-bezier(.45,.05,.25,1)') => `animation:${name} ${dur}s ${ease} ${delay}s both;`;
const imgCard = (src, w, extra = '') => `<img src="file://${src}" style="width:${w}px;height:${w * 1.4}px;${extra}">`;
const fadeLayer = (color, out = false) => `<div class="fade" style="background:${color};${out ? A('fadeOut', .6, DUR - .6, 'ease-in') : A('fadeIn', .9, 0, 'ease-out')}"></div>`;
const leaves = (anim = true) => `<svg class="leaves" viewBox="0 0 ${VW + 400} ${VH + 400}" style="${anim ? A('sway', DUR, 0, 'ease-in-out') : ''}">${P.leafShadow({ seed: 5 }).replace(/translate\(([\d.]+),/g, (m, x) => `translate(${x * .55},`)}</svg>`;

function wrap(body, { fonts = [], css = '', paperColor = '#f4efe6' }) {
  return `<!doctype html><html><head><meta charset="utf-8">${fontLinks([...fonts, 'Jost'])}<style>${base}
@keyframes sway{0%{transform:translate(0,0) rotate(0)}50%{transform:translate(26px,14px) rotate(1.2deg)}100%{transform:translate(6px,30px) rotate(-.6deg)}}
${css}</style></head><body><svg width="0" height="0" style="position:absolute"><defs>${O.defs()}</defs></svg><div class="v">${body}</div>${fadeLayer(paperColor)}${fadeLayer(paperColor, true)}<div class="light"></div><div class="vig"></div></body></html>`;
}

/* ---------------------------------------------------------------- envelope */
function envelopeScene(d, card, surface) {
  const pal = palette(d);
  const ew = 420, eh = 588, cw = 380, ex = (VW - ew) / 2, ey = 280;
  const liner = P.envelope({ w: ew, h: 10, color: pal.env, liner: pal.accent, pattern: 'floral', open: false });
  const lp = `<pattern id="lnr" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="scale(1.5) rotate(20)"><rect width="20" height="20" fill="${pal.accent}"/><g transform="translate(10,10)">${O.blossom({ r: 6, color: tintc(pal.accent, .6), center: tintc(pal.accent, .2) })}</g></pattern>`;
  const envD = shade(pal.env, .08), envL = tintc(pal.env, .25);
  const fh = ew * .5;
  const css = `
  .cam{${A('camE', DUR, 0, 'ease-in-out')}}
  @keyframes camE{0%{transform:scale(1.12) translateY(-40px)}25%{transform:scale(1) translateY(30px)}55%{transform:scale(.94) translateY(60px)}100%{transform:scale(1.06) translateY(0)}}
  .env{position:absolute;left:${ex}px;top:${ey}px;width:${ew}px;height:${eh}px}
  .eo{${A('envOut', 1.1, 3.9, 'cubic-bezier(.6,0,.4,1)')}}
  @keyframes envOut{from{transform:translateY(0)}to{transform:translateY(${VH}px) rotate(6deg)}}
  .back{position:absolute;inset:0;z-index:1;background:${envD};border-radius:3px;filter:drop-shadow(10px 18px 18px rgba(20,14,8,.28))}
  .pocket{position:absolute;inset:0;z-index:5}
  .flap{position:absolute;left:0;top:0;width:${ew}px;height:${fh}px;transform-origin:50% 0;transform-style:preserve-3d;z-index:6;${A('flap', 1.1, 1.35, 'cubic-bezier(.5,0,.3,1)')}}
  .flap svg{position:absolute;inset:0;backface-visibility:hidden}
  .flap .in{transform:rotateX(180deg)}
  @keyframes flap{0%{transform:perspective(1400px) rotateX(0);z-index:6}49%{z-index:6}50%{z-index:1}100%{transform:perspective(1400px) rotateX(180deg);z-index:1}}
  .seal{position:absolute;left:${ew / 2 - 46}px;top:${fh - 60}px;width:92px;height:92px;z-index:7;${A('sealOff', .7, .8, 'cubic-bezier(.6,0,.4,1)')}}
  @keyframes sealOff{0%{transform:scale(1);opacity:1}35%{transform:scale(1.12);opacity:1}100%{transform:scale(.4) translateY(-60px);opacity:0}}
  .env .card{left:${(ew - cw) / 2}px;top:18px;width:${cw}px;height:${cw * 1.4}px;z-index:3;${A('cardOut', 3.2, 2.3, 'cubic-bezier(.55,0,.25,1)')}}
  @keyframes cardOut{0%{transform:translateY(0);z-index:3}45%{transform:translateY(-${cw * 1.4 * .72}px);z-index:3}46%{z-index:20}100%{transform:translateY(-${ey + 18 - (VH - cw * 1.4) / 2}px) scale(1.24);z-index:20}}`;
  const body = `<div class="cam"><div class="bg" style="background-image:url(file://${surface})"></div>
   <div class="env"><div class="back eo"></div><div class="card">${imgCard(card, cw)}</div>
     <svg class="pocket eo" viewBox="0 0 ${ew} ${eh}"><defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${envL}"/><stop offset="1" stop-color="${shade(pal.env, .06)}"/></linearGradient></defs>
       <path d="M0,0 L${ew / 2},${eh * .42} L${ew},0 L${ew},${eh} L0,${eh}Z" fill="url(#pg)"/><path d="M0,${eh} L${ew * .5},${eh * .5} L${ew},${eh}" fill="none" stroke="${envD}" stroke-width="1.4" opacity=".7"/><path d="M0,0 L${ew / 2},${eh * .42} L${ew},0" fill="none" stroke="${envD}" stroke-width="1.2"/></svg>
     <div class="eo" style="position:absolute;inset:0;z-index:6;pointer-events:none"><div class="flap"><svg class="out" viewBox="0 0 ${ew} ${fh}"><path d="M0,0 L${ew},0 L${ew / 2},${fh}Z" fill="${pal.env}" stroke="${envD}" stroke-width="1.2"/></svg>
       <svg class="in" viewBox="0 0 ${ew} ${fh}"><defs>${lp}</defs><path d="M0,0 L${ew},0 L${ew / 2},${fh}Z" fill="${pal.env}"/><path d="M12,0 L${ew - 12},0 L${ew / 2},${fh - 14}Z" fill="url(#lnr)"/></svg></div></div>
     <svg class="seal" viewBox="-46 -46 92 92" style="filter:drop-shadow(2px 4px 4px rgba(0,0,0,.35))">${P.seal({ r: 40, color: shade(pal.accent, .15), mark: d.name[0] })}</svg>
   </div></div>${leaves()}`;
  return wrap(body, { fonts: d.fonts, css, paperColor: tintc(pal.env, .4) });
}

/* ------------------------------------------------------------------ reveal */
function revealScene(d, parts, surface) {
  const pal = palette(d);
  const s = 0.6, cw = 1000 * s, ch = 1400 * s;
  const maxL = 9;
  let layerCss = '';
  for (let l = 1; l <= 99; l++) {
    const delay = l === 99 ? 4.8 : 0.9 + (l - 1) * 0.55;
    if (l > maxL && l !== 99) continue;
    layerCss += `#card [data-l="${l}"]{${A('rv', 1.3, delay, 'cubic-bezier(.2,.7,.2,1)')}}\n`;
  }
  const css = `${parts.css}
  .stage{position:absolute;left:${(VW - cw) / 2}px;top:${(VH - ch) / 2}px;width:${cw}px;height:${ch}px;${A('push', DUR, 0, 'ease-in-out')}}
  @keyframes push{0%{transform:scale(.97)}100%{transform:scale(1.07)}}
  .stage>.card{position:absolute;left:0;top:0;transform:scale(${s});transform-origin:0 0;filter:drop-shadow(0 1px 1px rgba(20,14,8,.3)) drop-shadow(10px 20px 26px rgba(20,14,8,.25))}
  @keyframes rv{from{opacity:0;transform:translateY(16px);filter:blur(5px)}to{opacity:1;transform:none;filter:blur(0)}}
  ${layerCss}
  .abs{position:absolute}.fill{position:absolute;inset:0}.center{text-align:center}
  .sample{position:absolute;left:0;right:0;bottom:22px;text-align:center;font:500 11px/1 'Jost',sans-serif;letter-spacing:.42em;text-transform:uppercase;opacity:.55}
  svg{display:block;overflow:visible}`;
  const body = `<div class="bg" style="background-image:url(file://${surface});${A('bgDrift', DUR, 0, 'linear')}"></div>
  <style>@keyframes bgDrift{from{transform:translate(0,0)}to{transform:translate(-30px,-20px)}}</style>
  <div class="stage">${parts.card.replace('class="card"', 'class="card"')}</div>${leaves()}`;
  return wrap(body, { fonts: parts.fonts, css, paperColor: pal.paper });
}

/* --------------------------------------------------------------- cinematic */
function cinematicScene(d, card, surface) {
  const pal = palette(d);
  const cw = 470;
  const props = d.mockup.props.slice(0, 3);
  const R = rng(3);
  const slots = [[560, 120, -14], [120, 760, 10], [600, 790, 24]];
  let pr = '';
  props.forEach((p, i) => {
    const [x, y, r] = slots[i];
    let inner = '';
    if (p === 'seal' || p === 'seal-dark') inner = `<svg viewBox="-60 -60 120 120" width="120" height="120">${P.seal({ r: 48, color: p === 'seal' ? shade(pal.accent, .15) : '#3a3533', mark: d.name[0] })}</svg>`;
    else if (p === 'pearls') inner = `<svg viewBox="-150 -100 300 200" width="300" height="200">${P.pearls({ n: 10, spread: 110, r: 9 })}</svg>`;
    else if (p === 'olive') inner = `<svg viewBox="-200 -90 400 180" width="400" height="180"><g transform="translate(-190,0)">${O.sprig({ len: 380, bend: -30, n: 13, kind: 'olive', colors: ['#7d8a62', '#94a07a'], stem: '#4f5a3c', sw: 2, leafScale: 1.4, berries: '#3f472e', seed: 4 })}</g></svg>`;
    else if (p === 'driedflowers') inner = `<svg viewBox="-170 -260 340 300" width="340" height="300">${P.driedFlowers({ seed: 6 })}</svg>`;
    else if (p === 'candle') inner = `<svg viewBox="-120 -120 240 240" width="240" height="240">${P.tealight({ r: 40 })}</svg>`;
    else if (p === 'lemon') inner = `<svg viewBox="-110 -80 220 160" width="220" height="160">${O.lemon({ s: 1.3 })}</svg>`;
    else if (p === 'lantern') inner = `<svg viewBox="-70 -10 140 260" width="140" height="260">${O.lantern({ color: '#c9a35f', glow: '#f6d690', string: 20, line: 2.2 })}</svg>`;
    else if (p === 'pine') inner = `<svg viewBox="-200 -60 400 120" width="400" height="120"><g transform="translate(-190,0)">${O.pine({ len: 380, color: '#3e5a46', n: 24, sw: 2 })}</g></svg>`;
    else if (p === 'twine') inner = `<svg viewBox="-10 -40 620 80" width="620" height="80">${P.twine({ len: 600 })}</svg>`;
    else if (p.startsWith('ribbon')) inner = `<svg viewBox="-420 -120 840 240" width="840" height="240">${P.ribbon({ p0: [-420, -40], p1: [0, 120], p2: [420, -10], w: 36, color: p === 'ribbon' ? tintc(pal.accent, .35) : shade(pal.dark ? pal.paper : pal.accent, .2) })}</svg>`;
    else if (p === 'pen') inner = `<svg viewBox="-10 -30 440 60" width="440" height="60">${P.pen({ color: pal.dark ? '#c9b48a' : '#1f1e1d', metal: '#c7a466', len: 400 })}</svg>`;
    else inner = `<svg viewBox="-150 -150 300 300" width="300" height="300"><g transform="translate(0,120) scale(1.5)">${O.babysBreath({ h: 150, seed: 3 })}</g></svg>`;
    const depth = 1.25 + i * .15;
    pr += `<div style="position:absolute;left:${x - 60}px;top:${y - 60}px;transform:rotate(${r}deg);z-index:${p.startsWith('ribbon') || p === 'twine' ? 1 : 6};filter:drop-shadow(4px 8px 8px rgba(20,14,8,.25));${A(`par${i}`, DUR, 0, 'ease-in-out')}">${inner}</div>
     <style>@keyframes par${i}{from{translate:${-30 * depth}px ${-14 * depth}px}to{translate:${30 * depth}px ${18 * depth}px}}</style>`;
  });
  const css = `
  .cam{${A('cin', DUR, 0, 'ease-in-out')}}
  @keyframes cin{0%{transform:scale(1.32) translate(60px,70px) rotate(-2deg)}55%{transform:scale(1.12) translate(10px,10px) rotate(-.5deg)}100%{transform:scale(1.02) translate(0,0) rotate(0)}}
  .card{left:${(VW - cw) / 2}px;top:${(VH - cw * 1.4) / 2}px;width:${cw}px;height:${cw * 1.4}px;transform:rotate(2.5deg);z-index:4;${A('cardP', DUR, 0, 'ease-in-out')}}
  @keyframes cardP{from{translate:-10px -6px}to{translate:10px 6px}}`;
  const body = `<div class="cam"><div class="bg" style="background-image:url(file://${surface})"></div>
   <svg style="position:absolute;left:60px;top:150px;width:520px;height:520px;transform:rotate(-12deg);z-index:2;filter:drop-shadow(8px 14px 14px rgba(20,14,8,.22))" viewBox="0 -230 500 600">${P.envelope({ w: 500, h: 360, color: pal.env, liner: pal.accent, pattern: 'floral', open: true, flapH: 220 })}</svg>
   <div class="card">${imgCard(card, cw)}</div>${pr}</div>${leaves()}`;
  return wrap(body, { fonts: d.fonts, css, paperColor: pal.dark ? '#111' : '#f4efe6' });
}

/* -------------------------------------------------------------------- tilt */
function tiltScene(d, card, surface) {
  const pal = palette(d);
  const cw = 500, ch = cw * 1.4;
  const css = `
  .card{left:${(VW - cw) / 2}px;top:${(VH - ch) / 2}px;width:${cw}px;height:${ch}px;transform-style:preserve-3d;${A('tilt', DUR, 0, 'ease-in-out')}}
  @keyframes tilt{0%{transform:perspective(1300px) rotateY(-26deg) rotateX(8deg) scale(.92) translateX(-20px)}55%{transform:perspective(1300px) rotateY(10deg) rotateX(2deg) scale(1)}100%{transform:perspective(1300px) rotateY(0deg) rotateX(0) scale(1.08)}}
  .glint{position:absolute;inset:0;-webkit-mask-image:url(file://${card});mask-image:url(file://${card});-webkit-mask-size:100% 100%;mask-size:100% 100%;mix-blend-mode:screen;background:linear-gradient(110deg,rgba(255,255,255,0) 35%,rgba(255,244,220,.55) 48%,rgba(255,255,255,0) 60%);background-size:300% 100%;${A('glint', 2.6, 2.1, 'ease-in-out')}}
  @keyframes glint{from{background-position:120% 0}to{background-position:-20% 0}}
  .spot{position:absolute;left:50%;top:44%;width:900px;height:900px;margin:-450px 0 0 -450px;background:radial-gradient(circle,rgba(255,240,210,.22),rgba(255,240,210,0) 60%);mix-blend-mode:screen;${A('spot', DUR, 0, 'ease-in-out')}}
  @keyframes spot{from{transform:translate(-120px,-60px)}to{transform:translate(60px,30px)}}
  .shadow{position:absolute;left:${(VW - cw) / 2 + 30}px;top:${(VH - ch) / 2 + 40}px;width:${cw}px;height:${ch}px;background:rgba(0,0,0,.45);filter:blur(30px);${A('shd', DUR, 0, 'ease-in-out')}}
  @keyframes shd{0%{transform:translateX(40px) scale(.9)}100%{transform:translateX(10px) scale(1.02)}}`;
  const body = `<div class="bg" style="background-image:url(file://${surface});filter:brightness(.8)"></div><div class="spot"></div><div class="shadow"></div>
   <div class="card">${imgCard(card, cw)}<div class="glint"></div></div>`;
  return wrap(body, { fonts: d.fonts, css, paperColor: '#0e0d0c' });
}

/* ------------------------------------------------------------------ detail */
function detailScene(d, card, surface) {
  const pal = palette(d);
  const cw = 520, ch = cw * 1.4;
  const css = `
  .cam{${A('det', DUR, 0, 'cubic-bezier(.5,0,.25,1)')}}
  @keyframes det{0%{transform:scale(2.3) translateY(150px)}38%{transform:scale(2.1) translateY(20px)}62%{transform:scale(1.9) translateY(-110px)}100%{transform:scale(1) translateY(0)}}
  .card{left:${(VW - cw) / 2}px;top:${(VH - ch) / 2}px;width:${cw}px;height:${ch}px;transform:rotate(-1.5deg)}
  .dof{position:absolute;inset:0;z-index:30;backdrop-filter:blur(5px);-webkit-mask-image:radial-gradient(ellipse 60% 46% at 50% 50%,transparent 50%,#000 100%);mask-image:radial-gradient(ellipse 60% 46% at 50% 50%,transparent 50%,#000 100%);${A('dofOut', 2, 4.6)}}
  @keyframes dofOut{from{opacity:1}to{opacity:0}}`;
  const body = `<div class="cam"><div class="bg" style="background-image:url(file://${surface})"></div><div class="card">${imgCard(card, cw)}</div></div><div class="dof"></div>${leaves()}`;
  return wrap(body, { fonts: d.fonts, css, paperColor: pal.paper });
}

/* ----------------------------------------------------------------- playful */
function playfulScene(d, card, surface) {
  const pal = palette(d);
  const cw = 480, ch = cw * 1.4;
  const R = rng(d.code);
  const cols = [pal.accent, tintc(pal.accent, .5), '#ffffff', '#f2d27a', ...(pal.c.b || pal.c.conf || [])];
  let conf = '';
  for (let i = 0; i < 70; i++) {
    const x = R.range(0, VW), w = R.range(8, 16), h = R.range(5, 10), delay = R.range(1.2, 4.5), dur = R.range(2.6, 4.2), rot = R.range(-540, 540), drift = R.range(-80, 80);
    const shape = R() < .4 ? 'border-radius:50%;width:10px;height:10px' : `width:${w}px;height:${h}px;border-radius:2px`;
    conf += `<i style="position:absolute;left:${x}px;top:-30px;${shape};background:${R.pick(cols)};z-index:30;animation:fall${i % 6} ${dur}s linear ${delay}s both;--r:${rot}deg;--dx:${drift}px"></i>`;
  }
  let fall = '';
  for (let k = 0; k < 6; k++) fall += `@keyframes fall${k}{from{transform:translate(0,0) rotate(0)}to{transform:translate(var(--dx),${VH + 60}px) rotate(var(--r))}}`;
  const css = `${fall}
  .card{left:${(VW - cw) / 2}px;top:${(VH - ch) / 2}px;width:${cw}px;height:${ch}px;${A('pop', 1.5, .5, 'cubic-bezier(.3,1.5,.5,1)')}}
  @keyframes pop{0%{transform:scale(.4) rotate(-14deg) translateY(300px);opacity:0}60%{opacity:1}100%{transform:scale(1) rotate(2deg) translateY(0);opacity:1}}
  .card2{position:absolute;inset:0;${A('wig', 2.5, 2.2, 'ease-in-out')}}
  @keyframes wig{0%,100%{transform:rotate(0) scale(1)}30%{transform:rotate(-2deg) scale(1.02)}60%{transform:rotate(1.5deg) scale(1.03)}}
  .cam{${A('pc', DUR, 0, 'ease-in-out')}}
  @keyframes pc{0%{transform:scale(1.05)}100%{transform:scale(1.12)}}`;
  const body = `<div class="cam"><div class="bg" style="background-image:url(file://${surface})"></div><div class="card"><div class="card2">${imgCard(card, cw)}</div></div></div>${conf}`;
  return wrap(body, { fonts: d.fonts, css, paperColor: tintc(pal.accent, .7) });
}

/* -------------------------------------------------------------- structured */
function structuredScene(d, card, surface) {
  const pal = palette(d);
  const cw = 500, ch = cw * 1.4;
  const line = pal.dark ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.28)';
  let grid = '';
  for (let i = 0; i < 6; i++) grid += `<div style="position:absolute;left:${60 + i * 120}px;top:0;width:1px;height:${VH}px;background:${line};transform-origin:top;${A('gy', .9, .3 + i * .08)}"></div>`;
  for (let i = 0; i < 5; i++) grid += `<div style="position:absolute;top:${90 + i * 180}px;left:0;height:1px;width:${VW}px;background:${line};transform-origin:left;${A('gx', .9, .5 + i * .08)}"></div>`;
  const css = `
  @keyframes gy{from{transform:scaleY(0)}to{transform:scaleY(1)}} @keyframes gx{from{transform:scaleX(0)}to{transform:scaleX(1)}}
  .grid{position:absolute;inset:0;z-index:2;${A('gridOut', 1, 3.6)}} @keyframes gridOut{from{opacity:1}to{opacity:.25}}
  .card{left:${(VW - cw) / 2}px;top:${(VH - ch) / 2}px;width:${cw}px;height:${ch}px;z-index:5;${A('slide', 1.3, 1.3, 'cubic-bezier(.7,0,.2,1)')}}
  @keyframes slide{from{transform:translateX(${VW}px)}to{transform:translateX(0)}}
  .wipe{position:absolute;inset:0;${A('wipe', 1.4, 2.5, 'cubic-bezier(.7,0,.2,1)')}}
  @keyframes wipe{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0 0 0 0)}}
  .ghost{position:absolute;inset:0;background:${pal.paper};opacity:.96}
  .cam{${A('sc', DUR, 0, 'ease-in-out')}} @keyframes sc{0%{transform:scale(1)}55%{transform:scale(1)}100%{transform:scale(1.1)}}
  .bar{position:absolute;left:${(VW - cw) / 2}px;top:${(VH + ch) / 2 + 26}px;height:4px;width:${cw}px;background:${pal.accent};transform-origin:left;z-index:6;${A('gx', 1.1, 3.9, 'cubic-bezier(.7,0,.2,1)')}}`;
  const body = `<div class="cam"><div class="bg" style="background-image:url(file://${surface})"></div><div class="grid">${grid}</div>
   <div class="card"><img src="file://${card}" style="position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(14px 22px 24px rgba(0,0,0,.3))"><div class="ghost" style="${A('ghostOut', 1.4, 2.5, 'cubic-bezier(.7,0,.2,1)')}"></div></div><div class="bar"></div></div>
   <style>@keyframes ghostOut{from{clip-path:inset(0 0 0 0)}to{clip-path:inset(100% 0 0 0)}}</style>`;
  return wrap(body, { fonts: d.fonts, css, paperColor: pal.dark ? '#111' : '#efede8' });
}

export function videoHTML(d, { card, surface, parts }) {
  switch (d.video.style) {
    case 'envelope': return envelopeScene(d, card, surface);
    case 'reveal': return revealScene(d, parts, surface);
    case 'cinematic': return cinematicScene(d, card, surface);
    case 'tilt': return tiltScene(d, card, surface);
    case 'detail': return detailScene(d, card, surface);
    case 'playful': return playfulScene(d, card, surface);
    case 'structured': return structuredScene(d, card, surface);
    default: throw new Error('unknown video style ' + d.video.style);
  }
}
