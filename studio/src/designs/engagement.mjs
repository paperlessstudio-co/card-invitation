import * as O from '../lib/orn.mjs';
import { svg, block, at, paper, sample, W, H } from '../lib/kit.mjs';
import { rng } from '../lib/rng.mjs';

const ENG = (n) => `ENG-00${n}`;

export default [
  /* ------------------------------------------------------------ ENG-001 */
  {
    code: ENG(1), slug: 'ikatan-kasih', name: 'Ikatan Kasih', collection: 'engagement',
    concept: 'Traditional Malay Engagement',
    description: 'Soft satin bows, painted roses and twinkling hearts around a classic Majlis Pertunangan layout. Sweet, feminine and full of doa.',
    styles: ['Traditional', 'Romantic', 'Floral'], tone: 'blush', lang: 'Bahasa Melayu',
    fonts: ['Cinzel', 'Great Vibes', 'Cormorant Garamond', 'Amiri'],
    colourways: [
      { name: 'Rose & Cream', tone: 'blush', c: { paper: '#f8efe6', wash: '#efd2c8', bow: ['#e7b7ae', '#c98580'], ink: '#5e2c22', acc: '#c98580', rose: ['#f6dcd4', '#e0a59a', '#a9605a'], leaf: ['#a6ad93', '#8e9a7b'], vein: '#5f6b52' } },
      { name: 'Sage & Ivory', tone: 'sage', c: { paper: '#f5f3ea', wash: '#dfe4d3', bow: ['#c3ccb3', '#8f9e7d'], ink: '#38452f', acc: '#8f9e7d', rose: ['#fbf8f1', '#ece3d2', '#bca88a'], leaf: ['#a3ae92', '#87967a'], vein: '#55634b' } },
      { name: 'Lilac Haze', tone: 'lilac', c: { paper: '#f5f0f3', wash: '#e2d4e2', bow: ['#d4bfd6', '#a387a8'], ink: '#4a3150', acc: '#a387a8', rose: ['#f2e7f0', '#d6bad4', '#8e6a8f'], leaf: ['#a8ad98', '#8f9680'], vein: '#5c6250'} },
    ],
    mockup: { surface: 'satin', props: ['pearls', 'bow', 'seal'], envelope: 'blush' },
    video: { style: 'envelope' },
    render(c) {
      const R = rng(12);
      let deco = '';
      for (let i = 0; i < 9; i++) {
        const x = R.pick([R.range(110, 260), R.range(740, 890)]), y = R.range(330, 1000);
        deco += at(x.toFixed(0), y.toFixed(0), i % 2 ? O.heart({ s: R.range(8, 12), color: c.acc, line: true, sw: 1.4 }) : O.sparkle({ r: R.range(9, 14), color: c.acc }), { op: .75 });
      }
      const roses = [{ r: 50, light: c.rose[0], mid: c.rose[1], dark: c.rose[2], d: 40, a: 0 }, { r: 40, light: c.rose[0], mid: c.rose[1], dark: c.rose[2], d: 120, a: 40 }];
      return {
        css: `
        .bis{font-family:'Amiri';font-size:40px;color:${c.ink}}
        .k{font-family:'Cinzel';font-size:23px;letter-spacing:.32em;color:${c.ink}}
        .n{font-family:'Great Vibes';font-size:150px;line-height:.95;color:${c.ink}}
        .amp{font-family:'Great Vibes';font-size:80px;color:${c.acc};line-height:.9}
        .d{font-family:'Cormorant Garamond';font-weight:600;font-size:40px;letter-spacing:.24em;color:${c.ink}}
        .s{font-family:'Cormorant Garamond';font-size:26px;line-height:1.5;color:${c.ink}}
        .q{font-family:'Cormorant Garamond';font-style:italic;font-size:28px;color:${c.acc}}`,
        html: paper({ wash: c.wash, washOp: .5 }) +
          svg(at(500, 120, O.bow({ s: 1.5, color: c.bow[0], dark: c.bow[1] }), { filter: 'wc' }), { l: 1 }) +
          block(`<div class="bis">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`, { top: 265, l: 2, cls: 'center' }) +
          svg(`<line x1="250" y1="372" x2="750" y2="372" stroke="${c.acc}" stroke-width="1"/>` + at(500, 372, O.bow({ s: .32, color: c.acc, line: true, sw: 3 })), { l: 2 }) +
          block(`<div class="k">Majlis Pertunangan</div>`, { top: 408, l: 3, cls: 'center' }) +
          svg(deco, { l: 3 }) +
          block(`<div class="n">Nadia</div><div class="amp">&amp;</div><div class="n">Zikri</div>`, { top: 470, l: 4, cls: 'center' }) +
          svg(`<line x1="300" y1="880" x2="700" y2="880" stroke="${c.acc}" stroke-width="1"/>`, { l: 5 }) +
          block(`<div class="d">12 / 06 / 2027</div>`, { top: 905, l: 5, cls: 'center' }) +
          block(`<div class="s">Sabtu · 10.00 pagi – 2.00 petang<br>Kediaman pihak perempuan, Ipoh</div>`, { top: 975, l: 5, cls: 'center' }) +
          block(`<div class="q">“Sebuah ikatan, seribu doa”</div>`, { top: 1090, l: 6, cls: 'center' }) +
          svg(at(-10, H + 10, O.bouquet({ dir: -50, scale: .95, seed: 31, roses, leaf: c.leaf, vein: c.vein, small: [c.rose[0], c.bow[0]], spread: 50 })) + at(W + 10, H + 10, O.bouquet({ dir: -130, scale: .95, seed: 32, roses, leaf: c.leaf, vein: c.vein, small: [c.rose[0], c.bow[0]], spread: 50 })), { l: 2 }) +
          sample(c.ink),
      };
    },
  },
  /* ------------------------------------------------------------ ENG-002 */
  {
    code: ENG(2), slug: 'one-line', name: 'One Line', collection: 'engagement',
    concept: 'Minimal Engagement Announcement',
    description: 'A single continuous line draws two linked rings across an open, gallery-white card. Understated and modern — the announcement that says it all quietly.',
    styles: ['Minimal', 'Modern', 'Editorial'], tone: 'ivory', lang: 'English',
    fonts: ['Instrument Serif', 'Jost'],
    colourways: [
      { name: 'Gallery White', tone: 'ivory', c: { paper: '#f7f5f1', ink: '#23211f', soft: '#77726b', line: '#23211f' } },
      { name: 'Clay Blush', tone: 'blush', c: { paper: '#efe0d8', ink: '#4a2d27', soft: '#8b6a61', line: '#9e5d4f' } },
      { name: 'Coastal Blue', tone: 'blue', c: { paper: '#eef1f2', ink: '#21324a', soft: '#6a7787', line: '#3d5a80' } },
    ],
    mockup: { surface: 'plaster', props: ['vellum', 'clip', 'ring'], envelope: 'paper-white' },
    video: { style: 'detail' },
    render(c) {
      return {
        css: `
        .t{font-family:'Jost';font-size:16px;letter-spacing:.46em;text-transform:uppercase;color:${c.soft}}
        .h{font-family:'Instrument Serif';font-style:italic;font-size:150px;line-height:1;color:${c.ink};letter-spacing:-.01em}
        .n{font-family:'Jost';font-weight:400;font-size:28px;letter-spacing:.36em;text-transform:uppercase;color:${c.ink}}
        .s{font-family:'Instrument Serif';font-size:32px;line-height:1.4;color:${c.ink}}`,
        html: paper({ grain: .05 }) +
          block(`<div class="t">An announcement</div>`, { top: 160, l: 1, cls: 'center' }) +
          block(`<div class="h">We're engaged</div>`, { top: 240, l: 2, cls: 'center' }) +
          svg(at(500, 640, O.lineRings({ color: c.line, sw: 2.4 }), { s: 1.75 }), { l: 3 }) +
          block(`<div class="n">Aina &nbsp;+&nbsp; Luqman</div>`, { top: 830, l: 4, cls: 'center' }) +
          svg(`<line x1="470" y1="915" x2="530" y2="915" stroke="${c.soft}" stroke-width="1"/>`, { l: 4 }) +
          block(`<div class="s">Celebrate with us<br>Saturday, 15 May 2027 · 8 pm<br>Rooftop at The Row, Kuala Lumpur</div>`, { top: 960, l: 5, cls: 'center' }) +
          sample(c.soft, 'bottom:70px'),
      };
    },
  },
  /* ------------------------------------------------------------ ENG-003 */
  {
    code: ENG(3), slug: 'wildflower-promise', name: 'Wildflower Promise', collection: 'engagement',
    concept: 'Floral Engagement Invitation',
    description: 'A loose meadow of hand-painted wildflowers rises from the base of the card beneath a soft, characterful serif. Free-spirited, warm and garden-party ready.',
    styles: ['Floral', 'Romantic', 'Botanical'], tone: 'sage', lang: 'English',
    fonts: ['Fraunces', 'Jost', 'Sacramento'],
    colourways: [
      { name: 'Meadow', tone: 'sage', c: { paper: '#f8f4ea', wash: '#e8e3cc', ink: '#3d4630', soft: '#7c8468', flowers: ['#e8b7a7', '#f1d58c', '#fdf8ef', '#c9b6d9', '#e59f8f'], stem: '#86926f' } },
      { name: 'Lavender Field', tone: 'lilac', c: { paper: '#f6f3f4', wash: '#e2dbe6', ink: '#3e3450', soft: '#7f7690', flowers: ['#b9a3d0', '#d7c7e6', '#fbf8f2', '#9c88bd', '#e8d7a8'], stem: '#8c9a7c' } },
      { name: 'Golden Hour', tone: 'mocha', c: { paper: '#f8f0e3', wash: '#efd8b8', ink: '#5a3a24', soft: '#9a7556', flowers: ['#e7a66b', '#f2cc7a', '#fdf6ea', '#d9876d', '#c9a27a'], stem: '#8f8a5f' } },
    ],
    mockup: { surface: 'linen', props: ['driedflowers', 'twine', 'ribbon'], envelope: 'kraft' },
    video: { style: 'cinematic' },
    render(c) {
      const R = rng(41);
      let meadow = '';
      for (let i = 0; i < 46; i++) {
        const x = R.range(-20, 1020), h = R.range(160, 420) * (1 - Math.abs(x - 500) / 1400);
        const bloom = R.pick(['blossom', 'blossom', 'daisy', 'bell', 'lavender']);
        meadow += at(x.toFixed(0), (H + 20).toFixed(0), O.wildflower({ h, bend: R.range(-30, 30), bloom, color: R.pick(c.flowers), center: c.soft, stem: c.stem, seed: i, r: R.range(10, 16) }));
      }
      for (let i = 0; i < 14; i++) meadow += at(R.range(0, 1000).toFixed(0), H + 10, O.sprig({ len: R.range(120, 260), bend: R.range(-30, 30), n: 7, kind: R.pick(['willow', 'fern']), colors: [c.stem], seed: 100 + i }), { r: -90 + R.range(-18, 18) });
      return {
        css: `
        .t{font-family:'Jost';font-size:16px;letter-spacing:.42em;text-transform:uppercase;color:${c.soft}}
        .n{font-family:'Fraunces';font-style:italic;font-weight:400;font-size:120px;line-height:1;color:${c.ink};letter-spacing:-.02em}
        .amp{font-family:'Sacramento';font-size:90px;color:${c.soft};line-height:.8}
        .s{font-family:'Fraunces';font-size:28px;line-height:1.5;color:${c.ink}}`,
        html: paper({ wash: c.wash, washOp: .4 }) +
          block(`<div class="t">Join us for the engagement of</div>`, { top: 150, l: 1, cls: 'center' }) +
          block(`<div class="n">Farah</div><div class="amp">and</div><div class="n">Hadif</div>`, { top: 220, l: 2, cls: 'center' }) +
          block(`<div class="s">Sunday, the eighth of August<br>four o'clock in the afternoon<br>The Garden Room, Cameron Highlands</div>`, { top: 590, l: 3, cls: 'center' }) +
          svg(`<g filter="url(#wc)">${meadow}</g>`, { l: 4 }) +
          sample(c.ink, 'bottom:auto;top:96px'),
      };
    },
  },
  /* ------------------------------------------------------------ ENG-004 */
  {
    code: ENG(4), slug: 'sugared-almond', name: 'Sugared Almond', collection: 'engagement',
    concept: 'Soft Pastel Engagement',
    description: 'A scalloped pastel frame like a sugared-almond box, finished with tiny ribbon bows and a romantic italic. Light, sweet and gently modern.',
    styles: ['Pastel', 'Romantic', 'Playful'], tone: 'pastel', lang: 'Bahasa Melayu',
    fonts: ['Playfair Display', 'Italianno', 'Jost'],
    colourways: [
      { name: 'Pistachio & Blush', tone: 'pastel', c: { paper: '#f4e1dc', frame: '#cfdcc4', inner: '#fbf6f1', ink: '#4f3b3a', acc: '#9db08e' } },
      { name: 'Butter & Sky', tone: 'pastel', c: { paper: '#dde8ef', frame: '#f3e2a8', inner: '#fdfbf4', ink: '#2f3e4f', acc: '#c9a95a' } },
      { name: 'Peach & Lilac', tone: 'pastel', c: { paper: '#ece2ef', frame: '#f4cdb8', inner: '#fdf8f5', ink: '#4a3550', acc: '#d79a7f' } },
    ],
    mockup: { surface: 'paper-pastel', props: ['bow', 'pearls', 'ribbon'], envelope: 'pastel' },
    video: { style: 'playful' },
    render(c) {
      return {
        css: `
        .t{font-family:'Jost';font-size:15px;letter-spacing:.44em;text-transform:uppercase;color:${c.ink};opacity:.8}
        .h{font-family:'Playfair Display';font-style:italic;font-size:44px;color:${c.ink}}
        .n{font-family:'Italianno';font-size:150px;line-height:.92;color:${c.ink}}
        .s{font-family:'Playfair Display';font-size:25px;line-height:1.6;color:${c.ink}}
        .d{font-family:'Jost';font-size:22px;letter-spacing:.3em;color:${c.ink}}`,
        html: paper({ grain: .05 }) +
          svg(`<path d="${O.scallopPath(70, 70, 860, 1260, 43)}" fill="${c.frame}"/><path d="${O.scallopPath(100, 100, 800, 1200, 40)}" fill="${c.inner}"/><rect x="140" y="140" width="720" height="1120" fill="none" stroke="${c.acc}" stroke-width="1" stroke-dasharray="2 6"/>`, { l: 1 }) +
          svg([[140, 140, -30], [860, 140, 30]].map(([x, y, r]) => at(x, y, O.bow({ s: .7, color: c.acc, line: true, sw: 2.2 }), { r })).join(''), { l: 2 }) +
          block(`<div class="t">Dengan sukacitanya</div>`, { top: 250, l: 2, cls: 'center' }) +
          block(`<div class="h">Majlis Merisik &amp; Bertunang</div>`, { top: 300, l: 3, cls: 'center' }) +
          block(`<div class="n">Insyirah</div><div class="h" style="font-size:36px">&amp;</div><div class="n">Haikal</div>`, { top: 400, l: 4, cls: 'center' }) +
          svg(at(500, 828, O.heart({ s: 12, color: c.acc })), { l: 5 }) +
          block(`<div class="d">AHAD · 25 . 07 . 2027</div>`, { top: 870, l: 5, cls: 'center' }) +
          block(`<div class="s">10.30 pagi – 1.00 petang<br>Taman Bayu, Seremban</div>`, { top: 935, l: 5, cls: 'center' }) +
          block(`<div class="s" style="font-style:italic;font-size:23px">Doa dan kehadiran anda amat kami hargai</div>`, { top: 1075, l: 6, cls: 'center' }) +
          sample(c.ink, 'bottom:150px'),
      };
    },
  },
];
