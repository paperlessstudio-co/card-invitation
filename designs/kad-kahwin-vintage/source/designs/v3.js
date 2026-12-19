// Video timeline — DESIGN 3 "Taman Orkid": arch window draws itself, orchids grow up from the garden bed, butterflies flutter in, details revealed inside the arch
window.V = (function () {
  const { tw, win, lerp, clamp } = E;
  let F, B, fx, blk, spark, els = {}, salamL = [], n1L = [], n2L = [], dateL = [], bfs = [];
  const DUR = 32;
  function init() {
    F = document.getElementById('F'); B = document.getElementById('B'); fx = document.getElementById('fx'); blk = document.getElementById('blk');
    blk.style.background = '#f7f0e4'; // opens and closes on soft ivory light
    ['f-tl', 'f-tr', 'f-crest', 'f-bg', 'f-arch', 'f-colL', 'f-colR', 'f-bed', 'f-bf1', 'f-bf2', 'f-salam', 'f-or1', 'f-n1', 'f-amp', 'f-n2', 'f-or2', 'f-day', 'f-date'].forEach((n) => (els[n] = $(F, n)));
    ['b-crest', 'b-bg', 'b-colL', 'b-colR', 'b-arch', 'b-bed', 'b-bf1', 'b-bf2', 'b-h', 'b-or1', 'b-w', 'b-bride', 'b-with', 'b-groom', 'b-or2', 'b-card1', 'b-card2', 'b-card3', 'b-card4', 'b-ct'].forEach((n) => (els[n] = $(B, n)));
    salamL = E.letters(els['f-salam']); n1L = E.letters(els['f-n1']); n2L = E.letters(els['f-n2']); dateL = E.letters(els['f-date']);
    // keep gradient-less script colour on letter spans (inherits), nothing else needed
    els.fa = { fill: els['f-arch'].querySelector('.arch-fill'), l1: els['f-arch'].querySelector('.arch-l1'), l2: els['f-arch'].querySelector('.arch-l2'), tex: els['f-arch'].querySelector('div') };
    els.ba = { fill: els['b-arch'].querySelector('.arch-fill'), l1: els['b-arch'].querySelector('.arch-l1'), l2: els['b-arch'].querySelector('.arch-l2') };
    [els.fa.l1, els.fa.l2, els.ba.l1, els.ba.l2].forEach((p) => (p.style.strokeDasharray = '1000 1000'));
    bfs = ['f-bf1', 'f-bf2', 'b-bf1', 'b-bf2'].map((n) => {
      const svg = els[n]; const r = svg.querySelector('.bf-r');
      return { svg, r, base: r.getAttribute('transform'), wl: svg.querySelector('.wl'), wr: svg.querySelector('.wr') };
    });
    spark = E.particles(fx, 34, 55, 'spark');
  }
  function letterRise(L, t, a, step, dur, d = 40) {
    L.forEach((s, i) => { const k = tw(t, a + i * step, a + i * step + dur, 'out'); s.style.opacity = k; s.style.transform = `translateY(${(1 - k) * d}px)`; s.style.filter = k < 0.98 ? `blur(${(1 - k) * 6}px)` : ''; });
  }
  function flap(b, t, speed, ph) {
    const k = 0.35 + 0.65 * Math.abs(Math.cos(t * speed + ph));
    b.wl.setAttribute('transform', `scale(${k},1)`); b.wr.setAttribute('transform', `scale(${-k},1)`);
  }
  // butterfly path: enters from (x0,y0), settles near home with a hover; leaves toward (x2,y2)
  function fly(b, t, tIn, tOut, x0, y0, x2, y2, ph) {
    const ki = tw(t, tIn, tIn + 2.4, 'out'), ko = tw(t, tOut, tOut + 2.2, 'in');
    const hx = Math.sin(t * 0.9 + ph) * 14, hy = Math.sin(t * 1.3 + ph) * 10;
    const x = lerp(x0, 0, ki) + lerp(0, x2, ko) + hx * ki, y = lerp(y0, 0, ki) + Math.sin(ki * Math.PI) * -60 + lerp(0, y2, ko) + hy * ki;
    b.svg.style.transform = `translate(${x}px,${y}px)`;
    b.svg.style.opacity = Math.min(tw(t, tIn, tIn + 0.5), 1 - tw(t, tOut + 1.6, tOut + 2.2));
    flap(b, t, ki < 1 || ko > 0 ? 10 : 5, ph);
  }
  // soft feathered reveal: visible part grows from the far end toward `dir`
  function growMask(el, k, dir) {
    const a = lerp(-2, 122, k); // edge position in % from the root end
    const m = k >= 1 ? 'none' : `linear-gradient(to ${dir}, #000 ${a - 20}%, transparent ${a}%)`;
    el.style.webkitMaskImage = m; el.style.maskImage = m;
  }
  function slideIn(el, t, a, b) { const k = tw(t, a, b, 'out'); SET(el, { o: tw(t, a, a + 0.5), tx: (1 - k) * 140 }); }
  function fadeUp(el, t, a, b, d = 24) { const k = tw(t, a, b); SET(el, { o: k, ty: (1 - k) * d }); }
  function seek(t) {
    blk.style.opacity = 1 - tw(t, 0, 1.5, 'io') + tw(t, 30.8, 32, 'io');
    // ---------- FRONT ----------
    SET(els['f-bg'], { s: lerp(1.06, 1, tw(t, 0, 12, 'out')) });
    els.fa.fill.style.opacity = tw(t, 0.5, 1.6, 'io'); els.fa.tex.style.opacity = 0.07 * tw(t, 0.5, 1.6);
    els.fa.l1.style.strokeDashoffset = 1000 * (1 - tw(t, 0.8, 3.0, 'io'));
    els.fa.l2.style.strokeDashoffset = 1000 * (1 - tw(t, 1.1, 3.3, 'io'));
    SET(els['f-arch'], { s: lerp(0.96, 1, tw(t, 0.5, 2.2, 'out')) });
    // garden bed rises, orchid columns grow upward from it, then sway gently
    SET(els['f-bed'], { ty: lerp(300, 0, tw(t, 1.4, 2.8, 'back')), o: tw(t, 1.4, 1.9) });
    const gL = tw(t, 2.0, 4.4, 'io'), gR = tw(t, 2.3, 4.7, 'io');
    growMask(els['f-colL'], gL, 'top'); growMask(els['f-colR'], gR, 'top');
    SET(els['f-colL'], { o: tw(t, 2.0, 2.3), r: Math.sin(t * 0.7) * 1.1, sy: lerp(0.9, 1, gL) });
    SET(els['f-colR'], { o: tw(t, 2.3, 2.6), r: -Math.sin(t * 0.7 + 0.8) * 1.1, sy: lerp(0.9, 1, gR) });
    // top corner sprays and the arch crest bloom in
    const kt = tw(t, 2.6, 4.2, 'back'), kt2 = tw(t, 2.8, 4.4, 'back');
    SET(els['f-tl'], { o: tw(t, 2.6, 3.2), s: lerp(0.6, 1, kt), r: Math.sin(t * 0.6) * 1.0 });
    SET(els['f-tr'], { o: tw(t, 2.8, 3.4), s: lerp(0.6, 1, kt2), r: -Math.sin(t * 0.6 + 0.5) * 1.0 });
    const kc = tw(t, 3.3, 4.6, 'back');
    SET(els['f-crest'], { o: tw(t, 3.3, 3.8), s: lerp(0.5, 1, kc), r: Math.sin(t * 0.8) * 0.8 });
    // butterflies
    fly(bfs[0], t, 3.4, 29.6, -520, 260, -700, -520, 0);
    fly(bfs[1], t, 4.0, 29.9, 520, 340, 640, -640, 1.7);
    // typography: per-letter rise
    letterRise(salamL, t, 4.4, 0.04, 0.6, 18);
    SET(els['f-or1'], { o: tw(t, 5.0, 5.4), sx: tw(t, 5.0, 5.8, 'io') });
    letterRise(n1L, t, 5.4, 0.13, 0.8, 50);
    const ka = tw(t, 6.4, 7.1, 'back'); SET(els['f-amp'], { o: tw(t, 6.4, 6.8), s: lerp(0.3, 1, ka) });
    letterRise(n2L, t, 6.8, 0.13, 0.8, 50);
    SET(els['f-or2'], { o: tw(t, 7.8, 8.2), sx: tw(t, 7.8, 8.6, 'io') });
    fadeUp(els['f-day'], t, 8.2, 8.9);
    letterRise(dateL, t, 8.5, 0.035, 0.5, 20);
    // ---------- transition: front text drifts up, columns part, back blooms in ----------
    const x1 = tw(t, 11.0, 12.6, 'io'), x2 = tw(t, 28.3, 29.8, 'io');
    const k = x1 - x2; // 0 front, 1 back
    F.style.opacity = 1 - clamp((k - 0.25) / 0.6);
    F.style.transform = `scale(${lerp(1, 1.06, k)})`;
    ['f-salam', 'f-or1', 'f-n1', 'f-amp', 'f-n2', 'f-or2', 'f-day', 'f-date'].forEach((n, i) => {
      const kk = clamp(k * 1.6 - i * 0.05);
      els[n].style.translate = `0 ${-kk * 90}px`;
    });
    els['f-colL'].style.translate = `${-k * 260}px 0`; els['f-colR'].style.translate = `${k * 260}px 0`;
    B.style.opacity = clamp(k / 0.12);
    B.style.transform = `scale(${lerp(1.05, 1, k)})`;
    // ---------- BACK ----------
    els.ba.l1.style.strokeDashoffset = 1000 * (1 - tw(t, 11.8, 13.8, 'io'));
    els.ba.l2.style.strokeDashoffset = 1000 * (1 - tw(t, 12.1, 14.1, 'io'));
    const hL = tw(t, 12.2, 14.2, 'io');
    growMask(els['b-colL'], hL, 'top'); growMask(els['b-colR'], hL, 'top');
    SET(els['b-colL'], { r: Math.sin(t * 0.7) * 0.9 }); SET(els['b-colR'], { r: -Math.sin(t * 0.7) * 0.9 });
    SET(els['b-bed'], { ty: lerp(240, 0, tw(t, 12.0, 13.4, 'back')) });
    fly(bfs[2], t, 13.0, 27.4, -300, -200, -400, -300, 0.6);
    fly(bfs[3], t, 13.3, 27.6, 300, -200, 400, -300, 2.2);
    SET(els['b-crest'], { o: tw(t, 12.8, 13.4), s: lerp(0.5, 1, tw(t, 12.8, 14.0, 'back')), r: Math.sin(t * 0.8) * 0.8 });
    fadeUp(els['b-h'], t, 13.0, 14.0, 30);
    SET(els['b-or1'], { o: tw(t, 13.8, 14.2), sx: tw(t, 13.8, 14.6, 'io') });
    fadeUp(els['b-w'], t, 14.3, 15.4, 30);
    fadeUp(els['b-bride'], t, 15.5, 16.5, 20);
    fadeUp(els['b-with'], t, 16.4, 16.9, 10);
    fadeUp(els['b-groom'], t, 16.8, 17.8, 20);
    SET(els['b-or2'], { o: tw(t, 17.8, 18.1), sx: tw(t, 17.8, 18.6, 'io') });
    slideIn(els['b-card1'], t, 18.2, 19.2); slideIn(els['b-card2'], t, 18.7, 19.7);
    slideIn(els['b-card3'], t, 19.2, 20.2); slideIn(els['b-card4'], t, 19.6, 20.6);
    fadeUp(els['b-ct'], t, 20.4, 21.3);
    // before returning to the front, the details fade away so texts never overlap
    const bo = 1 - tw(t, 27.6, 28.3, 'io');
    if (bo < 1) ['b-crest', 'b-h', 'b-or1', 'b-w', 'b-bride', 'b-with', 'b-groom', 'b-or2', 'b-card1', 'b-card2', 'b-card3', 'b-card4', 'b-ct'].forEach((n) => { els[n].style.opacity = (+els[n].style.opacity || 0) * bo; });
    // ---------- FX ----------
    spark(t, 0.7 * tw(t, 3, 4.5) * (1 - tw(t, 30.6, 31.6)));
  }
  return { init, seek, DUR };
})();
