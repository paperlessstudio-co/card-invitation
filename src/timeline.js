// The Champagne Royale — motion timeline. window.renderAt(t) poses every layer for time t (seconds).
const DUR = 41.6;
const SRC = {
  plate: ['../assets/florals_plate.png', 1], clean: ['../build/plaster_clean.jpg', 1],
  roses: ['../build/fg_roses_s.png', 1], cluster: ['../build/fg_cluster_s.png', 1], florals: ['../build/florals_small.jpg', 1],
};
['main_base', 'main_names', 'parents', 'details', 'doa', 'rsvp', 'thanks', 'envelope', 'seal', 'ribbon', 'intro_arch', 'intro_mono', 'intro_date', 'end_names']
  .forEach(n => SRC[n] = ['../build/layers/' + n + '.png', 2]);

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const E = x => -(Math.cos(Math.PI * clamp(x)) - 1) / 2;            // ease-in-out sine
const k = (t, a, b) => E((t - a) / (b - a));                          // eased progress of t in [a,b]
const mix = (a, b, p) => a + (b - a) * p;
const fadeIO = (t, a, b, c, d) => k(t, a, b) * (1 - k(t, c, d));    // in over [a,b], out over [c,d]

const stage = document.getElementById('stage');
function grp() { const g = document.createElement('div'); g.className = 'grp'; stage.appendChild(g); return g; }
function img(parent, key) {
  const [src, dpr] = SRC[key], el = new Image(); el.className = 'L'; el.src = src; el.dataset.dpr = dpr;
  parent.appendChild(el); return el;
}
function size(el) { const d = +el.dataset.dpr; return [el.naturalWidth / d, el.naturalHeight / d]; }
// place a layer by its centre
function P(el, cx, cy, s = 1, r = 0, o = 1, extra = {}) {
  const [w, h] = size(el);
  el.style.left = (cx - w / 2) + 'px'; el.style.top = (cy - h / 2) + 'px';
  el.style.width = w + 'px'; el.style.height = h + 'px';
  el.style.transform = `rotate(${r}deg) scale(${s})`;
  el.style.opacity = o;
  el.style.filter = extra.blur ? `blur(${extra.blur}px)` : '';
  if (extra.mask !== undefined) { el.style.webkitMaskImage = extra.mask; el.style.maskImage = extra.mask; }
}
function full(el, o = 1, dx = 0, dy = 0, s = 1) { // full-frame 1080x1920 layer
  el.style.left = '0px'; el.style.top = '0px'; el.style.width = '1080px'; el.style.height = '1920px';
  el.style.transform = `translate(${dx}px,${dy}px) scale(${s})`; el.style.opacity = o;
}
function cam(g, fx, fy, s, o = 1, blur = 0, clampToFrame = false) {
  if (clampToFrame && s >= 1) { fx = clamp(fx, 540 / s, 1080 - 540 / s); fy = clamp(fy, 960 / s, 1920 - 960 / s); }
  g.style.transform = `translate(${540 - fx * s}px,${960 - fy * s}px) scale(${s})`;
  g.style.opacity = o; g.style.display = o <= 0.001 ? 'none' : 'block';
  g.style.filter = blur > .05 ? `blur(${blur}px)` : '';
}
// champagne light sweep that follows a layer and is masked to its alpha
function sweepFor(parent, target) {
  const d = document.createElement('div'); d.className = 'sweep'; parent.appendChild(d);
  d.style.webkitMaskImage = `url(${target.src})`; d.style.maskImage = `url(${target.src})`; return d;
}
function S(sw, target, p, o = .9) { // p: 0..1 sweep position
  sw.style.left = target.style.left; sw.style.top = target.style.top; sw.style.width = target.style.width; sw.style.height = target.style.height;
  sw.style.transform = target.style.transform; sw.style.backgroundPosition = `${mix(100, 0, p)}% 0`;
  sw.style.opacity = (p <= 0 || p >= 1) ? 0 : o * Math.sin(Math.PI * p);
}
function frost(parent) { const d = document.createElement('div'); d.className = 'frost'; parent.appendChild(d); return d; }
function F(fr, cx, cy, w, h, o) { Object.assign(fr.style, { left: cx - w / 2 + 'px', top: cy - h / 2 + 'px', width: w + 'px', height: h + 'px', opacity: o, display: o < .01 ? 'none' : 'block' }); }
// soft "defocus dip" between text-heavy scenes: outgoing blurs and fades, incoming resolves out of blur
const dipOut = (t, a) => [1 - k(t, a, a + .7), 9 * k(t, a, a + .7)];
const dipIn = (t, a) => [k(t, a + .45, a + 1.25), 9 * (1 - k(t, a + .45, a + 1.25))];
const inkMask = p => `linear-gradient(90deg, #000 ${mix(-12, 100, p)}%, transparent ${mix(0, 112, p)}%)`;

// ---------- build scene graph ----------
// G1 intro
const g1 = grp(), g1bg = img(g1, 'clean'), iArch = img(g1, 'intro_arch'), iMono = img(g1, 'intro_mono'), iDate = img(g1, 'intro_date');
const sw1 = sweepFor(g1, iMono), sw1b = sweepFor(g1, iArch);
// G2 floral close-up glide (full-size photo)
const g2a = grp(), plate = img(g2a, 'plate');
// G3 main invitation + parents on the smaller floral backdrop
const g2 = grp(), florals = img(g2, 'florals'), mBase = img(g2, 'main_base'), mNames = img(g2, 'main_names'), par = img(g2, 'parents');
const sw2 = sweepFor(g2, mBase), fr2 = frost(g2), roses2 = img(g2, 'roses'), clus2 = img(g2, 'cluster');
// G4 collection
const g4 = grp(), g4bg = img(g4, 'clean'), rib4 = img(g4, 'ribbon'), env4 = img(g4, 'envelope'), seal4 = img(g4, 'seal'),
  det4 = img(g4, 'details'), rsvp4 = img(g4, 'rsvp'), thx4 = img(g4, 'thanks'), roses4 = img(g4, 'roses'), clus4 = img(g4, 'cluster');
const sw4 = sweepFor(g4, seal4);
// G5a macro on the invitation
const g5 = grp(), g5bg = img(g5, 'clean'), mBase5 = img(g5, 'main_base'), mNames5 = img(g5, 'main_names');
const sw5 = sweepFor(g5, mBase5);
// G5b readable details + doa
const g5b = grp(), g5bbg = img(g5b, 'clean'), det5 = img(g5b, 'details'), doa5 = img(g5b, 'doa'), fr5 = frost(g5b), roses5 = img(g5b, 'roses'), clus5 = img(g5b, 'cluster');
// G6 hero flat-lay
const g6 = grp(), g6bg = img(g6, 'clean'), rib6 = img(g6, 'ribbon'), env6 = img(g6, 'envelope'), seal6 = img(g6, 'seal'), det6 = img(g6, 'details'),
  m6 = img(g6, 'main_base'), mN6 = img(g6, 'main_names'), rsvp6 = img(g6, 'rsvp'), thx6 = img(g6, 'thanks'), roses6 = img(g6, 'roses'), clus6 = img(g6, 'cluster');
const sw6 = sweepFor(g6, m6);
// finishing: vignette, end title
const vign = document.createElement('div'); vign.id = 'vign'; stage.appendChild(vign);
const wash = document.createElement('div'); wash.id = 'wash'; stage.appendChild(wash);
const gEnd = grp(), eMono = img(gEnd, 'intro_mono'), eNames = img(gEnd, 'end_names'), eDate = img(gEnd, 'intro_date');

// ---------- the timeline ----------
window.renderAt = function (t) {
  // ---- S1 Luxury introduction 0–5.8
  const o1 = 1 - k(t, 4.6, 5.8);
  cam(g1, 540, 960, mix(1.0, 1.07, k(t, 0, 5.8)), o1);
  if (o1 > 0) {
    full(g1bg);
    const R = mix(-10, 150, k(t, 0.3, 2.8));
    P(iArch, 540, 960, 1, 0, k(t, 0.2, 1.0), { mask: `radial-gradient(circle at 50% 6%, #000 ${R}%, transparent ${R + 14}%)` });
    P(iMono, 540, 900, mix(1.1, 1.15, k(t, 1.6, 3.4)), 0, k(t, 1.6, 3.0), { blur: mix(6, 0, k(t, 1.6, 3.2)) });
    P(iDate, 540, 1330 + mix(14, 0, k(t, 2.8, 3.9)), 1.05, 0, k(t, 2.8, 3.9));
    S(sw1, iMono, clamp((t - 3.3) / 1.5)); S(sw1b, iArch, clamp((t - 3.5) / 1.8), .55);
  }
  // ---- S2 Floral reveal 4.6–11.4: slow glide down the cascade on the full-size photo
  const o2a = k(t, 4.6, 5.8) * (1 - k(t, 10.2, 11.4));
  { const p = k(t, 4.6, 11.4); cam(g2a, mix(760, 880, p), mix(250, 900, p), mix(2.15, 1.75, p), o2a, mix(3.5, 0, k(t, 4.6, 6.6)), true); }
  if (o2a > 0) full(plate);
  // ---- S3 Main invitation 10.2–22.2 (bigger card, smaller florals)
  const o2 = k(t, 10.2, 11.4) * dipOut(t, 21.0)[0];
  cam(g2, mix(540, 530, k(t, 10.2, 22.2)), mix(960, 945, k(t, 10.2, 22.2)), mix(1.06, 1.0, k(t, 10.2, 13.0)) + .035 * k(t, 13.0, 22.2), o2, dipOut(t, 21.0)[1], true);
  if (o2 > 0) {
    full(florals); full(roses2); full(clus2);
    const rise = mix(90, 0, k(t, 11.0, 13.0)), swap = k(t, 17.6, 17.9);
    const om = k(t, 11.0, 12.6) * (1 - swap);
    P(mBase, 510, 950 + rise, 1.38, 0, om);
    P(mNames, 510, 950 + rise, 1.38, 0, om * (t > 12.8 ? 1 : 0), { mask: inkMask(k(t, 12.8, 15.2)) });
    S(sw2, mBase, clamp((t - 15.2) / 1.7), .75);
    P(par, 520, 960, 1.55, 0, swap);
    F(fr2, 520, 960, 880, 1260, fadeIO(t, 17.1, 17.7, 17.9, 18.9));
  }
  // ---- S4 Stationery collection 21–28.8
  const o4 = dipIn(t, 21.0)[0] * dipOut(t, 27.8)[0];
  cam(g4, mix(540, 560, k(t, 21, 28.8)), mix(960, 940, k(t, 21, 28.8)), mix(1.0, 1.05, k(t, 21, 28.8)), o4, dipIn(t, 21.0)[1] + dipOut(t, 27.8)[1], true);
  if (o4 > 0) {
    const d = k(t, 21, 28.8); full(g4bg);
    const fl = k(t, 21.4, 23.0); full(roses4, fl, 0, -10 * d); full(clus4, fl, 0, 10 - 10 * d);
    const ein = k(t, 21.6, 23.0);
    P(env4, 470, 440 + mix(70, 0, ein) - 10 * d, 1.3, -3, ein);
    const sin = k(t, 23.0, 23.8); P(seal4, 470, 470 - 10 * d, mix(1.35, 1.12, sin), 0, sin);
    S(sw4, seal4, clamp((t - 24.0) / 1.2), .8);
    const rin = k(t, 23.6, 24.8); P(rsvp4, 800, 1090 + mix(80, 0, rin) - 18 * d, 1.15, 6, rin);
    const din = k(t, 24.4, 25.6); P(det4, 330, 1160 + mix(80, 0, din) - 24 * d, 1.05, -4, din);
    const tin = k(t, 25.2, 26.4); P(thx4, 770, 1620 + mix(80, 0, tin) - 30 * d, 1.15, 3, tin);
    const bin = k(t, 26.0, 27.4); P(rib4, mix(-700, 540, bin), 1400 - 20 * d, .95, -8, bin);
  }
  // ---- S5a Detail macro 27.8–31.6
  const o5 = dipIn(t, 27.8)[0] * dipOut(t, 30.8)[0];
  { const p = k(t, 27.8, 31.6); cam(g5, mix(540, 760, p), mix(880, 1330, p), mix(2.55, 2.15, p), o5, dipIn(t, 27.8)[1] + dipOut(t, 30.8)[1], true); }
  if (o5 > 0) { full(g5bg); P(mBase5, 540, 960, 1); P(mNames5, 540, 960, 1); S(sw5, mBase5, clamp((t - 28.4) / 2.0), .8); }
  // ---- S5b Details card, then doa (vellum unveils) 30.8–37.4
  const o5b = dipIn(t, 30.8)[0] * dipOut(t, 36.6)[0];
  cam(g5b, 540, 960, mix(1.0, 1.035, k(t, 30.8, 37.4)), o5b, dipIn(t, 30.8)[1] + dipOut(t, 36.6)[1], true);
  if (o5b > 0) {
    full(g5bbg); full(roses5, 1, 30, -90); full(clus5, 1, -30, 120);
    const sw = k(t, 34.0, 34.3);
    P(det5, 540, 950, 1.58, 0, 1 - sw); P(doa5, 540, 950, 1.55, 0, sw);
    F(fr5, 540, 950, 820, 1260, Math.max(1 - k(t, 31.4, 32.4), fadeIO(t, 33.5, 34.0, 34.3, 35.2)));
  }
  // ---- S6 Final hero flat-lay 36.6–41.6
  const o6 = dipIn(t, 36.6)[0];
  const p6 = k(t, 36.6, 41.6);
  cam(g6, 540, 960, mix(1.08, 1.0, p6), o6, dipIn(t, 36.6)[1], true);
  if (o6 > 0) {
    full(g6bg); full(roses6, 1, 0, -20 + 12 * p6); full(clus6, 1, 0, 20 - 12 * p6);
    P(rib6, 540, 1440 - 10 * p6, .95, -12);
    P(env6, 290, 330 - 14 * p6, .95, -6); P(seal6, 290, 330 - 14 * p6 + 28, .95, 0);
    P(det6, 235, 1130 - 20 * p6, .82, -7);
    P(m6, 600, 910 - 8 * p6, 1.08, 2); P(mN6, 600, 910 - 8 * p6, 1.08, 2);
    P(rsvp6, 880, 1380 - 26 * p6, .9, 8); P(thx6, 760, 1700 - 30 * p6, .95, -3);
    S(sw6, m6, clamp((t - 37.6) / 1.8), .7);
  }
  // ---- End title 39.4–41.6
  const we = k(t, 39.3, 40.5);
  wash.style.opacity = we * .9;
  vign.style.opacity = 1 - we * .6;
  cam(gEnd, 540, 960, mix(1.03, 1.0, k(t, 39.3, 41.6)), we);
  if (we > 0) {
    P(eMono, 540, 600, .8, 0, k(t, 39.6, 40.6));
    P(eNames, 540, 960, 1.05, 0, k(t, 39.8, 40.9), { mask: inkMask(k(t, 39.8, 41.0)) });
    P(eDate, 540, 1250, 1.15, 0, k(t, 40.3, 41.2));
  }
};
window.ready = Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = r; i.onerror = r; })));
window.DUR = DUR;
