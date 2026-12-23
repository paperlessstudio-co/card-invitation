// Composes mockup scenes (flat lay, editorial angle, detail) as HTML for Chromium.
import * as P from './props.mjs';
import * as O from './orn.mjs';
import { fontLinks } from './page.mjs';
import { shade, tintc, SURFACES } from './surfaces.mjs';
import { rng } from './rng.mjs';

export const SW = 1200, SH = 1500;

/** Pulls the key colours out of a colourway. */
export function palette(d, cw = 0) {
  const c = d.colourways[cw].c;
  const accent = c.acc || c.gold || c.g1 || c.accent || c.line || c.soft || c.ink;
  const dark = (c.paper || '#fff') < '#6';
  const env = {
    kraft: '#c7a47f', 'kraft-blush': '#ead3c8', 'ivory-gold': '#f3ecdf', 'paper-white': '#f5f3ee', sage: '#b8c2a7', black: '#222120',
    jewel: c.paper, champagne: '#eadcc4', blush: '#edd3cb', pastel: c.frame || c.a || (c.b && c.b[0]) || tintc(c.paper, .2), mocha: '#6e4f3e',
    green: '#2f5a43', sand: '#ddccb2',
  }[d.mockup.envelope] || '#efe6d8';
  return { c, accent, dark, env, ink: c.ink, paper: c.paper || '#fbf6ef' };
}

export function surfaceTint(d, pal) {
  const s = d.mockup.surface;
  if (s === 'velvet') return shade(pal.dark ? pal.paper : pal.accent, pal.dark ? .25 : .55);
  if (s === 'satin') return tintc(pal.accent, .45);
  if (s === 'paper-pastel') return tintc(pal.c.frame || pal.c.a || pal.accent, .55);
  return null;
}

const linerPattern = (d) => d.styles.includes('Islamic') ? 'geo' : d.styles.some((s) => ['Floral', 'Botanical', 'Romantic'].includes(s)) ? 'floral' : d.styles.some((s) => ['Playful', 'Pastel'].includes(s)) ? 'dots' : 'stripes';

const svgAt = (x, y, w, h, inner, { r = 0, s = 1, shadow = 'soft', z = 1, cls = '' } = {}) =>
  `<svg class="obj ${cls} sh-${shadow}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;z-index:${z};transform:rotate(${r}deg) scale(${s})" viewBox="${-w / 2} ${-h / 2} ${w} ${h}" width="${w}" height="${h}">${inner}</svg>`;

/** Builds one prop at a slot. Returns HTML. */
function prop(name, slot, pal, d, seed) {
  const R = rng(seed);
  const [x, y, rot] = slot;
  const a = pal.accent;
  switch (name) {
    case 'seal': return svgAt(x - 80, y - 80, 160, 160, P.seal({ r: 62, color: shade(a, .15), mark: d.name[0], seed }), { r: rot, z: 6 });
    case 'seal-dark': return svgAt(x - 80, y - 80, 160, 160, P.seal({ r: 62, color: '#3a3533', mark: d.name[0], seed }), { r: rot, z: 6 });
    case 'pearls': return svgAt(x - 170, y - 120, 340, 240, P.pearls({ n: 11, spread: 130, r: 10, seed }), { r: rot, shadow: 'none', z: 5 });
    case 'ribbon': return svgAt(x - 800, y - 200, 1600, 400, P.ribbon({ p0: [-800, -60], p1: [-50, 160], p2: [800, -10], w: 46, color: tintc(a, .35) }), { r: rot, z: 1, shadow: 'tiny' });
    case 'ribbon-dark': return svgAt(x - 800, y - 200, 1600, 400, P.ribbon({ p0: [-800, -60], p1: [-50, 160], p2: [800, -10], w: 46, color: shade(pal.dark ? pal.paper : a, .2) }), { r: rot, z: 1, shadow: 'tiny' });
    case 'babysbreath': return svgAt(x - 200, y - 200, 400, 400, `<g transform="translate(0,170) scale(1.9)">${O.babysBreath({ h: 170, color: '#fffaf2', stem: '#9aa287', seed, density: 1.1, dot: 3.6 })}</g>`, { r: rot, z: 5 });
    case 'olive': return svgAt(x - 230, y - 120, 460, 240, `<g transform="translate(-210,0)">${O.sprig({ len: 420, bend: -30, n: 14, kind: 'olive', colors: ['#7d8a62', '#94a07a', '#6a7752'], stem: '#4f5a3c', sw: 2.2, seed, leafScale: 1.5, berries: '#3f472e' })}</g>`, { r: rot, z: 5 });
    case 'driedflowers': return svgAt(x - 200, y - 200, 400, 400, `<g transform="translate(0,160)">${P.driedFlowers({ seed })}</g>`, { r: rot, z: 5 });
    case 'twine': return svgAt(x - 420, y - 60, 840, 120, `<g transform="translate(-400,0)">${P.twine({ len: 800, seed })}</g>`, { r: rot, z: 3 });
    case 'vellum': return `<div class="vellum" style="left:${x - 230}px;top:${y - 320}px;transform:rotate(${rot}deg)"></div>`;
    case 'clip': return svgAt(x - 40, y - 90, 80, 180, P.paperClip({ color: '#c7a466' }), { r: rot, z: 9 });
    case 'pen': return svgAt(x - 230, y - 40, 460, 80, `<g transform="translate(-210,0)">${P.pen({ color: pal.dark ? '#c9b48a' : '#1f1e1d', metal: '#c7a466', len: 420 })}</g>`, { r: rot, z: 7 });
    case 'ring': return svgAt(x - 60, y - 70, 120, 140, P.ringGold({ color: '#c9a35f' }), { r: rot, z: 7 });
    case 'candle': return svgAt(x - 130, y - 130, 260, 260, P.tealight({ r: 46 }), { r: rot, shadow: 'soft', z: 6 });
    case 'confetti': return svgAt(x - 220, y - 220, 440, 440, O.confetti({ w: 440, h: 440, n: 34, colors: [tintc(a, .3), a, '#ffffff', '#f1d38a'], seed }).replace(/<g/g, '<g') , { r: rot, shadow: 'tiny', z: 8, cls: 'shift' });
    case 'confetti-gold': return svgAt(x - 220, y - 220, 440, 440, O.confetti({ w: 440, h: 440, n: 34, colors: ['#d8b46c', '#f2dca4', '#b48e4a'], seed }), { r: rot, shadow: 'tiny', z: 8, cls: 'shift' });
    case 'tassel': return svgAt(x - 60, y - 150, 120, 380, P.tassel({ color: pal.c.gold || pal.c.g1 || '#c9a35f' }), { r: rot, z: 6 });
    case 'bow': return svgAt(x - 140, y - 110, 280, 220, P.satinBow({ color: tintc(a, .3), s: 2 }), { r: rot, z: 7 });
    case 'lemon': return svgAt(x - 160, y - 110, 320, 220, `${O.lemon({ s: 1.6 })}<g transform="translate(90,60)">${O.lemonSlice({ r: 40 })}</g>`, { r: rot, z: 6 });
    case 'ketupat': return svgAt(x - 90, y - 150, 180, 300, `<g transform="translate(0,40) rotate(180)">${O.ketupat({ s: 58 })}</g>`, { r: rot, z: 6 });
    case 'pelita': return svgAt(x - 90, y - 70, 180, 140, `<g transform="translate(0,30) scale(1.6)">${O.pelita({})}</g>`, { r: rot, z: 6 });
    case 'lantern': return svgAt(x - 80, y - 160, 160, 320, `<g transform="translate(0,-150) scale(1.3)">${O.lantern({ color: '#c9a35f', glow: '#f6d690', string: 20, line: 2.4 })}</g>`, { r: rot, z: 6 });
    case 'pine': return svgAt(x - 220, y - 80, 440, 160, `<g transform="translate(-200,0)">${O.pine({ len: 400, color: '#3e5a46', seed, n: 26, sw: 2 })}</g><g transform="translate(120,-10)">${O.bauble({ r: 22, color: '#a7473f', string: 0 })}</g>`, { r: rot, z: 6 });
    case 'key': return svgAt(x - 120, y - 40, 240, 80, `<g fill="#c7a466" stroke="#9b7b45" stroke-width="2"><circle cx="-70" cy="0" r="26"/><circle cx="-70" cy="0" r="10" fill="none"/><rect x="-46" y="-6" width="150" height="12" rx="3"/><rect x="74" y="6" width="10" height="20"/><rect x="92" y="6" width="10" height="14"/></g>`, { r: rot, z: 7 });
    case 'card': return svgAt(x - 150, y - 210, 300, 420, `<g transform="translate(-150,-210)">${P.detailCard({ paper: pal.dark ? pal.paper : tintc(pal.paper, .3), ink: pal.dark ? pal.c.ink : pal.ink, font: d.fonts[0] })}</g>`, { r: rot, z: 3 });
    default: return '';
  }
}

const css = (pal) => `
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${SW}px;height:${SH}px;overflow:hidden;background:#000}
.stage{position:absolute;inset:0;overflow:hidden}
.surface{position:absolute;inset:-40px;background-size:cover;background-position:center}
.obj{position:absolute;overflow:visible;transform-origin:center}
.sh-soft{filter:drop-shadow(1px 2px 1.5px rgba(30,20,10,.28)) drop-shadow(8px 14px 14px rgba(30,20,10,.2))}
.sh-tiny{filter:drop-shadow(1px 1.5px 1px rgba(30,20,10,.25))}
.sh-none{}
.cardwrap{position:absolute;transform-origin:center}
.cardwrap img{display:block;width:100%;height:100%;filter:drop-shadow(0 1px 1px rgba(20,14,8,.35)) drop-shadow(4px 8px 8px rgba(20,14,8,.22)) drop-shadow(22px 34px 36px rgba(20,14,8,.22))}
.cardwrap .sheen{position:absolute;inset:0;-webkit-mask-size:100% 100%;mask-size:100% 100%;background:linear-gradient(125deg,rgba(255,255,255,.16),rgba(255,255,255,0) 40%,rgba(0,0,0,.05) 100%);mix-blend-mode:soft-light}
.env{position:absolute}
.vellum{position:absolute;width:460px;height:640px;background:rgba(255,255,255,.32);backdrop-filter:blur(2.2px) brightness(1.06);border:1px solid rgba(255,255,255,.5);box-shadow:0 2px 6px rgba(0,0,0,.08);z-index:8}
.light{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 18% 8%,rgba(255,248,235,.42),rgba(255,248,235,0) 55%),radial-gradient(ellipse at 100% 100%,rgba(30,20,10,.32),rgba(30,20,10,0) 60%);mix-blend-mode:soft-light;z-index:20}
.vig{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 220px rgba(20,12,6,.28);z-index:21}
.leaves{position:absolute;inset:0;z-index:19;mix-blend-mode:multiply;opacity:.16;filter:blur(13px)}
.grain{position:absolute;inset:0;z-index:22;opacity:.5;mix-blend-mode:overlay;background:${O.grainURI({ op: .1, seed: 11 })}}
.dof{position:absolute;inset:0;z-index:23;pointer-events:none}
`;

function cardImg(src, { x, y, w, r = 0, z = 4, extra = '' }) {
  const h = w * 1.4;
  return `<div class="cardwrap" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:rotate(${r}deg);z-index:${z};${extra}"><img src="file://${src}"><div class="sheen" style="-webkit-mask-image:url(file://${src});mask-image:url(file://${src})"></div></div>`;
}

function envelopeHTML(pal, d, { x, y, w, h, r, open = true }) {
  const inner = P.envelope({ w, h, color: pal.env, liner: pal.accent, pattern: linerPattern(d), open, flapH: h * .6 });
  return `<svg class="obj sh-soft" style="left:${x}px;top:${y - h * .6}px;width:${w}px;height:${h * 1.6}px;transform:rotate(${r}deg);z-index:2" viewBox="0 ${-h * .6} ${w} ${h * 1.6}">${inner}</svg>`;
}

const natural = (s) => ['linen', 'linen-sage', 'travertine', 'plaster', 'wood', 'marble', 'batik', 'paper-pastel', 'concrete'].includes(s);

function wrap(inner, { surface, fonts, leaves = false, extraCss = '', stageStyle = '' }) {
  return `<!doctype html><html><head><meta charset="utf-8">${fontLinks([...fonts, 'Jost'])}<style>${css()}${extraCss}</style></head><body>
<div class="stage" style="${stageStyle}"><div class="surface" style="background-image:url(file://${surface})"></div>${inner}</div>
${leaves ? `<svg class="leaves" viewBox="0 0 ${SW} ${SH}" width="${SW}" height="${SH}">${P.leafShadow({ seed: 5 })}</svg>` : ''}
<div class="light"></div><div class="vig"></div><div class="grain"></div></body></html>`;
}

/** Mockup 01: top-down flat lay. */
export function flatLay(d, card, surface, cw = 0) {
  const pal = palette(d, cw);
  const props = d.mockup.props;
  const slots = [[985, 250, -18], [215, 1290, 12], [1010, 1240, 28], [190, 210, 0]];
  let html = envelopeHTML(pal, d, { x: 70, y: 380, w: 720, h: 520, r: -11 });
  html += cardImg(card, { x: 400, y: 330, w: 620, r: 3.5 });
  props.forEach((p, i) => { html += prop(p, p === 'ribbon' || p === 'ribbon-dark' ? [600, 1060, -28] : p === 'twine' ? [600, 1330, -6] : slots[i], pal, d, 30 + i); });
  return wrap(html, { surface, fonts: d.fonts, leaves: natural(d.mockup.surface) });
}

/** Mockup 02: editorial — the card stands on a tabletop against a wall, with a cast shadow. */
export function editorial(d, card, surface, cw = 0, wall = null) {
  const pal = palette(d, cw);
  const horizon = 1010;
  const wallTint = pal.dark ? shade(pal.paper, .1) : tintc(pal.accent, .78);
  const cw2 = 640, ch = cw2 * 1.4, cx = 330, cy = horizon + 90 - ch;
  const floorProps = d.mockup.props.filter((p) => !['vellum', 'ribbon', 'ribbon-dark', 'twine', 'card'].includes(p)).slice(0, 2);
  const fslots = [[960, 170, 18], [170, 230, -14]];
  let floor = envelopeHTML(pal, d, { x: 420, y: 120, w: 560, h: 400, r: -6, open: false });
  floorProps.forEach((p, i) => { floor += prop(p, fslots[i], pal, d, 60 + i); });
  if (d.mockup.props.some((p) => p.startsWith('ribbon'))) floor += prop(d.mockup.props.find((p) => p.startsWith('ribbon')), [620, 360, -4], pal, d, 3);
  const inner = `
  <div style="position:absolute;left:0;top:0;width:${SW}px;height:${horizon}px;background:${wallTint};z-index:0">
    <div style="position:absolute;inset:0;background-image:url(file://${wall || surface});background-size:cover;mix-blend-mode:multiply;opacity:${wall ? .55 : .25}"></div>
    <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(255,250,240,.35),rgba(0,0,0,.12))"></div>
  </div>
  <div style="position:absolute;left:-300px;top:${horizon - 2}px;width:${SW + 600}px;height:1300px;transform-origin:50% 0;transform:perspective(900px) rotateX(62deg);z-index:1;overflow:hidden">
    <div class="surface" style="inset:0;background-image:url(file://${surface});background-size:900px auto;background-repeat:repeat"></div>
    <div style="position:absolute;left:300px;top:0;width:${SW}px;height:1300px">${floor}</div>
  </div>
  <div style="position:absolute;left:0;top:${horizon - 40}px;width:${SW}px;height:120px;background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.10) 40%,rgba(0,0,0,0));z-index:2"></div>
  <img src="file://${card}" style="position:absolute;left:${cx + 120}px;top:${cy + 40}px;width:${cw2}px;height:${ch}px;filter:brightness(0) blur(18px);opacity:.32;transform:skewX(-18deg);transform-origin:50% 100%;z-index:3">
  <div style="position:absolute;left:${cx - 20}px;top:${cy + ch - 26}px;width:${cw2 + 80}px;height:50px;background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,.45),rgba(0,0,0,0) 70%);filter:blur(6px);z-index:4"></div>
  <div style="position:absolute;left:${cx}px;top:${cy}px;width:${cw2}px;height:${ch}px;transform:perspective(1800px) rotateY(-16deg) rotateX(4deg);transform-origin:50% 100%;z-index:5">
    ${cardImg(card, { x: 0, y: 0, w: cw2, z: 5 })}
  </div>`;
  const dof = `<div class="dof" style="backdrop-filter:blur(4px);-webkit-mask-image:linear-gradient(180deg,transparent 80%,#000 100%);mask-image:linear-gradient(180deg,transparent 80%,#000 100%)"></div>`;
  return wrap(inner + dof, { surface, fonts: d.fonts, leaves: !pal.dark });
}

/** Mockup 03: close-up detail with shallow focus. */
export function detail(d, card, surface, cw = 0) {
  const pal = palette(d, cw);
  const w = 1500;
  let html = envelopeHTML(pal, d, { x: -200, y: 1020, w: 900, h: 640, r: -8, open: false });
  html += cardImg(card, { x: -60, y: -380, w, r: -5, z: 4 });
  const p = d.mockup.props.find((x) => ['seal', 'seal-dark', 'pearls', 'ring', 'bow', 'tassel', 'clip', 'olive', 'babysbreath', 'driedflowers', 'ketupat', 'lemon', 'pine', 'key', 'pen', 'candle', 'lantern', 'pelita'].includes(x));
  if (p) html += prop(p, [1060, 1330, -10], pal, d, 77);
  const dof = `<div class="dof" style="backdrop-filter:blur(7px);-webkit-mask-image:radial-gradient(ellipse 62% 48% at 46% 44%,transparent 55%,#000 100%);mask-image:radial-gradient(ellipse 62% 48% at 46% 44%,transparent 55%,#000 100%)"></div>`;
  return wrap(html + dof, { surface, fonts: d.fonts, leaves: natural(d.mockup.surface) });
}
