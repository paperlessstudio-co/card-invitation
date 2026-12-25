/* Paperless Studio — page stage. Every page is laid out 1000 units wide and zoomed to the output size,
   so front, back and video share the same artwork. The watermark is always part of the page. */
(function () {
  const M = Studio.mode, V = M === 'video';
  const W = 1000, H = V ? 1777.78 : 1414.52, Z = V ? 1.08 : 2.48;
  const DAYS = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'], MON = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
  const date = iso => { const d = new Date(iso + 'T00:00:00Z'); return { day: DAYS[d.getUTCDay()], d: String(d.getUTCDate()), dd: String(d.getUTCDate()).padStart(2, '0'), mm: String(d.getUTCMonth() + 1).padStart(2, '0'), mon: MON[d.getUTCMonth()], y: String(d.getUTCFullYear()) }; };
  const esc = s => nl2br(s);

  // one artwork layer. o: m motion, t start, d duration, p [px,py] pivot, loop, amp, sp
  let layers = [];
  function L(inner, o = {}) {
    const id = 'L' + layers.length; layers.push({ id, o });
    const [px, py] = o.p || [W / 2, H / 2], F = o.f || '';
    return `<div id="${id}" class="abs anim" style="left:0;top:0;width:${W}px;height:${H}px;transform-origin:${px}px ${py}px;${o.css || ''}"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${F ? `<g filter="url(#${F})">${inner}</g>` : inner}</svg></div>`;
  }

  function run(D) {
    document.documentElement.style.cssText = document.body.style.cssText = `width:${V ? 1080 : 2480}px;height:${V ? 1920 : 3508}px;margin:0;overflow:hidden;position:relative;background:${D.bg}`;
    const T = D.txt, fo = D.font, dt = date(D.date), N = D.names, P = D.panel(M, H), mid = P.mid || H / 2;
    const C0 = Content(Object.assign({ event: D.event }, D.content || {}, { event: D.event }));
    const C = Object.assign({}, C0, { invite: C0.invite.replace('Ilahi, kami', 'Ilahi,\nkami') });
    const col = T.ink, ac = T.accent, so = T.soft || T.ink, k = D.k || {};
    const caps = (s, z, o = '') => `<div class="ln" style="font-family:${fo.caps};font-size:${z}px;letter-spacing:.2em;padding-left:.2em;color:${so};line-height:1.35;${o}">${s}</div>`;
    const body = (s, z, o = '') => `<div class="ln" style="font-family:${fo.body};font-size:${z}px;color:${col};line-height:1.42;${o}">${s}</div>`;
    const it = (s, z, o = '') => `<div class="ln" style="font-family:${fo.it || fo.body};font-style:${fo.itStyle || 'italic'};font-size:${z}px;color:${col};line-height:1.42;${o}">${s}</div>`;
    const name = (s, z, o = '') => `<div class="ln nm" style="font-family:${fo.name};font-size:${z * (k.name || 1)}px;color:${ac};line-height:${k.lh || 1.12};white-space:nowrap;${fo.nameCss || ''};${o}"><span class="fit">${s}</span></div>`;
    const kick = z => fo.kick ? `<div class="ln" style="font-family:${fo.kick[0]};font-size:${z / 27 * fo.kick[1]}px;color:${so};line-height:1.15;${fo.kick[2] || ''}">${D.kicker || ev}</div>` : caps(D.kicker || ev.toUpperCase(), z);
    const bis = z => !C.bismillah ? (D.badge ? `<div class="ln">${D.badge(z * 1.5, ac)}</div>` : '') : `<div class="ln" style="font-family:'${fo.ar || 'Amiri'}';font-size:${z}px;direction:rtl;color:${col};line-height:1.6">${C.bismillah}</div>`;
    const sep = z => `<div class="ln" style="padding:${z * .3}px 0"><svg width="${z * 11}" height="${z}" viewBox="-110 -10 220 20" style="margin:0 auto">${D.sep ? D.sep(ac) : `<path d="M-105 0H-22M22 0H105" stroke="${ac}" stroke-width="1.4" opacity=".7"/><path d="M0-8L6 0 0 8-6 0Z" fill="${ac}"/><circle cx="-15" r="2" fill="${ac}"/><circle cx="15" r="2" fill="${ac}"/>`}</svg></div>`;
    const bar = h => `<span style="display:inline-block;width:1.6px;height:${h}px;background:${ac};opacity:.6"></span>`;
    const dateRow = z => `<div class="nm0" style="white-space:nowrap"><div class="fitz" style="display:inline-block">${dateRow0(z)}</div></div>`;
    const dateRow0 = z => ({
      bars: `<div class="ln" style="display:flex;justify-content:center;align-items:center;gap:${z * .4}px;color:${col};font-family:${fo.caps}"><span style="font-size:${z * .42}px;letter-spacing:.16em">${dt.mon.toUpperCase()}</span>${bar(z)}<span style="font-size:${z}px;color:${ac};line-height:1;font-family:${fo.num || fo.caps}">${dt.d}</span>${bar(z)}<span style="font-size:${z * .42}px;letter-spacing:.16em">${dt.y}</span></div>${caps(dt.day.toUpperCase(), z * .4, `color:${col};margin-top:${z * .12}px`)}`,
      dots: caps(dt.day.toUpperCase(), z * .4, `color:${col}`) + `<div class="ln" style="font-family:${fo.num || fo.caps};font-size:${z * .72}px;letter-spacing:.12em;color:${ac};line-height:1.2">${dt.dd} · ${dt.mm} · ${dt.y}</div>`,
      line: `<div class="ln" style="font-family:${fo.num || fo.caps};font-size:${z * .5}px;letter-spacing:.1em;color:${ac};line-height:1.35">${dt.day} &nbsp;|&nbsp; ${dt.d} ${dt.mon} ${dt.y}</div>`,
      side: `<div class="ln" style="display:flex;justify-content:center;align-items:center;gap:${z * .32}px;color:${col}"><span style="font-family:${fo.num || fo.caps};font-size:${z * 1.5}px;line-height:1;color:${ac}">${dt.d}</span>${bar(z * 1.3)}<span style="text-align:left;font-family:${fo.caps};font-size:${z * .4}px;letter-spacing:.14em;line-height:1.4">${dt.day.toUpperCase()}<br>${dt.mon.toUpperCase()} ${dt.y}</span></div>`,
      ruled: `<div class="ln" style="display:flex;justify-content:center;align-items:center;gap:${z * .3}px;color:${col};font-family:${fo.caps};font-size:${z * .4}px;letter-spacing:.12em"><span style="border-top:1.5px solid ${ac};border-bottom:1.5px solid ${ac};padding:${z * .1}px ${z * .22}px;min-width:${z * 2.6}px">${dt.day.toUpperCase()}</span><span style="font-family:${fo.num || fo.caps};font-size:${z}px;color:${ac};line-height:1;letter-spacing:0">${dt.d}</span><span style="border-top:1.5px solid ${ac};border-bottom:1.5px solid ${ac};padding:${z * .1}px ${z * .22}px;min-width:${z * 2.6}px">${dt.mon.toUpperCase()} ${dt.y}</span></div>`,
    })[D.dateStyle || 'bars'];
    const amp = z => `<div class="ln" style="font-family:${fo.amp || fo.name};font-size:${z}px;color:${so};line-height:1.1">${D.and || '&amp;'}</div>`;
    const couple = z => N.b == null ? name(N.a, z) : D.cover === 'inline' ? name(`${N.a} <span style="font-family:${fo.amp || fo.name};font-size:.8em">${D.and || '&amp;'}</span> ${N.b}`, z) : name(N.a, z) + amp(z * (k.amp || .55)) + name(N.b, z);
    const mono = D.mono ? z => `<div class="ln mono">${D.mono(z, ac, col)}</div>` : null;
    const cover = z => (D.cover === 'mono' ? mono(z * 2.3) + name(`${N.a} <span style="font-family:${fo.amp || fo.name};font-size:.8em">${D.and || '&amp;'}</span> ${N.b}`, z * .74) : couple(z));
    const prog = z => `<div class="nm0"><div class="ln fitz" style="display:inline-block;white-space:nowrap"><table style="margin:0 auto;border-spacing:${z * .5}px ${z * .08}px;font-family:${fo.body};font-size:${z}px;color:${col};line-height:1.3">${C.programme.map(p => `<tr><td style="text-align:right;color:${ac};font-weight:600;white-space:nowrap">${p[0]}</td><td style="text-align:left">${p[1]}</td></tr>`).join('')}</table></div></div>`;
    const qr = z => qrBox(z, ac, T.qr || 'rgba(255,255,255,.25)', C.qrPlaceholder);
    const nofold = (html) => `<div class="nm0"><div class="fitz" style="display:inline-block;white-space:nowrap">${html}</div></div>`;
    const vInv = C.invite.replace('kesyukuran ke hadrat Ilahi,\nkami menjemput', 'kesyukuran\nke hadrat Ilahi, kami menjemput').replace('kesyukuran ke hadrat Ilahi,\nkami dengan segala hormatnya menjemput', 'kesyukuran\nke hadrat Ilahi, kami dengan\nsegala hormatnya menjemput').replace(/ ke majlis (perkahwinan|pertunangan|sarung cincin) anakanda/, ' ke majlis\n$1 anakanda'), vAdr = C.address.replace('Majlis, ', 'Majlis,<br>');
    const contacts = z => C.contacts.map(c => `${c[0]} &nbsp;·&nbsp; ${c[1]}`).join('<br>');
    const full = z => N.fb == null ? name(N.fa, z) : name(N.fa, z) + it(C.joiner, Math.max(V ? 29 : 21, z * .42), 'padding:3px 0') + name(N.fb, z);
    const who = z => N.fb == null ? '' : body(esc(C.parents), z, `font-family:${fo.cap2 || fo.body};letter-spacing:.06em`);

    // two groups per page/scene; the watermark sits in the clear strip between them
    const gap = V ? 30 : 26;
    const box = (id, a, b, html, al, pb = 0) => `<div class="abs grp" id="${id}" style="left:${P.x}px;width:${P.w}px;top:${a}px;height:${b - a}px;display:flex;flex-direction:column;align-items:center;justify-content:${al || 'center'};padding-bottom:${pb}px;box-sizing:border-box;text-align:center"><div class="inn" style="width:100%">${html}</div></div>`;
    const pair = (id, a, b, up) => box(id + 'a', P.top, mid - gap, a, D.alignTop) + box(id + 'b', mid + gap, P.bot, b, D.alignBot, up ? (P.bot - mid) * .24 : 0);
    const g = z => `<div style="height:${z}px"></div>`;
    const ev = C.event;

    const art = D.art(M, H, P, L);
    let html = `<svg width="0" height="0" style="position:absolute">${Art.defs()}</svg>` + art, txt = '';
    if (M === 'front') txt = pair('f', kick(27) + g(26) + cover(k.front || 104), dateRow(k.date || 74) + (D.frontNote ? g(24) + it(D.frontNote, 27) : ''), 1);
    const bk = k.bk || 1;
    if (M === 'back') txt = pair('b',
      bis(42) + g(9) + it(C.salam, 23 * bk) + g(10 * bk) + who(23) + g(10) + body(esc(C.invite), 21.5 * bk) + g(14) + full(k.back || 46),
      dateRow(48) + body(C.time, 25 * bk, 'margin-top:6px') + g(8) + body(`<b style="font-weight:600">${C.venue}</b><br>${C.address}`, 22 * bk) + g(10) + caps(C.progTitle || 'ATUR CARA MAJLIS', 17 * bk) + prog(21 * bk) + g(12)
      + `<div class="ln" style="display:flex;justify-content:center;align-items:center;gap:30px"><div>${qr(104)}<div style="font-family:${fo.body};font-size:15px;color:${col};margin-top:5px">${C.qrLabel}</div></div><div style="text-align:left;font-family:${fo.body};color:${col};font-size:${21 * bk}px;line-height:1.45"><div style="font-family:${fo.caps};letter-spacing:.16em;font-size:17px;color:${so}">HUBUNGI</div>${contacts()}<br><span style="font-size:18px;opacity:.85">RSVP sebelum [Tarikh Akhir RSVP]</span></div></div>` + g(10) + it(C.doa, 18.5 * bk, 'padding:0 7%;text-wrap:balance'));
    if (V) txt = pair('s1', kick(28) + g(30) + cover(k.video || k.front || 108), dateRow(k.date || 80), 1)
      + pair('s2', nofold(bis(54)) + g(12) + `<div class="nm0"><div class="fitz" style="display:inline-block;white-space:nowrap">${it(C.salam, 29)}</div></div>` + (N.fb ? g(14) + who(28) : '') + (N.fb == null && C.lead ? g(20) + it(C.lead, 34) : '') + (k.split ? '' : g(14) + nofold(body(esc(vInv), 28.5))), k.split ? nofold(body(esc(vInv), 29)) : full(k.vfull || 62))
      + (k.split ? pair('s3', full((k.vfull || 62) * 1.12), dateRow(74) + body(C.time, 33, 'margin-top:12px')) : '')
      + (k.split ? pair('s4', caps('TEMPAT', 24) + g(8) + nofold(body(`<b style="font-weight:600">${C.venue}</b><br>${vAdr}`, 32)), caps(C.progTitle || 'ATUR CARA MAJLIS', 24) + g(10) + prog(29))
        : pair('s3', dateRow(70) + body(C.time, 33, 'margin-top:12px') + g(20) + caps('TEMPAT', 24) + nofold(body(`<b style="font-weight:600">${C.venue}</b><br>${vAdr}`, 30.5)), caps(C.progTitle || 'ATUR CARA MAJLIS', 24) + g(10) + prog(29)))
      + pair(k.split ? 's5' : 's4', caps('HUBUNGI', 24) + nofold(body(contacts(), k.cz || 31, 'margin-top:8px')) + it('RSVP sebelum [Tarikh Akhir RSVP]', 27) + g(16) + `<div class="ln" style="display:flex;flex-direction:column;align-items:center">${qr(168)}<span style="font-family:${fo.body};font-size:23px;color:${col};margin-top:8px">${C.qrLabel}</span></div>`, it(C.doa, 29, 'text-wrap:balance'))
      + pair(k.split ? 's6' : 's5', caps(C.closing || 'JEMPUTAN IKHLAS', 25) + g(22) + couple((k.video || k.front || 108) * .86), dateRow(66) + g(18) + it('Terima kasih', 34), 1);
    const fx = D.over ? D.over(M, H, P, L) : '';
    html += `<div class="abs" style="left:0;top:0;width:${W}px;height:${H}px">${txt}</div>` + fx + `<div id="pt" class="abs" style="left:0;top:0;width:${W}px;height:${H}px"></div>`;
    html += `<div class="wm" style="top:${mid}px;left:${P.x}px;width:${P.w}px;font-size:${V ? 25 : 22}px;color:${T.wm || ac};opacity:${T.wmo || .5}">@paperlessstudio.co</div>`;
    document.body.innerHTML = `<div id="stage" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;zoom:${Z};overflow:hidden">${html}</div>`;

    const fit = () => {
      document.querySelectorAll('.grp').forEach(b => {
        const B = b.getBoundingClientRect(), inn = b.firstElementChild;
        inn.querySelectorAll('.fitz').forEach(s => { const w = s.getBoundingClientRect().width; if (w > B.width) s.style.zoom = B.width / w; });
        inn.querySelectorAll('.fit').forEach(s => { const w = s.getBoundingClientRect().width, mx = B.width * .97; if (w > mx) { const e = s.parentElement; e.style.fontSize = parseFloat(e.style.fontSize) * mx / w + 'px'; } });
        for (let i = 0; i < 4; i++) { const cs = B.height * (1 - (parseFloat(b.style.paddingBottom) || 0) / parseFloat(b.style.height)), h = inn.getBoundingClientRect().height; if (h > cs * 1.002) { inn.style.zoom = (parseFloat(inn.style.zoom || 1) * cs / h * .995).toFixed(4); } }
        if (parseFloat(inn.style.zoom || 1) < .8) console.error('tight group ' + b.id + ' ' + inn.style.zoom);
      });
    };
    document.fonts.load("20px Amiri", 'ب').then(() => Promise.all([...document.fonts].map(x => x.status === 'loading' ? x.loaded : 0))).then(() => document.fonts.ready).then(() => { fit(); if (V) animate(D, H, P); window.__ready = true; });
  }

  function animate(D, H, P) {
    const Tt = D.music.T, t0 = D.open || 1.8; TL.duration = Tt; window.MUSIC = D.music;
    const mo = {
      grow: { o: 0, s: .3, r: -14 }, fade: { o: 0 }, rise: { o: 0, y: 160 }, up: { y: 900 }, drop: { o: 0, y: -260 }, left: { o: 0, x: -340 }, right: { o: 0, x: 340 }, bloom: { o: 0, s: .72, b: 6 }, zoom: { o: 0, s: 1.12 }, growY: { sy: 0, o: 0 }, dropY: { sy: 0, o: 0 }, wipe: { clipR: 1 }, wipeD: { clipB: 1 }, none: {},
    };
    layers.forEach(({ id, o }, i) => {
      const el = document.getElementById(id), from = o.from || mo[o.m || 'fade'], to = {}; Object.keys(from).forEach(k => to[k] = (k[0] === 's' && k !== 'soft') || k === 'o' ? 1 : 0); Object.assign(to, o.to || {});
      TL.add(el, o.t || 0, o.d || 1.8, from, to, o.e || (o.m === 'grow' ? 'back' : 'out'));
      const a = o.amp || 1, sp = o.sp || .7, ph = i * 1.7;
      if (o.loop === 'sway') TL.loop(el, t => ({ r: Math.sin(t * sp + ph) * a }));
      if (o.loop === 'bob') TL.loop(el, t => ({ y: Math.sin(t * sp + ph) * a }));
      if (o.loop === 'drift') TL.loop(el, t => ({ x: Math.sin(t * sp * .5 + ph) * a, y: Math.cos(t * sp * .4 + ph) * a * .4 }));
      if (o.loop === 'breathe') TL.loop(el, t => ({ s: 1 + Math.sin(t * sp + ph) * .008 * a }));
      if (o.loop === 'fly') TL.loop(el, t => ({ x: Math.sin(t * sp + ph) * a, y: Math.sin(t * sp * 1.7 + ph) * a * .5, r: Math.sin(t * sp * 1.3 + ph) * 4 }));
      if (o.loop === 'twinkle') TL.loop(el, t => ({ o: .62 + .38 * Math.sin(t * sp * 2 + ph) }));
    });
    const NS = D.k && D.k.split ? 6 : 5, cut = (NS === 6 ? [t0, .21, .39, .555, .725, .885] : [t0, .25, .5, .73, .885]).map((q, i) => i ? q * Tt : q), end = i => i < NS - 1 ? cut[i + 1] - .75 : null;
    const styles = { rise: { o: 0, y: 26 }, blur: { o: 0, b: 9 }, soft: { o: 0, s: .94 }, side: { o: 0, x: -34 }, drop: { o: 0, y: -24 } };
    const out = { o: 0, y: D.txtIn === 'drop' ? 14 : -14 };
    for (let i = 0; i < NS; i++) {
      const ls = [...document.querySelectorAll(`#s${i + 1}a .ln, #s${i + 1}b .ln`)], span = Math.min(2.6, ls.length * .32);
      ls.forEach((e, j) => {
        const t = cut[i] + j / Math.max(1, ls.length) * span;
        if (e.classList.contains('nm') && D.write !== false) { e.style.padding = '0 60px'; e.style.margin = '0 -60px'; TL.add(e, t, 1.7, { clipR: 1, o: 1 }, { clipR: 0 }, 'inout'); TL.set(e, { clipT: -.6, clipB: -.6 }); if (end(i) != null) TL.add(e, end(i), .7, { o: 1, y: 0 }, out, 'inout'); TL.add(e, 0, 0, { o: 0 }, { o: 0 }); TL.add(e, t - .01, .01, { o: 0 }, { o: 1 }); }
        else { const fr = styles[D.txtIn || 'rise']; const bk = {}; Object.keys(fr).forEach(q => bk[q] = q === 'o' || q === 's' ? 1 : 0); TL.add(e, t, 1.1, fr, bk, 'out'); if (end(i) != null) TL.add(e, end(i), .7, { o: 1 }, out, 'inout'); }
      });
    }
    (D.parts || []).forEach(p => TL.particles(document.getElementById('pt'), p.n, Object.assign({ w: 1000, h: H, start: .6, seed: 7 }, p)));
    if (D.motion) D.motion(TL, Tt, H);
    TL.seek(0);
  }
  window.Stage = { run, L, W, H, V, M };
})();
