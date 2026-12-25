import * as O from '../lib/orn.mjs';
import { svg, block, at, paper, sample, foilText, W, H } from '../lib/kit.mjs';
import { rng } from '../lib/rng.mjs';

const BRD = (n) => `BRD-00${n}`;

export default [
  /* ------------------------------------------------------------ BRD-001 */
  {
    code: BRD(1), slug: 'bow-and-blush', name: 'Bow & Blush', collection: 'bridal-events',
    concept: 'Bridal Shower',
    description: 'An oversized painted satin bow crowns a soft scalloped panel, paired with a romantic italic serif. Sweet, feminine and made for showers and bridal teas.',
    styles: ['Romantic', 'Pastel', 'Playful'], tone: 'blush', lang: 'English',
    fonts: ['Playfair Display', 'Allura', 'Jost'],
    colourways: [
      { name: 'Ballet Pink', tone: 'blush', c: { paper: '#f2d3d0', panel: '#fdf7f4', bow: '#e6aaa6', dark: '#c27c78', ink: '#5a2f33', soft: '#a06a6c' } },
      { name: 'Powder Blue', tone: 'blue', c: { paper: '#d4e1ea', panel: '#fbfcfc', bow: '#a9c2d6', dark: '#6f93b0', ink: '#2c3f55', soft: '#64809b' } },
      { name: 'Sage Satin', tone: 'sage', c: { paper: '#dae2d1', panel: '#fbfbf6', bow: '#b7c6a6', dark: '#8a9e78', ink: '#34432c', soft: '#6f8060' } },
    ],
    mockup: { surface: 'satin', props: ['pearls', 'bow', 'ribbon'], envelope: 'blush' },
    video: { style: 'playful' },
    render(c) {
      return {
        css: `
        .t{font-family:'Jost';font-size:16px;letter-spacing:.46em;text-transform:uppercase;color:${c.soft}}
        .h{font-family:'Playfair Display';font-style:italic;font-size:96px;line-height:1;color:${c.ink}}
        .n{font-family:'Allura';font-size:120px;line-height:1;color:${c.dark}}
        .s{font-family:'Playfair Display';font-size:26px;line-height:1.6;color:${c.ink}}
        .d{font-family:'Jost';font-size:20px;letter-spacing:.3em;text-transform:uppercase;color:${c.ink}}`,
        html: paper({ grain: .05 }) +
          svg(`<path d="${O.scallopPath(90, 250, 820, 1060, 41)}" fill="${c.panel}"/><rect x="128" y="288" width="744" height="984" fill="none" stroke="${c.bow}" stroke-width="1.2"/>`, { l: 1 }) +
          svg(at(500, 250, O.bow({ s: 3.2, color: c.bow, dark: c.dark }), { filter: 'wc' }), { l: 2 }) +
          block(`<div class="t">Please join us for a</div>`, { top: 560, l: 3, cls: 'center' }) +
          block(`<div class="h">Bridal Shower</div>`, { top: 610, l: 3, cls: 'center' }) +
          block(`<div class="s" style="font-style:italic">honouring the bride-to-be</div>`, { top: 735, l: 4, cls: 'center' }) +
          block(`<div class="n">Amira</div>`, { top: 780, l: 4, cls: 'center' }) +
          block(`<div class="d">Saturday · 3 April 2027 · 3 pm</div>`, { top: 960, l: 5, cls: 'center' }) +
          block(`<div class="s">The Tea Room at Rumah Bunga, Ampang<br>Hosted by her bridesmaids</div>`, { top: 1015, l: 5, cls: 'center' }) +
          sample(c.ink, 'bottom:150px'),
      };
    },
  },
  /* ------------------------------------------------------------ BRD-002 */
  {
    code: BRD(2), slug: 'pop-the-bubbly', name: 'Pop the Bubbly', collection: 'bridal-events',
    concept: 'Hen Party / Bachelorette',
    description: 'Clinking coupes, sparkles and a bold display serif on a rich berry ground. Fun, flirty and fabulous for a hen night or bachelorette weekend.',
    styles: ['Playful', 'Modern', 'Luxe'], tone: 'maroon', lang: 'English',
    fonts: ['DM Serif Display', 'Birthstone', 'Jost'],
    colourways: [
      { name: 'Berry Fizz', tone: 'maroon', c: { paper: '#7a2e45', ink: '#fbe9e4', soft: '#f1bfc0', g1: '#d8b06d', g2: '#f8e3b5', g3: '#aa8044' } },
      { name: 'Hot Pink', tone: 'rose', c: { paper: '#e7849b', ink: '#3b1424', soft: '#fff0f2', g1: '#fff2f3', g2: '#ffffff', g3: '#f8d0d7' } },
      { name: 'Noir Glam', tone: 'mono', c: { paper: '#1c1a1c', ink: '#f6ebe5', soft: '#d8b9be', g1: '#d1aa6b', g2: '#f6e1b0', g3: '#a37c43' } },
    ],
    mockup: { surface: 'velvet', props: ['confetti-gold', 'ribbon', 'pearls'], envelope: 'jewel' },
    video: { style: 'playful' },
    render(c) {
      const R = rng(22);
      let sp = '';
      for (let i = 0; i < 40; i++) { const x = R.range(60, 940), y = R.range(60, 1340); if (x > 150 && x < 850 && y > 500 && y < 1260) continue; sp += at(x.toFixed(0), y.toFixed(0), O.sparkle({ r: R.range(6, 18), color: c.g2 }), { op: R.range(.5, 1).toFixed(2) }); }
      if (0) sp += at(R.range(60, 940).toFixed(0), R.range(60, 1340).toFixed(0), O.sparkle({ r: R.range(6, 18), color: c.g2 }), { op: R.range(.5, 1).toFixed(2) });
      return {
        css: `
        .t{font-family:'Jost';font-size:17px;letter-spacing:.46em;text-transform:uppercase;color:${c.soft}}
        .h{font-family:'DM Serif Display';font-size:118px;line-height:.95;color:${c.ink}}
        .h i{font-family:'Birthstone';font-style:normal;font-size:120px;${foilText(c.g1, c.g2, c.g3)}}
        .s{font-family:'Jost';font-size:22px;letter-spacing:.2em;text-transform:uppercase;line-height:1.9;color:${c.ink}}
        .k{font-family:'Birthstone';font-size:64px;color:${c.soft}}`,
        html: paper({ grain: .05, dark: true }) + svg(sp, { l: 1 }) +
          svg(at(420, 250, O.coupe({ s: 2.2, color: c.g1, sw: 1.6 }), { r: 18 }) + at(580, 250, O.coupe({ s: 2.2, color: c.g1, sw: 1.6 }), { r: -18 }) + at(500, 180, O.sparkle({ r: 26, color: c.g2 })), { l: 2 }) +
          block(`<div class="t">Calling all the girls</div>`, { top: 530, l: 3, cls: 'center' }) +
          block(`<div class="h">Last Fling<br><i>before the</i><br>Ring</div>`, { top: 585, l: 4, cls: 'center' }) +
          block(`<div class="k">for Diana</div>`, { top: 960, l: 5, cls: 'center' }) +
          block(`<div class="s">Friday 21 May 2027 · 9 pm<br>Velvet Room, Bukit Bintang<br>Dress code: all things sparkle</div>`, { top: 1060, l: 6, cls: 'center' }) +
          sample(c.soft, 'bottom:50px'),
      };
    },
  },
  /* ------------------------------------------------------------ BRD-003 */
  {
    code: BRD(3), slug: 'lemon-luncheon', name: 'Lemon Luncheon', collection: 'bridal-events',
    concept: 'Bridal Luncheon / Bridesmaid',
    description: 'Painted lemons and leaves with a hand-tiled border — a sunny, Mediterranean mood for a bridal luncheon, garden brunch or bridesmaid proposal.',
    styles: ['Illustrated', 'Botanical', 'Playful'], tone: 'blue', lang: 'English',
    fonts: ['Young Serif', 'Petit Formal Script', 'Outfit'],
    colourways: [
      { name: 'Amalfi Blue', tone: 'blue', c: { paper: '#fbf8f0', tile: '#3d6aa6', tile2: '#dce6f2', ink: '#24406a', soft: '#5d7aa3', lemon: '#f2d35f', dark: '#d9b43c', leaf: '#6f9058' } },
      { name: 'Olive Terrace', tone: 'sage', c: { paper: '#f9f6ec', tile: '#6c7f4a', tile2: '#e3e8d4', ink: '#3b4627', soft: '#6f7d55', lemon: '#f0d468', dark: '#d1ad3b', leaf: '#6f8a52' } },
      { name: 'Terracotta Sun', tone: 'mocha', c: { paper: '#fbf5ec', tile: '#b5603f', tile2: '#f3dfd1', ink: '#6a3322', soft: '#a2684e', lemon: '#f1cf5c', dark: '#d6a93a', leaf: '#7f8f55' } },
    ],
    mockup: { surface: 'linen', props: ['lemon', 'ribbon', 'twine'], envelope: 'paper-white' },
    video: { style: 'cinematic' },
    render(c) {
      let tiles = '';
      const t = 50;
      const tile = (x, y) => `<g transform="translate(${x},${y})"><rect width="${t}" height="${t}" fill="${c.tile2}"/><path d="M${t / 2},4 L${t - 4},${t / 2} L${t / 2},${t - 4} L4,${t / 2}Z" fill="none" stroke="${c.tile}" stroke-width="1.4"/><circle cx="${t / 2}" cy="${t / 2}" r="5" fill="${c.tile}"/><path d="M0,0 l8,0 l-8,8Z M${t},0 l-8,0 l8,8Z M0,${t} l8,0 l-8,-8Z M${t},${t} l-8,0 l8,-8Z" fill="${c.tile}"/></g>`;
      for (let x = 0; x < W; x += t) { tiles += tile(x, 0) + tile(x, H - t); }
      for (let y = t; y < H - t; y += t) { tiles += tile(0, y) + tile(W - t, y); }
      const L = (x, y, r, s) => at(x, y, O.lemon({ s, color: c.lemon, dark: c.dark, leaf: c.leaf }), { r });
      return {
        css: `
        .t{font-family:'Outfit';font-size:17px;letter-spacing:.44em;text-transform:uppercase;color:${c.soft}}
        .h{font-family:'Young Serif';font-size:84px;line-height:1.02;color:${c.ink}}
        .n{font-family:'Petit Formal Script';font-size:52px;color:${c.soft}}
        .s{font-family:'Outfit';font-weight:300;font-size:25px;line-height:1.7;color:${c.ink}}`,
        html: paper({ grain: .05 }) + svg(tiles, { l: 1 }) +
          svg(`<g filter="url(#soft)">${L(210, 250, -30, 1.7)}${L(330, 190, 20, 1.2)}${at(250, 330, O.lemonSlice({ r: 38, rind: c.lemon, flesh: '#f8e7a8' }))}${L(790, 1150, 150, 1.6)}${L(680, 1210, 200, 1.1)}${at(830, 1040, O.lemonSlice({ r: 34, rind: c.lemon, flesh: '#f8e7a8' }))}</g>`, { l: 2 }) +
          block(`<div class="t">A little lunch for the bride</div>`, { top: 470, l: 3, cls: 'center' }) +
          block(`<div class="h">Bridal<br>Luncheon</div>`, { top: 520, l: 3, cls: 'center' }) +
          block(`<div class="n">in honour of Melissa</div>`, { top: 735, l: 4, cls: 'center' }) +
          block(`<div class="s">Sunday, 16 May 2027 · 12.30 pm<br>Villa Limau, Janda Baik<br>Bridesmaids, mums &amp; dearest friends</div>`, { top: 830, l: 5, cls: 'center' }) +
          sample(c.ink, 'bottom:72px'),
      };
    },
  },
];
