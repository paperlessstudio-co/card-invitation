// Turn each still artwork layer of a video page into a cropped bitmap (at 1.5x), so frames only move pictures instead of redrawing filters.
export async function bake(b, p, url) {
  const M = 300, Z = 1.08, K = 1.5, q = await b.newPage({ viewport: { width: Math.ceil((1000 + 2 * M) * Z), height: Math.ceil((1777.78 + 2 * M) * Z) }, deviceScaleFactor: K });
  await q.goto(url); await q.waitForFunction(() => window.__ready, null, { timeout: 45000 });
  const ids = await q.evaluate(M => {
    document.documentElement.style.background = document.body.style.background = 'transparent'; for (const e of [document.documentElement, document.body]) { e.style.width = e.style.height = '100%'; }
    const s = document.getElementById('stage'); s.style.overflow = 'visible'; s.style.left = s.style.top = M + 'px';
    const out = []; [...s.children].forEach(e => { if (/^L\d+$/.test(e.id)) { if (!e.__draw) out.push(e.id); e.style.transform = 'none'; e.style.filter = 'none'; e.style.clipPath = 'none'; } if (e.tagName !== 'svg') e.style.opacity = 0; });
    return out;
  }, M);
  for (const id of ids) {
    await q.evaluate(id => { document.getElementById(id).style.opacity = 1; }, id);
    const png = await q.screenshot({ type: 'png', omitBackground: true, timeout: 120000 });
    await q.evaluate(id => { document.getElementById(id).style.opacity = 0; }, id);
    await p.evaluate(async ({ id, d, M, u }) => {
      const im = new Image(); im.src = 'data:image/png;base64,' + d; await im.decode();
      const c = document.createElement('canvas'), W = c.width = im.width, H = c.height = im.height, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const a = x.getImageData(0, 0, W, H).data;
      let l = W, t = H, r = -1, bt = -1; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (a[(j * W + i) * 4 + 3] > 0) { if (i < l) l = i; if (i > r) r = i; if (j < t) t = j; if (j > bt) bt = j; }
      const el = document.getElementById(id); if (r < 0) { el.innerHTML = ''; return; }
      const e = document.createElement('canvas'); e.width = r - l + 1; e.height = bt - t + 1; e.getContext('2d').drawImage(im, -l, -t); const n = new Image(); n.src = e.toDataURL('image/png'); await n.decode();
      n.style.cssText = `position:absolute;display:block;left:${l / u - M}px;top:${t / u - M}px;width:${e.width / u}px;height:${e.height / u}px;max-width:none`; el.replaceChildren(n);
    }, { id, d: png.toString('base64'), M, u: Z * K });
  }
  await q.close();
}
