/* Paperless Studio — page scaffolding + deterministic animation timeline */
(function () {
  const q = new URLSearchParams(location.search);
  const Studio = {
    mode: q.get('mode') || 'front',
    $(sel) { return document.querySelector(sel); },
    h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; },
    size(w, h) {
      document.documentElement.style.cssText = `width:${w}px;height:${h}px;margin:0;overflow:hidden;`;
      document.body.style.cssText = `width:${w}px;height:${h}px;margin:0;position:relative;overflow:hidden;`;
    },
    svg(w, h, inner, attrs = '') {
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${attrs}>${inner}</svg>`;
    },
  };

  /* ---------- easing ---------- */
  const E = {
    lin: t => t,
    out: t => 1 - Math.pow(1 - t, 3),
    in: t => t * t * t,
    inout: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    back: t => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    soft: t => 1 - Math.pow(1 - t, 2),
  };

  /* ---------- timeline ---------- */
  const DEF = { o: 1, x: 0, y: 0, s: 1, sx: 1, sy: 1, r: 0, b: 0, draw: 1, clipT: 0, clipB: 0, clipL: 0, clipR: 0, ls: null };
  const items = new Map(); // el -> {tweens:[], loops:[], base:{}}
  function rec(el) {
    if (typeof el === 'string') el = document.querySelector(el);
    if (!el) throw new Error('missing element');
    if (!items.has(el)) items.set(el, { tweens: [], loops: [], base: {} });
    return [el, items.get(el)];
  }
  const TL = {
    duration: 30,
    set(el, props) { const [, r] = rec(el); Object.assign(r.base, props); return TL; },
    add(el, start, dur, from, to, ease = 'out') {
      const [e, r] = rec(el);
      r.tweens.push({ start, dur, from, to: to || {}, ease: E[ease] || ease });
      r.tweens.sort((a, b) => a.start - b.start);
      return TL;
    },
    // fade/slide in then out
    show(el, tin, tout, from = { o: 0, y: 30 }, outTo = { o: 0, y: -20 }, din = 1.2, dout = 0.9) {
      const back = {}; Object.keys(from).forEach(k => back[k] = DEF[k]);
      TL.add(el, tin, din, from, back, 'out');
      if (tout != null) TL.add(el, tout, dout, back, outTo, 'inout');
      return TL;
    },
    loop(el, fn) { const [, r] = rec(el); r.loops.push(fn); return TL; },
    seek(t) {
      for (const [el, r] of items) {
        const st = Object.assign({}, DEF, r.base);
        // initial state = from of first tween for each prop
        const seen = new Set();
        for (const tw of r.tweens) for (const k in tw.from) if (!seen.has(k)) { seen.add(k); st[k] = tw.from[k]; }
        for (const tw of r.tweens) {
          if (t < tw.start) continue;
          const p = tw.dur <= 0 ? 1 : Math.min(1, (t - tw.start) / tw.dur);
          const e = tw.ease(p);
          const keys = new Set([...Object.keys(tw.from), ...Object.keys(tw.to)]);
          for (const k of keys) {
            const a = k in tw.from ? tw.from[k] : st[k];
            const b = k in tw.to ? tw.to[k] : (k in tw.from ? DEF[k] : st[k]);
            st[k] = a + (b - a) * e;
          }
        }
        for (const fn of r.loops) {
          const d = fn(t) || {};
          for (const k in d) {
            if (k === 's' || k === 'sx' || k === 'sy' || k === 'o') st[k] *= d[k]; else st[k] += d[k];
          }
        }
        apply(el, st);
      }
    },
  };
  function apply(el, st) {
    const s = el.style;
    s.opacity = Math.max(0, Math.min(1, st.o)).toFixed(4);
    s.transform = `translate(${st.x.toFixed(2)}px,${st.y.toFixed(2)}px) rotate(${st.r.toFixed(3)}deg) scale(${(st.s * st.sx).toFixed(4)},${(st.s * st.sy).toFixed(4)})`;
    s.filter = st.b > 0.05 ? `blur(${st.b.toFixed(2)}px)` : 'none';
    if (st.clipT || st.clipB || st.clipL || st.clipR) s.clipPath = `inset(${(st.clipT * 100).toFixed(2)}% ${(st.clipR * 100).toFixed(2)}% ${(st.clipB * 100).toFixed(2)}% ${(st.clipL * 100).toFixed(2)}%)`;
    else s.clipPath = 'none';
    if (el.__draw) el.__draw.forEach(p => p.style.strokeDashoffset = (1 - st.draw).toFixed(4));
    if (st.ls != null) s.letterSpacing = st.ls.toFixed(2) + 'px';
  }
  // prepare an element's paths for line-drawing animation (prop "draw" 0..1)
  TL.drawable = function (el) {
    if (typeof el === 'string') el = document.querySelector(el);
    const ps = [...el.querySelectorAll('path,circle,ellipse,line,polyline')];
    ps.forEach(p => { p.setAttribute('pathLength', '1'); p.style.strokeDasharray = '1 1'; });
    el.__draw = ps; return el;
  };
  // split text into letter spans for stagger
  TL.letters = function (el) {
    if (typeof el === 'string') el = document.querySelector(el);
    const txt = el.textContent; el.textContent = '';
    const spans = [];
    for (const ch of txt) {
      const sp = document.createElement('span');
      sp.textContent = ch; sp.style.display = 'inline-block'; if (ch === ' ') sp.style.width = '0.28em';
      el.appendChild(sp); spans.push(sp);
    }
    return spans;
  };
  // deterministic pseudo random
  TL.rnd = function (seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* ---------- particles (petals, glitter, dust) ---------- */
  TL.particles = function (container, n, opt) {
    const r = TL.rnd(opt.seed || 99);
    const W = opt.w, H = opt.h;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('div');
      el.className = 'pt';
      el.style.cssText = `position:absolute;left:0;top:0;will-change:transform,opacity;`;
      el.innerHTML = opt.html(i, r);
      container.appendChild(el);
      const x0 = r() * W, y0 = r() * H, sp = opt.speed * (0.6 + r() * 0.8), ph = r() * 100, amp = opt.sway * (0.5 + r());
      const rs = (r() - 0.5) * (opt.spin || 0), sc = opt.scale ? opt.scale[0] + r() * (opt.scale[1] - opt.scale[0]) : 1;
      const tw = opt.twinkle;
      const start = opt.start || 0, end = opt.end == null ? 1e9 : opt.end;
      TL.loop(el, (t) => {
        let y, x;
        if (opt.dir === 'up') { y = ((y0 - (t - start) * sp) % (H + 200) + H + 200) % (H + 200) - 100; }
        else if (opt.dir === 'none') { y = y0; }
        else { y = ((y0 + (t - start) * sp) % (H + 200)) - 100; }
        x = x0 + Math.sin((t + ph) * (opt.freq || 0.6)) * amp;
        let o = 1;
        if (tw) o = 0.15 + 0.85 * Math.pow(Math.max(0, Math.sin((t + ph) * tw)), 3);
        const fadeIn = Math.min(1, Math.max(0, (t - start) / 1.5));
        const fadeOut = Math.min(1, Math.max(0, (end - t) / 1.5));
        o *= fadeIn * fadeOut * (opt.opacity || 1);
        return { x, y, r: (t + ph) * rs, s: sc, o };
      });
    }
  };

  window.Studio = Studio; window.TL = TL; window.E = E;
  window.seek = (t) => TL.seek(t);
})();
