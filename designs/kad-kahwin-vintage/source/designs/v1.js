// Video timeline — DESIGN 1 "Bingkai Diraja": unveiling of the gilded frame, zoom through the frame into the invitation details
window.V = (function () {
  const { tw, win, lerp, clamp } = E;
  let F, B, fx, blk, sh, spark, petals, els = {};
  const DUR = 32;
  function init() {
    F = document.getElementById('F'); B = document.getElementById('B'); fx = document.getElementById('fx'); blk = document.getElementById('blk');
    const names = ['f-bg', 'f-velvet', 'f-frame', 'f-flL', 'f-flR', 'f-sgT', 'f-sgB', 'f-salam', 'f-fl1', 'f-n1', 'f-amp', 'f-n2', 'f-fl2', 'f-day', 'f-date'];
    names.forEach((n) => (els[n] = $(F, n)));
    ['b-bg', 'b-panel', 'b-crest', 'b-flL', 'b-flR', 'b-sgT', 'b-sgB', 'b-h', 'b-fl1', 'b-w', 'b-bride', 'b-with', 'b-groom', 'b-fl2', 'b-dt', 'b-venue', 'b-prog', 'b-qr', 'b-fl3', 'b-ct'].forEach((n) => (els[n] = $(B, n)));
    // gold shimmer masked to the frame
    sh = document.createElement('div');
    sh.style.cssText = `position:absolute;left:30px;top:190px;width:1020px;height:1580px;-webkit-mask:url(../assets/frame_d1.png) 0 0/100% 100%;mask:url(../assets/frame_d1.png) 0 0/100% 100%;mix-blend-mode:screen;pointer-events:none`;
    F.insertBefore(sh, els['f-flL']);
    spark = E.particles(fx, 46, 7, 'spark');
    petals = E.particles(fx, 14, 21, 'petal', ['#8e2f3d', '#c76f74', '#e3a4a6', '#5a1422']);
  }
  function reveal(el, t, a, b) { // handwriting-like left-to-right reveal
    const k = tw(t, a, b, 'io');
    SET(el, { o: k > 0 ? 1 : 0, clip: `inset(-20% ${(1 - k) * 100}% -20% -5%)`, ty: (1 - k) * 8 });
  }
  function fadeUp(el, t, a, b, d = 24) { const k = tw(t, a, b); SET(el, { o: k, ty: (1 - k) * d }); }
  function seek(t) {
    // ---------- FRONT ----------
    blk.style.opacity = 1 - tw(t, 0, 1.3, 'io') + tw(t, 30.9, 32, 'io');
    SET(els['f-bg'], { s: lerp(1.14, 1.0, tw(t, 0, 9, 'out')) });
    SET(els['f-sgT'], { ty: lerp(-130, 0, tw(t, 0.6, 1.7)), o: tw(t, 0.6, 1.4) });
    SET(els['f-sgB'], { ty: lerp(130, 0, tw(t, 0.6, 1.7)), o: tw(t, 0.6, 1.4) });
    const kf = tw(t, 1.0, 2.7, 'back');
    SET(els['f-velvet'], { s: lerp(0.6, 1, kf), o: tw(t, 1.0, 1.8) });
    SET(els['f-frame'], { s: lerp(0.7, 1, kf), r: lerp(-5, 0, kf), o: tw(t, 1.0, 1.8) });
    // shimmer sweeps
    const sw = (a) => clamp((t - a) / 1.3);
    const p1 = sw(2.7), p2 = sw(9.2), p3 = sw(29.6);
    const pp = p1 > 0 && p1 < 1 ? p1 : p2 > 0 && p2 < 1 ? p2 : p3 > 0 && p3 < 1 ? p3 : -1;
    sh.style.background = pp < 0 ? 'none' : `linear-gradient(115deg, rgba(255,255,255,0) ${pp * 140 - 40}%, rgba(255,246,210,.85) ${pp * 140 - 25}%, rgba(255,255,255,0) ${pp * 140 - 10}%)`;
    sh.style.transform = els['f-frame'].style.transform;
    const sway = Math.sin(t * 0.8) * 1.3;
    const kL = tw(t, 2.0, 3.5, 'back'), kR = tw(t, 2.25, 3.75, 'back');
    SET(els['f-flL'], { o: tw(t, 2.0, 2.7), s: lerp(0.55, 1, kL), r: lerp(-14, 0, kL) + sway, tx: lerp(-90, 0, kL) });
    SET(els['f-flR'], { o: tw(t, 2.25, 2.95), s: lerp(0.55, 1, kR), r: lerp(-14, 0, kR) - sway * 0.8, tx: lerp(90, 0, kR) });
    const ks = tw(t, 3.4, 4.6);
    SET(els['f-salam'], { o: ks, ls: `${lerp(0.55, 0.22, ks)}em` });
    SET(els['f-fl1'], { o: tw(t, 3.8, 4.3), sx: tw(t, 3.8, 4.7) });
    reveal(els['f-n1'], t, 4.3, 5.5);
    const ka = tw(t, 5.4, 6.0, 'back'); SET(els['f-amp'], { o: tw(t, 5.4, 5.8), s: lerp(0.4, 1, ka) });
    reveal(els['f-n2'], t, 5.8, 7.0);
    SET(els['f-fl2'], { o: tw(t, 6.9, 7.3), sx: tw(t, 6.9, 7.7) });
    fadeUp(els['f-day'], t, 7.2, 7.9); fadeUp(els['f-date'], t, 7.5, 8.3);
    // transition front -> back (zoom through frame) and back again
    const z1 = tw(t, 11.0, 12.6, 'in'), z2 = tw(t, 28.0, 29.4, 'out');
    let fs = 1, fo = 1;
    if (t < 28) { fs = lerp(1, 2.6, z1); fo = 1 - tw(t, 11.7, 12.6, 'io'); }
    else { fs = lerp(1.18, 1, z2); fo = tw(t, 28.0, 29.0, 'io'); }
    F.style.transform = `scale(${fs})`; F.style.opacity = fo;
    // ---------- BACK ----------
    const bo = win(t, 11.9, 12.9, 28.0, 28.9, 'io');
    B.style.opacity = bo; B.style.transform = `scale(${lerp(1.1, 1, tw(t, 11.9, 13.2)) + tw(t, 13, 28, 'lin') * 0.025})`;
    SET(els['b-panel'], { s: lerp(0.92, 1, tw(t, 12.0, 13.2, 'back')) });
    SET(els['b-crest'], { o: tw(t, 12.6, 13.3), ty: lerp(-50, 0, tw(t, 12.6, 13.5, 'back')) });
    SET(els['b-flL'], { o: tw(t, 12.9, 13.6), s: lerp(0.6, 1, tw(t, 12.9, 14, 'back')), r: Math.sin(t * 0.9) * 1.2 });
    SET(els['b-flR'], { o: tw(t, 13.0, 13.7), s: lerp(0.6, 1, tw(t, 13.0, 14.1, 'back')), r: -Math.sin(t * 0.9) * 1.2 });
    fadeUp(els['b-h'], t, 12.8, 13.6);
    SET(els['b-fl1'], { o: tw(t, 13.2, 13.6), sx: tw(t, 13.2, 13.9) });
    fadeUp(els['b-w'], t, 13.6, 14.7, 30);
    reveal(els['b-bride'], t, 14.8, 16.0);
    fadeUp(els['b-with'], t, 15.9, 16.4, 10);
    reveal(els['b-groom'], t, 16.3, 17.6);
    SET(els['b-fl2'], { o: tw(t, 18.2, 18.6), sx: tw(t, 18.2, 18.9) });
    fadeUp(els['b-dt'], t, 18.5, 19.3); fadeUp(els['b-venue'], t, 19.2, 20.0);
    fadeUp(els['b-prog'], t, 20.0, 20.8); const kq = tw(t, 20.5, 21.3, 'back'); SET(els['b-qr'], { o: tw(t, 20.5, 21.0), s: lerp(0.6, 1, kq) });
    SET(els['b-fl3'], { o: tw(t, 21.1, 21.5), sx: tw(t, 21.1, 21.8) }); fadeUp(els['b-ct'], t, 21.4, 22.2);
    // ---------- FX ----------
    spark(t, 0.85 * (1 - tw(t, 30.8, 31.8)));
    petals(t, 0.85 * (win(t, 2.5, 4, 10.6, 11.6) + win(t, 29, 30, 31, 31.9)));
  }
  return { init, seek, DUR };
})();
