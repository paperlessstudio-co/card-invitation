// DESIGN 1 — "Bingkai Diraja" (Royal gilded frame): olive damask, maroon velvet oval, gold baroque, vintage-sketch side bouquets, songket border
(function (G) {
  const A = '../assets/';
  const I = () => window.INFO;
  const GOLD_TXT = 'background:linear-gradient(180deg,#f7e3a1 0%,#d9ae52 45%,#f3d488 60%,#b8852c 100%);-webkit-background-clip:text;background-clip:text;color:transparent;';
  const css = `
  .d1 .cinzel{font-family:'Cinzel',serif}
  .d1 .gv{font-family:'Great Vibes',cursive;font-weight:400}
  .d1 .corm{font-family:'Cormorant Garamond',serif}
  .d1 .gold{${GOLD_TXT}padding-top:.4em;padding-bottom:.4em;margin-top:-.4em;margin-bottom:-.4em;}
  .d1 .gv{word-spacing:.14em}
  .d1 .ivory{color:#f7ecd6;text-shadow:0 3px 10px rgba(30,0,5,.55)}
  .d1 .velvet{position:absolute;border-radius:50%;background:radial-gradient(ellipse at 50% 42%,#7d1a2c 0%,#5e1020 45%,#3a0711 100%);box-shadow:inset 0 0 70px rgba(0,0,0,.65), inset 0 0 12px rgba(0,0,0,.5);overflow:hidden}
  .d1 .velvet::after{content:'';position:absolute;inset:0;background:url(${A}noise.png);background-size:400px;mix-blend-mode:soft-light;opacity:.55}
  .d1 .lbl{font-family:'Cinzel',serif;font-size:23px;letter-spacing:.3em;font-weight:600;${GOLD_TXT}}
  .d1 .val{font-family:'Cormorant Garamond',serif;color:#f7ecd6;font-weight:600}
  `;
  function flourish(w, color = '#d9b25a') {
    return `<svg width="${w}" height="40" viewBox="${-w / 2} -20 ${w} 40" style="display:block;margin:0 auto;overflow:visible">${Orn.flourish(w * 0.92, color, 2.2)}</svg>`;
  }

  function front(root) {
    const i = I();
    root.classList.add('d1');
    root.innerHTML = `
    <img class="abs f-bg" src="${A}bg_d1.png" style="left:0;top:0;width:1080px;height:1920px">
    <div class="abs f-velvet velvet" style="left:192px;top:482px;width:696px;height:1016px"></div>
    <img class="abs f-frame" src="${A}frame_d1.png" style="left:30px;top:190px;width:1020px;height:1580px">
    <img class="abs f-flL" src="${A}d1_side_a.png" style="left:-145px;top:560px;width:470px;height:890px;transform-origin:20% 50%">
    <img class="abs f-flR" src="${A}d1_side_b.png" style="left:760px;top:600px;width:470px;height:890px;transform:scaleX(-1);transform-origin:50% 50%">
    <img class="abs f-sgT" src="${A}songket.png" style="left:0;top:0;width:1080px;height:110px">
    <img class="abs f-sgB" src="${A}songket.png" style="left:0;top:1810px;width:1080px;height:110px;transform:scaleY(-1)">
    <div class="abs center f-salam cinzel gold" style="top:612px;font-size:30px;letter-spacing:.22em;font-weight:500">ASSALAMUALAIKUM</div>
    <div class="abs center f-fl1" style="top:668px">${flourish(250)}</div>
    <div class="abs center f-n1 gv ivory" style="top:712px;font-size:178px;line-height:1">${i.n1}</div>
    <div class="abs center f-amp gv gold" style="top:902px;font-size:110px;line-height:1">&amp;</div>
    <div class="abs center f-n2 gv ivory" style="top:990px;font-size:186px;line-height:1">${i.n2}</div>
    <div class="abs center f-fl2" style="top:1228px">${flourish(250)}</div>
    <div class="abs center f-day cinzel gold" style="top:1272px;font-size:40px;letter-spacing:.34em;font-weight:600;padding-left:.34em">${i.day}</div>
    <div class="abs center f-date cinzel ivory" style="top:1328px;font-size:52px;letter-spacing:.08em">${i.d} <span class="gold">|</span> ${i.m} <span class="gold">|</span> ${i.y}</div>
    <div class="tex"></div>`;
  }

  function panelSVG() {
    const d = (k) => { const x0 = 90 + k, x1 = 990 - k, top = 300 + k, bot = 1770 - k, r = 450 - k; return `M${x0},${bot - 40} L${x0},${top + r * 0.62} A${r},${r * 0.62} 0 0,1 ${x1},${top + r * 0.62} L${x1},${bot - 40} Q${x1},${bot} ${x1 - 40},${bot} L${x0 + 40},${bot} Q${x0},${bot} ${x0},${bot - 40}Z`; };
    return `<svg class="abs" width="1080" height="1920" style="left:0;top:0"><defs>${Orn.goldGrad('pg', 0, 0, 1, 1)}${Orn.goldFilter('pf', 0.7)}
      <radialGradient id="pv" cx="0.5" cy="0.4" r="0.7"><stop offset="0" stop-color="#7a1a2b"/><stop offset="0.6" stop-color="#5a0f1e"/><stop offset="1" stop-color="#360610"/></radialGradient>
      <filter id="pin"><feGaussianBlur stdDeviation="28"/></filter><clipPath id="pc"><path d="${d(0)}"/></clipPath></defs>
      <path d="${d(0)}" fill="url(#pv)"/>
      <g clip-path="url(#pc)"><path d="${d(0)}" fill="none" stroke="#000" stroke-width="80" opacity="0.5" filter="url(#pin)"/></g>
      <g filter="url(#pf)"><path d="${d(0)}" fill="none" stroke="url(#pg)" stroke-width="14"/><path d="${d(22)}" fill="none" stroke="url(#pg)" stroke-width="4"/><path d="${d(-14)}" fill="none" stroke="url(#pg)" stroke-width="4"/></g></svg>`;
  }

  function back(root) {
    const i = I();
    root.classList.add('d1');
    root.innerHTML = `
    <img class="abs b-bg" src="${A}bg_d1.png" style="left:0;top:0;width:1080px;height:1920px">
    <div class="abs b-panel" style="left:0;top:0;width:1080px;height:1920px">${panelSVG()}<div class="abs" style="left:90px;top:300px;width:900px;height:1470px;border-radius:450px 450px 40px 40px/280px 280px 40px 40px;background:url(${A}noise.png);background-size:400px;mix-blend-mode:soft-light;opacity:.5"></div></div>
    <img class="abs b-crest" src="${A}crest_d1.png" style="left:225px;top:88px;width:630px;height:306px">
    <img class="abs b-flL" src="${A}d1_side_a.png" style="left:-95px;top:1440px;width:250px;height:473px;transform:rotate(-6deg)">
    <img class="abs b-flR" src="${A}d1_side_b.png" style="left:925px;top:1440px;width:250px;height:473px;transform:scaleX(-1) rotate(-6deg)">
    <img class="abs b-sgT" src="${A}songket.png" style="left:0;top:0;width:1080px;height:110px">
    <img class="abs b-sgB" src="${A}songket.png" style="left:0;top:1810px;width:1080px;height:110px;transform:scaleY(-1)">
    <div class="abs center b-h cinzel gold" style="top:432px;font-size:40px;letter-spacing:.26em;font-weight:600;padding-left:.26em">WALIMATUL URUS</div>
    <div class="abs center b-fl1" style="top:484px">${flourish(280)}</div>
    <div class="abs center b-w corm ivory" style="top:526px;font-size:31px;line-height:1.5;font-style:italic;font-weight:500">
      Dengan penuh kesyukuran ke hadrat Ilahi, kami<br>
      <span class="gold" style="font-style:normal;font-weight:700;font-size:33px">${i.host1} &amp; ${i.host2}</span><br>
      dengan segala hormatnya menjemput<br><span style="font-style:normal">${i.invite}</span><br>seisi keluarga ke majlis perkahwinan puteri kesayangan kami</div>
    <div class="abs center b-bride gv ivory" style="top:780px;font-size:66px;line-height:1.1">${i.bride}</div>
    <div class="abs center b-with corm gold" style="top:856px;font-size:25px;font-style:italic;font-weight:600">dengan pasangannya</div>
    <div class="abs center b-groom gv ivory" style="top:898px;font-size:57px;line-height:1.1">${i.groom}</div>
    <div class="abs center b-fl2" style="top:975px">${flourish(280)}</div>
    <div class="abs b-dt" style="left:150px;top:1020px;width:780px;display:flex;text-align:center">
      <div style="flex:1;border-right:1.5px solid rgba(217,178,90,.7)"><div class="lbl">TARIKH</div><div class="val" style="font-size:36px;margin-top:6px">${i.dateLong}</div></div>
      <div style="flex:1"><div class="lbl">MASA</div><div class="val" style="font-size:36px;margin-top:6px">${i.time}</div></div></div>
    <div class="abs center b-venue" style="top:1128px"><div class="lbl">TEMPAT</div>
      <div class="val" style="font-size:42px;margin-top:4px">${i.venue}</div>
      <div class="val" style="font-size:28px;font-weight:500;line-height:1.35">${i.addr1}<br>${i.addr2}</div></div>
    <div class="abs b-prog" style="left:150px;top:1322px;width:580px">
      <div class="lbl" style="margin-bottom:10px">ATURCARA</div>
      ${i.prog.map(([t, x]) => `<div style="display:flex;gap:18px;align-items:baseline;margin:6px 0"><div class="val" style="font-size:26px;width:130px;color:#e9c977">${t}</div><div class="val" style="font-size:26px;font-weight:500">${x}</div></div>`).join('')}</div>
    <div class="abs b-qr" style="left:735px;top:1324px;width:200px;text-align:center">
      <div style="width:168px;height:168px;margin:0 auto;background:#f6ead0;border-radius:14px;padding:12px;box-sizing:border-box;box-shadow:0 0 0 3px #c99a3e"><img src="${A}qr_d1.svg" style="width:144px;height:144px"></div>
      <div class="corm" style="color:#e9c977;font-size:22px;font-weight:600;margin-top:8px;font-style:italic">Imbas untuk lokasi</div></div>
    <div class="abs center b-fl3" style="top:1562px">${flourish(200)}</div>
    <div class="abs center b-ct" style="top:1604px"><div class="lbl">HUBUNGI</div>
      <div class="val" style="font-size:30px;margin-top:6px">${i.contacts.map(([n, p]) => `${n} <span style="color:#e9c977">${p}</span>`).join('&nbsp;&nbsp;·&nbsp;&nbsp;')}</div></div>
    <div class="tex"></div>`;
  }

  G.D1 = { css, front, back, flourish };
})(window);
