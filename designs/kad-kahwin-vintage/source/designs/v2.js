// Video timeline — DESIGN 2 "Taman Senja": candle-lit chandelier and pillars draw themselves, garland drops in, then a vertical scroll down to the details
window.V = (function () {
  const { tw, win, lerp, clamp } = E;
  let F, B, fx, blk, spark, petals, els = {}, drawF = [], drawB = [], glow;
  const DUR = 32;
  function prepDraw(svg) { // stroke-draw setup for every geometry element
    const out = [];
    svg.querySelectorAll('path,ellipse,circle,rect,line,polyline').forEach((g) => {
      if (g.closest('.d2-glow')) return;
      let L = 0; try { L = g.getTotalLength(); } catch (e) { }
      if (!L) return;
      g.style.strokeDasharray = `${L} ${L}`; out.push({ g, L });
    });
    return out;
  }
  function setDraw(list, k) { for (const { g, L } of list) g.style.strokeDashoffset = L * (1 - k); }
  function init() {
    F = document.getElementById('F'); B = document.getElementById('B'); fx = document.getElementById('fx'); blk = document.getElementById('blk');
    ['f-bg', 'f-pil', 'f-ch', 'f-sideL', 'f-sideR', 'f-top', 'f-cL', 'f-cR', 'f-salam', 'f-n1', 'f-amp', 'f-n2', 'f-dv', 'f-day', 'f-date'].forEach((n) => (els[n] = $(F, n)));
    ['b-bg', 'b-pil', 'b-top', 'b-cL', 'b-cR', 'b-h', 'b-dv1', 'b-w', 'b-bride', 'b-with', 'b-groom', 'b-dv2', 'b-info', 'b-dv3', 'b-prog', 'b-ct', 'b-qr'].forEach((n) => (els[n] = $(B, n)));
    drawF = prepDraw(els['f-pil']).concat(prepDraw(els['f-ch']));
    drawB = prepDraw(els['b-pil']);
    glow = F.querySelector('.d2-glow');
    els.cols = [...els['b-info'].children];
    spark = E.particles(fx, 60, 33, 'spark');
    petals = E.particles(fx, 12, 44, 'petal', ['#6e1a26', '#c9772c', '#9c2a33', '#e0a24c']);
  }
  function blurIn(el, t, a, b, s0 = 1.12, blur = 14) {
    const k = tw(t, a, b, 'out');
    SET(el, { o: k, s: lerp(s0, 1, k), blur: (1 - k) * blur });
  }
  function fadeUp(el, t, a, b, d = 26) { const k = tw(t, a, b); SET(el, { o: k, ty: (1 - k) * d }); }
  function seek(t) {
    blk.style.opacity = 1 - tw(t, 0, 1.6, 'io') + tw(t, 30.8, 32, 'io');
    // ---------- FRONT ----------
    SET(els['f-bg'], { s: lerp(1.08, 1.0, tw(t, 0, 10, 'out')) });
    setDraw(drawF, tw(t, 0.6, 3.6, 'io'));
    // candle glow ignites then flickers
    const flick = 0.82 + 0.1 * Math.sin(t * 9.1) + 0.08 * Math.sin(t * 13.7 + 1.3);
    glow.style.opacity = tw(t, 3.0, 4.0) * flick * 2.2;
    SET(els['f-ch'], { r: Math.sin(t * 0.9) * 0.6 });
    // garland drops from above with a soft bounce, then breathes
    const kt = tw(t, 1.8, 3.4, 'back');
    SET(els['f-top'], { ty: lerp(-560, 0, kt), o: tw(t, 1.8, 2.4), r: Math.sin(t * 0.7) * 0.5 });
    // side drops unfurl downward
    const ks = tw(t, 2.6, 4.2, 'out');
    els['f-sideL'].style.clipPath = `inset(0 0 ${(1 - ks) * 100}% 0)`;
    els['f-sideR'].style.clipPath = `inset(0 0 ${(1 - ks) * 100}% 0)`;
    SET(els['f-sideL'], { o: tw(t, 2.6, 3.0), r: Math.sin(t * 0.8) * 1.2 });
    SET(els['f-sideR'], { o: tw(t, 2.6, 3.0), r: -Math.sin(t * 0.8 + 0.6) * 1.2 });
    // bottom corners rise
    const kc = tw(t, 3.0, 4.4, 'back'), kc2 = tw(t, 3.2, 4.6, 'back');
    SET(els['f-cL'], { ty: lerp(420, 0, kc), o: tw(t, 3.0, 3.4), r: Math.sin(t * 0.75) * 0.8 });
    SET(els['f-cR'], { ty: lerp(420, 0, kc2), o: tw(t, 3.2, 3.6), r: -Math.sin(t * 0.75) * 0.8 });
    // typography: blur-in
    const ksl = tw(t, 4.4, 5.4);
    SET(els['f-salam'], { o: ksl, ty: (1 - ksl) * 16, blur: (1 - ksl) * 8 });
    blurIn(els['f-n1'], t, 5.2, 6.6);
    SET(els['f-amp'], { o: tw(t, 6.3, 6.9), r: lerp(-30, 0, tw(t, 6.3, 7.0, 'back')) });
    blurIn(els['f-n2'], t, 6.6, 8.0);
    SET(els['f-dv'], { o: tw(t, 7.8, 8.2), sx: tw(t, 7.8, 8.6, 'io') });
    fadeUp(els['f-day'], t, 8.1, 8.8); fadeUp(els['f-date'], t, 8.4, 9.2);
    // ---------- vertical scroll front -> back (and back again) ----------
    const go = tw(t, 11.0, 12.8, 'io'), ret = tw(t, 28.0, 29.8, 'io');
    const k = go - ret; // 0 = front, 1 = back
    F.style.transform = `translateY(${-1920 * k}px)`;
    B.style.transform = `translateY(${1920 * (1 - k)}px)`;
    // ---------- BACK ----------
    setDraw(drawB, tw(t, 11.6, 14.0, 'io'));
    SET(els['b-top'], { ty: lerp(-260, 0, tw(t, 12.0, 13.4, 'back')), r: Math.sin(t * 0.7) * 0.4 });
    SET(els['b-cL'], { ty: lerp(300, 0, tw(t, 12.2, 13.6, 'back')), r: Math.sin(t * 0.7) * 0.8 });
    SET(els['b-cR'], { ty: lerp(300, 0, tw(t, 12.4, 13.8, 'back')), r: -Math.sin(t * 0.7) * 0.8 });
    blurIn(els['b-h'], t, 12.9, 14.0, 1.08, 10);
    SET(els['b-dv1'], { o: tw(t, 13.7, 14.0), sx: tw(t, 13.7, 14.4, 'io') });
    fadeUp(els['b-w'], t, 14.1, 15.2, 30);
    blurIn(els['b-bride'], t, 15.3, 16.5, 1.06, 10);
    fadeUp(els['b-with'], t, 16.3, 16.8, 10);
    blurIn(els['b-groom'], t, 16.7, 17.9, 1.06, 10);
    SET(els['b-dv2'], { o: tw(t, 18.2, 18.5), sx: tw(t, 18.2, 18.9, 'io') });
    const c1 = tw(t, 18.6, 19.6), c2 = tw(t, 18.9, 19.9);
    SET(els.cols[0], { o: c1, tx: (1 - c1) * -60 }); SET(els.cols[1], { o: c2, tx: (1 - c2) * 60 });
    SET(els['b-dv3'], { o: tw(t, 19.9, 20.2), sx: tw(t, 19.9, 20.6, 'io') });
    fadeUp(els['b-prog'], t, 20.2, 21.1);
    fadeUp(els['b-ct'], t, 21.1, 21.9);
    const kq = tw(t, 21.5, 22.4, 'back'); SET(els['b-qr'], { o: tw(t, 21.5, 21.9), s: lerp(0.5, 1, kq), r: lerp(-8, 0, kq) });
    // ---------- FX ----------
    spark(t, 0.9 * tw(t, 3.2, 4.5) * (1 - tw(t, 30.6, 31.8)));
    petals(t, 0.8 * (win(t, 4.0, 5.5, 10.4, 11.2) + win(t, 29.6, 30.4, 31, 31.9)));
  }
  return { init, seek, DUR };
})();
