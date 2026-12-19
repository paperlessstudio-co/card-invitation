// E06 Engagement Coquette Pink Ribbon: the order's text in the shape of the design's own src/details.js
// (branch claude/gracious-franklin-uv24wf). Read from window.ORDER (renderer) or a base64 JSON #hash (Studio Manager preview).
(function () {
  const DATA = window.ORDER || JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(decodeURIComponent(location.hash.slice(1))), (ch) => ch.charCodeAt(0))));
  const O = DATA.card;
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const MONTHS = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
  const mi = MONTHS.indexOf(O.month) + 1;
  const dd2 = String(O.dd).padStart(2, '0'), mm2 = String(mi).padStart(2, '0');
  const label = O.event_label || 'Majlis Pertunangan';
  const engagement = /tunang/i.test(label);
  const [t1, t2] = O.times || [];
  const child = O.child || 'puteri';
  window.DETAILS = {
    bismillah: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
    salam: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ',
    eventEn: engagement ? 'The Engagement of' : 'The Wedding of',
    eventMs: esc(label), eventUp: esc(label.toUpperCase()),
    bride: { short: esc(O.short[0]), full: esc(O.first.name) },
    groom: { short: esc(O.short[1]), full: esc(O.second.name) },
    mono: [esc(O.monogram[0]), esc(O.monogram[1])],
    initials: `${esc(O.monogram[0])}<em>&amp;</em>${esc(O.monogram[1])}`,
    brideParents: O.hosts.filter(Boolean).map((h) => esc(h.toUpperCase())),
    groomParents: (O.parents2 || []).filter(Boolean).map((h) => esc(h.toUpperCase())),
    child: esc(child), otherChild: /puteri/i.test(child) ? 'putera' : 'puteri',
    day: esc(String(O.day).toUpperCase()),
    dd: esc(String(+O.dd || O.dd)),
    month: esc(String(O.month).toUpperCase()), year: esc(O.yyyy),
    dateDots: mi ? `${dd2} · ${mm2} · ${esc(O.yyyy)}` : esc(`${O.dd} ${O.month} ${O.yyyy}`),
    dateShort: mi ? `${dd2}.${mm2}.${esc(O.yyyy)}` : esc(`${O.dd} ${O.month} ${O.yyyy}`),
    time: t1 ? esc(String(t1[1]).toUpperCase()) : '',
    time2: t2 ? esc([t2[0], t2[1]].filter(Boolean).join(' · ').toUpperCase()) : '',
    venueName: esc(O.venue_short), venueUp: esc(String(O.venue_short).toUpperCase()),
    address: (O.venue || []).map(esc).join('<br>'),
    doa: engagement ? [
      'Ya Allah, berkatilah ikatan pertunangan ini.',
      'Satukanlah hati mereka dalam kasih sayang,',
      'kejujuran dan ketaatan kepada-Mu.',
      'Permudahkanlah perjalanan mereka',
      'menuju pernikahan yang Engkau redhai,',
      'dan kurniakanlah sakinah, mawaddah',
      'dan rahmah sepanjang hayat.',
    ] : [
      'Ya Allah, berkatilah perkahwinan ini.',
      'Satukanlah hati mereka dalam kasih sayang,',
      'kejujuran dan ketaatan kepada-Mu.',
      'Permudahkanlah perjalanan mereka',
      'membina rumah tangga yang Engkau redhai,',
      'dan kurniakanlah sakinah, mawaddah',
      'dan rahmah sepanjang hayat.',
    ],
    amin: 'Aamiin Ya Rabbal ‘Alamin',
    thanks: 'Terima kasih atas doa &amp; kehadiran',
  };
  // Lines to shrink when wider than `max` layout px (offsetWidth: the page may be scaled on screen), keeping their centre.
  // fitLine() marks them while the page is built; fitAll() measures once every font has loaded.
  const FIT = [];
  window.fitLine = (el, max) => { FIT.push([el, max]); return el; };
  window.fitAll = async () => {
    await Promise.all([...document.fonts].map((f) => f.load().catch(() => {})));
    await document.fonts.ready;
    for (const [el, max] of FIT) fit(el, max);
  };
  const fit = (el, max) => {
    const d = el.firstElementChild || el;
    const flex = getComputedStyle(d).display.includes('flex');
    d.style.display = flex ? 'inline-flex' : 'inline-block';
    d.style.whiteSpace = 'nowrap';
    const w = d.offsetWidth;
    if (w <= max) return;
    d.style.transform = `scale(${(max / w).toFixed(4)})`; d.style.transformOrigin = '50% 50%';
    const room = el.clientWidth; // a line wider than its box would start at the left edge: centre it with equal negative margins
    if (w > room) d.style.marginLeft = d.style.marginRight = `${((room - w) / 2).toFixed(1)}px`;
  };
})();
