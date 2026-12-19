import * as d1 from './d1.js';
import * as d2 from './d2.js';
const MODS = { d1, d2 };
const FONTS = ['600 40px Caveat','700 40px "Playfair Display"','600 40px "Playfair Display"','italic 700 40px "Playfair Display"','italic 600 40px "Playfair Display"','40px "Pinyon Script"','40px "Great Vibes"','500 40px "Cormorant Garamond"','italic 500 40px "Cormorant Garamond"','600 40px "Cormorant Garamond"','italic 600 40px "Cormorant Garamond"','700 40px "Cormorant Garamond"','500 40px Cinzel','600 40px Cinzel','700 40px Cinzel','400 40px Amiri','700 40px Amiri'];
window.ready = (async () => { for (const f of FONTS) await document.fonts.load(f, f.includes('Amiri') ? 'سلام' : 'Aa'); return true; })();
window.renderStatic = async (d, page, W, H) => {
  await window.ready;
  const c = document.getElementById('c'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const S = MODS[d].build(W, H, page, window.QR);
  S.renderStatic(ctx);
  return c.toDataURL('image/png');
};
let V = null;
window.videoInit = async (d, W, H) => {
  await window.ready;
  const c = document.getElementById('c'); c.width = W; c.height = H;
  const S = MODS[d].build(W, H, 'video', window.QR);
  await S.prepare();
  V = { S, c, ctx: c.getContext('2d'), len: MODS[d].VIDEO_LEN };
  return V.len;
};
window.videoFrame = (t, q = 0.93) => { V.S.frame(V.ctx, t); return V.c.toDataURL('image/jpeg', q); };
