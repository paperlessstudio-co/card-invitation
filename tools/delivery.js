// Shared delivery settings: file names and the draft watermark.
// Draft and final renders use the same template; the only difference is the watermark overlay.
const path = require('path');
const WATERMARK = 'PREVIEW • paperlessstudio.co';

function parseMode(args) {
  const i = args.indexOf('--mode');
  const mode = i >= 0 ? args[i + 1] : 'draft';
  if (!['draft', 'final'].includes(mode)) throw new Error('--mode must be draft or final');
  return mode;
}

function outName(order, kind, mode, ext) {
  const code = order.order;
  const label = kind === 'video' ? 'Video' : 'Card Invitation';
  return mode === 'draft' ? `DRAFT_${code}_${label}.${ext}` : `${code}_${label}_FINAL.${ext}`;
}

function outDir(orderDir, mode) { return path.join(orderDir, 'output', mode); }

// Small, subtle pill at the bottom centre; readable on both cream and wine scenes.
// `fontPx`/`bottomPx` are in the page's CSS pixels.
async function addWatermark(page, { fontPx, bottomPx }) {
  await page.evaluate(([text, fontPx, bottomPx]) => {
    const d = document.createElement('div');
    d.id = 'ps-watermark';
    d.textContent = text;
    Object.assign(d.style, {
      position: 'fixed', left: '50%', bottom: bottomPx + 'px', transform: 'translateX(-50%)', zIndex: 2147483647,
      fontFamily: "'Jost', sans-serif", fontWeight: 400, fontSize: fontPx + 'px', letterSpacing: '.18em',
      color: 'rgba(255,248,236,.82)', background: 'rgba(40,10,16,.30)', padding: `${fontPx * .35}px ${fontPx * 1.1}px`,
      borderRadius: fontPx * 2 + 'px', whiteSpace: 'nowrap', pointerEvents: 'none', opacity: .78,
    });
    document.body.appendChild(d);
  }, [WATERMARK, fontPx, bottomPx]);
}

module.exports = { WATERMARK, parseMode, outName, outDir, addWatermark };
