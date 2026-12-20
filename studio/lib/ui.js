/* shared layout helpers */
window.T = function (id, y, html, css = '', cls = '') {
  return `<div class="abs" style="left:0;width:100%;top:${y}px;transform:translateY(-50%)"><div id="${id}" class="anim c ${cls}" style="${css}">${html}</div></div>`;
};
window.sepLine = function (w, c, k = 1, sw = 2) {
  return `<svg width="${w}" height="${30 * k}" viewBox="${-w / 2} -15 ${w} 30" style="margin:0 auto;display:block"><path d="M${-w / 2} 0 L${-40} 0 M40 0 L${w / 2} 0" stroke="${c}" stroke-width="${sw}" opacity=".7"/><path d="M0 -12 L12 0 L0 12 L-12 0Z" fill="${c}"/><circle cx="-26" r="4" fill="${c}"/><circle cx="26" r="4" fill="${c}"/></svg>`;
};
window.sparkleSVG = function (x, y, L, op = 1, col = '#ffffff') {
  const id = 'sg' + Math.round(x) + '_' + Math.round(y) + '_' + Math.round(L);
  return `<svg class="abs" style="left:${x - L}px;top:${y - L}px;opacity:${op}" width="${L * 2}" height="${L * 2}" viewBox="${-L} ${-L} ${L * 2} ${L * 2}">
    <defs><radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity=".95"/><stop offset=".25" stop-color="${col}" stop-opacity=".35"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient></defs>
    <circle r="${L * 0.45}" fill="url(#${id})"/>
    <path d="M0 ${-L} Q${L * 0.05} ${-L * 0.05} ${L} 0 Q${L * 0.05} ${L * 0.05} 0 ${L} Q${-L * 0.05} ${L * 0.05} ${-L} 0 Q${-L * 0.05} ${-L * 0.05} 0 ${-L}Z" fill="${col}"/>
    <path d="M0 ${-L * 0.5} Q${L * 0.04} ${-L * 0.04} ${L * 0.5} 0 Q${L * 0.04} ${L * 0.04} 0 ${L * 0.5} Q${-L * 0.04} ${L * 0.04} ${-L * 0.5} 0 Q${-L * 0.04} ${-L * 0.04} 0 ${-L * 0.5}Z" fill="${col}" transform="rotate(45)"/></svg>`;
};
/* place an SVG drawing whose local origin lands at page (x,y), scaled by k */
window.place = function (inner, x, y, k, W = 1400, H = 1600, ox = 700, oy = 600, filter = 'softshadow', paint = 'paint') {
  return `<svg class="abs" style="left:${x - ox * k}px;top:${y - oy * k}px" width="${W * k}" height="${H * k}" viewBox="0 0 ${W} ${H}">${Art.defs()}<g transform="translate(${ox} ${oy})" ${filter ? `filter="url(#${filter})"` : ''}><g ${paint ? `filter="url(#${paint})"` : ''}>${inner}</g></g></svg>`;
};
/* full-page wrapper so a placed drawing can be animated around a pivot */
window.wrap = function (id, inner, px, py, w, h) {
  return `<div id="${id}" class="abs anim" style="left:0;top:0;width:${w}px;height:${h}px;transform-origin:${px}px ${py}px">${inner}</div>`;
};
window.wmLayer = function (M, cfg) {
  // cfg: {front:y, back:y, video:y, color, op, fs:{front,back,video}}
  const fs = cfg.fs || { front: 56, back: 46, video: 26 };
  if (M === 'wm-front') return `<div class="wm" style="top:${cfg.front}px;font-size:${fs.front}px;color:${cfg.color};opacity:${cfg.op}">@paperlessstudio.co</div>`;
  if (M === 'wm-back') return `<div class="wm" style="top:${cfg.back}px;font-size:${fs.back}px;color:${cfg.color};opacity:${cfg.op}">@paperlessstudio.co</div>`;
  if (M === 'wm-video') return `<div class="wm" style="top:${cfg.video}px;font-size:${fs.video}px;color:${cfg.color};opacity:${cfg.op}">@paperlessstudio.co</div>`;
  return '';
};
window.pageSize = function (M) {
  if (M === 'video' || M === 'wm-video') Studio.size(1080, 1920); else Studio.size(2480, 3508);
};
