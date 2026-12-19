// DESIGN 3 — "Taman Orkid" (Orchid garden window): sage damask, ivory arch window, vintage-sketch orchid columns, gold line art + butterflies
(function (G) {
  const A = '../assets/';
  const I = () => window.INFO;
  const FU = '#9c2456', OL = '#545a2c';
  const css = `
  .d3 .par{font-family:'Parisienne',cursive}
  .d3 .ita{font-family:'Italiana',serif}
  .d3 .mont{font-family:'Montserrat',sans-serif}
  .d3 .fu{color:${FU}}
  .d3 .ol{color:${OL}}
  .d3 .gold{background:linear-gradient(180deg,#d9b060,#a9772a 60%,#d8b065);-webkit-background-clip:text;background-clip:text;color:transparent;padding-top:.4em;padding-bottom:.4em;margin-top:-.4em;margin-bottom:-.4em;}
  .d3 .par{word-spacing:.08em}
  .d3 .shadow{filter:drop-shadow(0 5px 10px rgba(30,35,10,.35))}
  .d3 .card{background:linear-gradient(180deg,#fbf2ee,#f5e8e3);border:1.5px solid #cfa65a;border-radius:20px;box-shadow:0 5px 14px rgba(90,60,40,.12)}
  .d3 .lbl{font-family:'Montserrat',sans-serif;font-size:19px;letter-spacing:.38em;font-weight:600;color:${FU}}
  .d3 .val{font-family:'Montserrat',sans-serif;color:${OL}}
  `;
  function archSVG(x, y, w, h) {
    const r = w / 2;
    const p = (i) => `M${x + i},${y + h - i} L${x + i},${y + r} A${r - i},${r - i} 0 0,1 ${x + w - i},${y + r} L${x + w - i},${y + h - i}Z`;
    return `<svg class="abs" width="1080" height="1920" style="left:0;top:0;overflow:visible"><defs>
      <linearGradient id="ivg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf1"/><stop offset="1" stop-color="#f6ecdc"/></linearGradient>
      <linearGradient id="agl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b98a35"/><stop offset=".45" stop-color="#f1d48a"/><stop offset="1" stop-color="#a87a2c"/></linearGradient>
      <filter id="ash" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#2a2e10" flood-opacity=".38"/></filter></defs>
      <path class="arch-fill" d="${p(0)}" fill="url(#ivg)" filter="url(#ash)"/>
      <path class="arch-l1" d="${p(18)}" fill="none" stroke="url(#agl)" stroke-width="4" pathLength="1000"/>
      <path class="arch-l2" d="${p(30)}" fill="none" stroke="url(#agl)" stroke-width="1.5" pathLength="1000"/></svg>`;
  }
  function ornament(w = 220) {
    const leafL = Flora.render([{ t: 'goldLeafLine', x: 0, y: 0, L: 70, W: 18, stroke: '#c09040', sw: 1.6 }]).body;
    return `<svg width="${w}" height="46" viewBox="${-w / 2} -23 ${w} 46" style="display:block;margin:0 auto">
      <g transform="rotate(-90) translate(0,-6)">${leafL}</g><g transform="rotate(90) translate(0,-6)">${leafL}</g>
      <circle r="5" fill="${FU}"/><path d="M${-w / 2},0 L-84,0 M84,0 L${w / 2},0" stroke="#c09040" stroke-width="1.4"/></svg>`;
  }
  function butterfly(cls, x, y, s, rot = 0) {
    return `<svg class="abs ${cls}" width="200" height="200" viewBox="-100 -100 200 200" style="left:${x - 100}px;top:${y - 100}px;overflow:visible"><g class="bf-r" transform="rotate(${rot})">${Orn.butterfly(s, '#b88f3e', 'rgba(201,161,74,.14)', 2)}</g></svg>`;
  }
  const ICON = {
    cal: `<svg width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="${FU}" stroke-width="2.8" stroke-linecap="round"><rect x="8" y="12" width="48" height="44" rx="7"/><path d="M8 25h48M20 6v12M44 6v12"/><circle cx="22" cy="36" r="2.2" fill="${FU}"/><circle cx="32" cy="36" r="2.2" fill="${FU}"/><circle cx="42" cy="36" r="2.2" fill="${FU}"/><circle cx="22" cy="46" r="2.2" fill="${FU}"/><circle cx="32" cy="46" r="2.2" fill="${FU}"/></svg>`,
    pin: `<svg width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="${FU}" stroke-width="2.8" stroke-linejoin="round"><path d="M32 58C32 58 13 38 13 25a19 19 0 0 1 38 0c0 13-19 33-19 33z"/><circle cx="32" cy="25" r="7"/></svg>`,
    clock: `<svg width="46" height="46" viewBox="0 0 64 64" fill="none" stroke="${FU}" stroke-width="3" stroke-linecap="round"><circle cx="32" cy="32" r="24"/><path d="M32 18v15l10 6"/></svg>`,
    phone: `<svg width="40" height="40" viewBox="0 0 64 64" fill="none" stroke="${FU}" stroke-width="3" stroke-linejoin="round"><path d="M18 8h10l4 13-7 5c3 7 8 12 15 15l5-7 13 4v10c0 3-2 5-5 5C28 53 11 36 11 13c0-3 2-5 5-5z"/></svg>`,
  };

  function front(root) {
    const i = I();
    root.classList.add('d3');
    root.innerHTML = `
    <img class="abs f-bg" src="${A}bg_d3.png" style="left:0;top:0;width:1080px;height:1920px">
    <div class="abs f-arch" style="left:0;top:0;width:1080px;height:1920px">${archSVG(150, 300, 780, 1380)}<div class="abs" style="left:150px;top:300px;width:780px;height:1380px;border-radius:390px 390px 0 0;background:url(${A}noise.png);background-size:420px;mix-blend-mode:multiply;opacity:.07"></div></div>
    <img class="abs f-tl" src="${A}d3_corner.png" style="left:-30px;top:-30px;width:520px;height:520px;transform-origin:0 0">
    <img class="abs f-tr" src="${A}d3_corner_b.png" style="left:590px;top:-30px;width:520px;height:520px;transform:scaleX(-1);transform-origin:50% 0">
    <img class="abs f-colL shadow" src="${A}d3_col_a.png" style="left:-88px;top:520px;width:368px;height:1248px;transform-origin:50% 100%">
    <img class="abs f-colR shadow" src="${A}d3_col_b.png" style="left:800px;top:480px;width:368px;height:1248px;transform:scaleX(-1);transform-origin:50% 100%">
    <img class="abs f-bed shadow" src="${A}d3_bottom.png" style="left:0;top:1590px;width:1080px;height:420px;transform-origin:50% 100%">
    <img class="abs f-crest" src="${A}d3_crest.png" style="left:250px;top:150px;width:580px;height:290px;transform-origin:50% 60%">
    ${butterfly('f-bf1', 330, 430, 0.62, -18)}${butterfly('f-bf2', 800, 620, 0.5, 22)}
    <div class="abs center f-salam mont ol" style="top:560px;font-size:27px;font-weight:400;letter-spacing:.42em;padding-left:.42em">ASSALAMUALAIKUM</div>
    <div class="abs center f-or1" style="top:612px">${ornament(260)}</div>
    <div class="abs center f-n1 par fu" style="top:682px;font-size:178px;line-height:1.1">${i.n1}</div>
    <div class="abs center f-amp par" style="top:900px;font-size:112px;line-height:1;color:#b08a3e">&amp;</div>
    <div class="abs center f-n2 par fu" style="top:1000px;font-size:184px;line-height:1.1">${i.n2}</div>
    <div class="abs center f-or2" style="top:1246px">${ornament(260)}</div>
    <div class="abs center f-day mont ol" style="top:1310px;font-size:32px;font-weight:500;letter-spacing:.55em;padding-left:.55em">${i.day}</div>
    <div class="abs center f-date ita ol" style="top:1360px;font-size:70px;letter-spacing:.04em">${i.d}.${i.m}.${i.y}</div>
    <div class="tex" style="opacity:.1"></div>`;
  }

  function back(root) {
    const i = I();
    root.classList.add('d3');
    root.innerHTML = `
    <img class="abs b-bg" src="${A}bg_d3.png" style="left:0;top:0;width:1080px;height:1920px">
    <img class="abs b-colL shadow" src="${A}d3_col_b.png" style="left:-120px;top:-380px;width:330px;height:1119px;transform:rotate(180deg) scaleX(-1)">
    <img class="abs b-colR shadow" src="${A}d3_col_a.png" style="left:870px;top:-380px;width:330px;height:1119px;transform:rotate(180deg)">
    <div class="abs b-arch" style="left:0;top:0;width:1080px;height:1920px">${archSVG(100, 170, 880, 1600)}</div>
    <img class="abs b-bed shadow" src="${A}d3_bottom.png" style="left:-20px;top:1600px;width:1120px;height:436px">
    <img class="abs b-crest" src="${A}d3_crest.png" style="left:310px;top:58px;width:460px;height:230px;transform-origin:50% 60%">
    ${butterfly('b-bf1', 180, 250, 0.45, -20)}${butterfly('b-bf2', 900, 250, 0.45, 20)}
    <div class="abs center b-h par fu" style="top:318px;font-size:94px;line-height:1.1">Walimatul Urus</div>
    <div class="abs center b-or1" style="top:442px">${ornament(300)}</div>
    <div class="abs center b-w mont ol" style="top:494px;font-size:24px;line-height:1.7;font-weight:400">
      Dengan penuh kesyukuran ke hadrat Ilahi, kami<br>
      <span style="font-weight:600;color:${FU};font-size:26px">${i.host1} &amp; ${i.host2}</span><br>
      dengan segala hormatnya menjemput<br><span style="font-weight:500">${i.invite}</span><br>seisi keluarga ke majlis perkahwinan puteri kesayangan kami</div>
    <div class="abs center b-bride par fu" style="top:716px;font-size:54px;line-height:1.15">${i.bride}</div>
    <div class="abs center b-with mont ol" style="top:790px;font-size:20px;letter-spacing:.2em">dengan pasangannya</div>
    <div class="abs center b-groom par fu" style="top:820px;font-size:47px;line-height:1.15">${i.groom}</div>
    <div class="abs center b-or2" style="top:902px">${ornament(220)}</div>
    <div class="abs b-card1 card" style="left:170px;top:958px;width:740px;height:118px;display:flex;align-items:center">
      <div style="width:110px;display:flex;justify-content:center">${ICON.cal}</div>
      <div style="border-left:1.4px solid #d9b46e;padding-left:28px"><div class="lbl">TARIKH &amp; MASA</div><div class="mont ol" style="font-size:30px;font-weight:500;margin:6px 0 2px;letter-spacing:.02em">${i.dateLong}</div><div class="val" style="font-size:22px">${i.time}</div></div></div>
    <div class="abs b-card2 card" style="left:170px;top:1096px;width:740px;height:150px;display:flex;align-items:center">
      <div style="width:110px;display:flex;justify-content:center">${ICON.pin}</div>
      <div style="border-left:1.4px solid #d9b46e;padding-left:28px"><div class="lbl">TEMPAT</div><div class="ita ol" style="font-size:40px;margin-top:4px">${i.venue}</div><div class="val" style="font-size:21px;line-height:1.4">${i.addr1}<br>${i.addr2}</div></div></div>
    <div class="abs b-card3 card" style="left:170px;top:1266px;width:545px;height:208px;padding:14px 26px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center">
      <div class="lbl" style="margin-bottom:10px">ATURCARA</div>
      ${i.prog.map(([t, x]) => `<div style="display:flex;gap:14px;margin:7px 0;align-items:baseline"><div class="val" style="font-size:20px;font-weight:600;width:130px;color:${FU}">${t}</div><div class="val" style="font-size:20px">${x}</div></div>`).join('')}</div>
    <div class="abs b-card4 card" style="left:730px;top:1266px;width:180px;height:208px;text-align:center;padding-top:18px;box-sizing:border-box">
      <img src="${A}qr_d3.svg" style="width:128px;height:128px;margin:0 auto;background:#fff;padding:6px;border-radius:8px"><div class="val" style="font-size:15px;margin-top:8px;white-space:nowrap">Imbas untuk lokasi</div></div>
    <div class="abs center b-ct" style="top:1512px"><div class="lbl">HUBUNGI</div>
      <div class="val" style="font-size:25px;margin-top:6px;font-weight:500">${i.contacts.map(([n, p]) => `${n} <span style="color:${FU};font-weight:600">${p}</span>`).join('&nbsp;&nbsp;·&nbsp;&nbsp;')}</div></div>
    <div class="tex" style="opacity:.1"></div>`;
  }
  G.D3 = { css, front, back, archSVG, ornament, butterfly, ICON };
})(window);
