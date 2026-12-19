// DESIGN 2 — "Taman Senja" (Twilight floral arch): deep forest green, burgundy & marigold vintage-sketch garland, line-art chandelier and pillars
(function (G) {
  const A = '../assets/';
  const I = () => window.INFO;
  const GOLD = 'background:linear-gradient(180deg,#fbe7a6 0%,#e2b75a 50%,#f6d88c 70%,#c48f34 100%);-webkit-background-clip:text;background-clip:text;color:transparent;';
  const css = `
  .d2 .pin{font-family:'Pinyon Script',cursive}
  .d2 .corm{font-family:'Cormorant Garamond',serif}
  .d2 .gold{${GOLD}padding-top:.4em;padding-bottom:.4em;margin-top:-.4em;margin-bottom:-.4em;}
  .d2 .pin{word-spacing:.1em}
  .d2 .ivory{color:#f5ecd8}
  .d2 .shadow{filter:drop-shadow(0 4px 10px rgba(0,0,0,.55))}
  .d2 .lbl{font-family:'Cormorant Garamond',serif;font-size:25px;letter-spacing:.34em;font-weight:700;${GOLD}}
  .d2 .val{font-family:'Cormorant Garamond',serif;color:#f5ecd8;font-weight:600}
  `;
  const LINE = '#8fa260';
  function pillars(op = 0.5, y = 520, h = 1180) {
    return `<svg class="abs d2-pillars" width="1080" height="1920" style="left:0;top:0;opacity:${op}">
      <g transform="translate(100,${y}) scale(${h / 900})">${Orn.pillar(900, 80, LINE, 2.2)}</g>
      <g transform="translate(980,${y}) scale(${h / 900})">${Orn.pillar(900, 80, LINE, 2.2)}</g></svg>`;
  }
  function chandelier(cx, cy, s) {
    return `<svg class="abs d2-chand" width="1080" height="1920" style="left:0;top:0;overflow:visible">
      <defs><radialGradient id="glow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".4"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>
      <g transform="translate(${cx},${cy})">
        <g class="d2-glow">${[[110, -10], [70, -30], [-70, -30], [-110, -10]].map(([x, y]) => `<circle cx="${x * s}" cy="${(y - 62) * s}" r="${40 * s}" fill="url(#glow)"/>`).join('')}</g>
        ${Orn.chandelier(s, LINE, 2.4)}
      </g></svg>`;
  }
  function divider(w) {
    return `<svg width="${w}" height="24" viewBox="${-w / 2} -12 ${w} 24" style="display:block;margin:0 auto"><path d="M${-w / 2},0 L-18,0 M18,0 L${w / 2},0" stroke="#d6ad58" stroke-width="1.6"/><path d="M0,-9 L9,0 L0,9 L-9,0Z" fill="none" stroke="#d6ad58" stroke-width="1.6"/><circle r="3" fill="#d6ad58"/><circle cx="${-w / 2}" r="3" fill="#d6ad58"/><circle cx="${w / 2}" r="3" fill="#d6ad58"/></svg>`;
  }

  function front(root) {
    const i = I();
    root.classList.add('d2');
    root.innerHTML = `
    <img class="abs f-bg" src="${A}bg_d2.png" style="left:0;top:0;width:1080px;height:1920px">
    <div class="abs f-pil" style="left:0;top:0;width:1080px;height:1920px">${pillars(0.55)}</div>
    <div class="abs f-ch" style="left:0;top:0;width:1080px;height:1920px">${chandelier(540, 520, 1.35)}</div>
    <img class="abs f-sideL shadow" src="${A}d2_side.png" style="left:-20px;top:380px;width:300px;height:760px;transform-origin:0 0">
    <img class="abs f-sideR shadow" src="${A}d2_side_b.png" style="left:800px;top:380px;width:300px;height:760px;transform:scaleX(-1);transform-origin:50% 0">
    <img class="abs f-top shadow" src="${A}d2_top.png" style="left:0;top:-30px;width:1080px;height:720px;transform-origin:50% 0">
    <img class="abs f-cL shadow" src="${A}d2_corner.png" style="left:-60px;top:1400px;width:620px;height:560px;transform-origin:0 100%">
    <img class="abs f-cR shadow" src="${A}d2_corner_b.png" style="left:520px;top:1400px;width:620px;height:560px;transform:scaleX(-1);transform-origin:50% 100%">
    <div class="abs center f-salam corm ivory" style="top:852px;font-size:48px;font-style:italic;font-weight:500;letter-spacing:.04em">Assalamualaikum</div>
    <div class="abs center f-n1 pin gold shadow" style="top:925px;font-size:190px;line-height:1.05">${i.n1}</div>
    <div class="abs center f-amp corm ivory" style="top:1118px;font-size:86px;font-style:italic;line-height:1">&amp;</div>
    <div class="abs center f-n2 pin gold shadow" style="top:1180px;font-size:190px;line-height:1.05">${i.n2}</div>
    <div class="abs center f-dv" style="top:1412px">${divider(300)}</div>
    <div class="abs center f-day corm ivory" style="top:1446px;font-size:40px;letter-spacing:.42em;font-weight:600;padding-left:.42em">${i.day}</div>
    <div class="abs center f-date corm gold" style="top:1494px;font-size:60px;font-weight:600;letter-spacing:.06em">${i.d} · ${i.m} · ${i.y}</div>
    <div class="tex" style="opacity:.12"></div>`;
  }

  function back(root) {
    const i = I();
    root.classList.add('d2');
    root.innerHTML = `
    <img class="abs b-bg" src="${A}bg_d2.png" style="left:0;top:0;width:1080px;height:1920px">
    <div class="abs b-pil" style="left:0;top:0;width:1080px;height:1920px">${pillars(0.38, 300, 1400)}</div>
    <img class="abs b-top shadow" src="${A}d2_top.png" style="left:0;top:-200px;width:1080px;height:720px">
    <img class="abs b-cL shadow" src="${A}d2_corner.png" style="left:-120px;top:1590px;width:500px;height:452px">
    <img class="abs b-cR shadow" src="${A}d2_corner_b.png" style="left:700px;top:1590px;width:500px;height:452px;transform:scaleX(-1)">
    <div class="abs center b-h pin gold shadow" style="top:388px;font-size:104px;line-height:1.1">Walimatul Urus</div>
    <div class="abs center b-dv1" style="top:530px">${divider(360)}</div>
    <div class="abs center b-w corm ivory" style="top:566px;font-size:31px;line-height:1.5;font-weight:500">
      Dengan penuh kesyukuran ke hadrat Ilahi, kami<br>
      <span class="gold" style="font-weight:700;font-size:34px">${i.host1} &amp; ${i.host2}</span><br>
      dengan segala hormatnya menjemput<br><span class="gold" style="font-weight:600">${i.invite}</span><br>seisi keluarga ke majlis perkahwinan puteri kesayangan kami</div>
    <div class="abs center b-bride pin gold shadow" style="top:812px;font-size:56px;line-height:1.1">${i.bride}</div>
    <div class="abs center b-with corm ivory" style="top:892px;font-size:26px;font-style:italic">dengan pasangannya</div>
    <div class="abs center b-groom pin gold shadow" style="top:928px;font-size:46px;line-height:1.1">${i.groom}</div>
    <div class="abs center b-dv2" style="top:1030px">${divider(360)}</div>
    <div class="abs b-info" style="left:190px;top:1070px;width:700px;display:flex">
      <div style="flex:1;text-align:center;border-right:1.6px solid #d6ad58;padding-right:14px">
        <div class="lbl">TARIKH</div><div class="val" style="font-size:34px;margin:4px 0 14px">${i.dateLong}</div>
        <div class="lbl">MASA</div><div class="val" style="font-size:32px;margin-top:4px">${i.time}</div></div>
      <div style="flex:1.15;text-align:center;padding-left:14px">
        <div class="lbl">TEMPAT</div><div class="val" style="font-size:36px;margin-top:4px">${i.venue}</div>
        <div class="val" style="font-size:25px;font-weight:500;line-height:1.4;margin-top:4px">${i.addr1}<br>${i.addr2}</div></div>
    </div>
    <div class="abs center b-dv3" style="top:1300px">${divider(220)}</div>
    <div class="abs center b-prog" style="top:1336px"><div class="lbl">ATURCARA</div>
      ${i.prog.map(([t, x]) => `<div class="val" style="font-size:29px;margin-top:6px"><span class="gold">${t}</span>&nbsp;&nbsp;—&nbsp;&nbsp;${x}</div>`).join('')}</div>
    <div class="abs b-ct" style="left:200px;top:1530px;width:430px;text-align:center"><div class="lbl">HUBUNGI</div>
      ${i.contacts.map(([n, p]) => `<div class="val" style="font-size:30px;margin-top:6px">${n}&nbsp; <span class="gold">${p}</span></div>`).join('')}</div>
    <div class="abs b-qr" style="left:680px;top:1520px;width:200px;text-align:center">
      <div style="width:150px;height:150px;margin:0 auto;background:#f3e7c9;border-radius:12px;padding:11px;box-sizing:border-box;box-shadow:0 0 0 2px #d6ad58, 0 6px 14px rgba(0,0,0,.4)"><img src="${A}qr_d2.svg" style="width:128px;height:128px"></div>
      <div class="corm ivory" style="font-size:21px;margin-top:6px;font-style:italic">Imbas untuk lokasi</div></div>
    <div class="tex" style="opacity:.12"></div>`;
  }
  G.D2 = { css, front, back, chandelier, pillars, divider };
})(window);
