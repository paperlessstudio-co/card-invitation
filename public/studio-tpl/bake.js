// Shared by the production templates: turns an SVG drawing that carries the customer's text (a seal with their
// initials, an envelope with their names…) into a PNG picture, the same way the catalogue artwork was made
// (the SVG screenshotted at 2×), so the animation only moves a picture and stays fast to render.
// The SVG is drawn as an image, so its fonts and pictures are put inside it as data: links first.
(() => {
  const cache = new Map();
  const dataUrl = (url) => {
    if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.blob(); })
      .then((b) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); })));
    return cache.get(url);
  };
  /** fonts: [[family, style, weight, file], …]: a bare file name is in studio-tpl/fonts/, a path is relative to the page. */
  window.bakeSVG = async (svg, { fonts = [], scale = 2, base = '' } = {}) => {
    const faces = await Promise.all(fonts.map(async ([family, style, weight, file]) =>
      `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};src:url(${await dataUrl(new URL(file.includes('/') ? file : '../fonts/' + file, location.href).href)}) format('woff2')}`));
    let s = svg.replace(/(<svg\b[^>]*>)/, `$1<style>${faces.join('')}</style>`);
    for (const ref of new Set([...s.matchAll(/href="((?!data:|#)[^"]+)"/g)].map((m) => m[1]))) {
      const d = await dataUrl(new URL(base + ref, location.href).href);
      s = s.split(`href="${ref}"`).join(`href="${d}"`);
    }
    const w = +s.match(/<svg\b[^>]*\bwidth="([\d.]+)"/)[1], h = +s.match(/<svg\b[^>]*\bheight="([\d.]+)"/)[1];
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    await img.decode();
    const c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  };
})();
