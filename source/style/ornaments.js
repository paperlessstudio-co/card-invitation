// Shared vector ornaments (dividers, panel border, butterflies, monogram) used by video + card.
const ORN = {};

// thin gold rule with a 4-point star in the middle (echoes the reference divider)
ORN.divider = (w = 420, opts = {}) => {
  const h = 28, c = w / 2, gap = opts.gap ?? 26, col = opts.color || '#a87a3b';
  const star = (x, y, r) => `M${x},${y - r} Q${x + r * .18},${y - r * .18} ${x + r},${y} Q${x + r * .18},${y + r * .18} ${x},${y + r} Q${x - r * .18},${y + r * .18} ${x - r},${y} Q${x - r * .18},${y - r * .18} ${x},${y - r}Z`;
  return `<svg class="dv" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <line class="dl" x1="${c - gap}" y1="${h / 2}" x2="2" y2="${h / 2}" stroke="${col}" stroke-width="1.6" stroke-linecap="round" pathLength="1"/>
    <line class="dl" x1="${c + gap}" y1="${h / 2}" x2="${w - 2}" y2="${h / 2}" stroke="${col}" stroke-width="1.6" stroke-linecap="round" pathLength="1"/>
    <circle class="dd" cx="${c - gap - 8}" cy="${h / 2}" r="2.2" fill="${col}"/><circle class="dd" cx="${c + gap + 8}" cy="${h / 2}" r="2.2" fill="${col}"/>
    <path class="ds" d="${star(c, h / 2, 12)}" fill="#fffaf2" stroke="${col}" stroke-width="1.4" style="transform-origin:${c}px ${h / 2}px"/>
  </svg>`;
};

// frosted panel double border (white outer + gold hairline inner)
ORN.PANEL_D = 'M0,200 C0,90 170,22 340,8 Q390,-4 440,8 C610,22 780,90 780,200 L780,930 C780,960 760,972 730,975 L470,990 Q410,996 390,1020 Q370,996 310,990 L50,975 C20,972 0,960 0,930 Z';
ORN.panelBorder = () => `<svg class="border" width="780" height="1020" viewBox="0 0 780 1020">
  <defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7b06a"/><stop offset=".5" stop-color="#b8873f"/><stop offset="1" stop-color="#d7b06a"/></linearGradient></defs>
  <path class="pb1" d="${ORN.PANEL_D}" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="3" pathLength="1"/>
  <path class="pb2" d="${ORN.PANEL_D}" fill="none" stroke="url(#pg)" stroke-width="1.6" pathLength="1" transform="translate(16 18) scale(${748 / 780} ${980 / 1020})"/>
</svg>`;

// pastel butterfly (wings flap via .wl/.wr scaleX)
ORN.butterfly = (hue = 'pink') => {
  const pal = hue === 'pink' ? ['#fbd3dd', '#f2a3b8', '#e9d3f3', '#c98fa6'] : hue === 'blue' ? ['#dbe8fb', '#a9c3ee', '#f6d9e6', '#8aa3cf'] : ['#efe0fb', '#cdb1ec', '#fbd8e3', '#a98bc9'];
  const wing = (s) => `<g class="${s > 0 ? 'wr' : 'wl'}" style="transform-origin:50px 50px">
     <path d="M50,48 C${50 + s * 8},20 ${50 + s * 40},8 ${50 + s * 44},26 C${50 + s * 47},40 ${50 + s * 30},50 50,52Z" fill="url(#bw${hue})" stroke="${pal[3]}" stroke-width="1.2"/>
     <path d="M50,52 C${50 + s * 30},54 ${50 + s * 40},74 ${50 + s * 28},82 C${50 + s * 18},88 ${50 + s * 6},70 50,56Z" fill="${pal[2]}" stroke="${pal[3]}" stroke-width="1.2"/>
     <circle cx="${50 + s * 30}" cy="27" r="3.2" fill="#fff" opacity=".85"/><circle cx="${50 + s * 22}" cy="70" r="2.4" fill="#fff" opacity=".8"/></g>`;
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" style="overflow:visible">
    <defs><linearGradient id="bw${hue}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${pal[0]}"/><stop offset="1" stop-color="${pal[1]}"/></linearGradient></defs>
    ${wing(-1)}${wing(1)}
    <ellipse cx="50" cy="55" rx="2.6" ry="15" fill="#7a5238"/>
    <path d="M49,41 Q44,30 40,27 M51,41 Q56,30 60,27" stroke="#7a5238" stroke-width="1.1" fill="none" stroke-linecap="round"/>
  </svg>`;
};

// interlocked "AA" monogram built from Great Vibes outlines (strokes can be line-drawn)
ORN.monogram = () => {
  const A = window.GLYPHS['A'].d;
  const g = (tf) => `<g transform="${tf}"><path class="mf" d="${A}" fill="url(#mg)"/><path class="ms" d="${A}" fill="none" stroke="#a8762f" stroke-width="6" pathLength="1"/></g>`;
  return `<svg id="mono" viewBox="-30 -830 960 940" width="560" height="548" style="overflow:visible">
    <defs><linearGradient id="mg" x1="0" y1="-800" x2="0" y2="80" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#d4a85e"/><stop offset=".55" stop-color="#a8762f"/><stop offset="1" stop-color="#c79a52"/></linearGradient></defs>
    ${g('translate(0,0)')}${g('translate(330,60) scale(.82)')}
  </svg>`;
};
