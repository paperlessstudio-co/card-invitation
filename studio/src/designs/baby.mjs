import * as O from '../lib/orn.mjs';
import { svg, block, at, paper, sample, W, H } from '../lib/kit.mjs';
import { rng } from '../lib/rng.mjs';

const BAB = (n) => `BAB-00${n}`;

export default [
  /* ------------------------------------------------------------ BAB-001 */
  {
    code: BAB(1), slug: 'cahaya-aqiqah', name: 'Cahaya Aqiqah', collection: 'baby-family',
    concept: 'Aqiqah & Cukur Jambul',
    description: 'A rounded arch window with a hanging crescent and stars, Bismillah calligraphy and gentle serif type. Made for Majlis Aqiqah, Cukur Jambul or Tahnik.',
    styles: ['Islamic', 'Traditional', 'Elegant'], tone: 'sage', lang: 'Bahasa Melayu',
    fonts: ['Marcellus', 'Parisienne', 'Cormorant Garamond', 'Amiri'],
    colourways: [
      { name: 'Sage & Gold', tone: 'sage', c: { paper: '#a9b59c', panel: '#f8f5ec', gold: '#b39459', ink: '#3b4a36', soft: '#7d8a70' } },
      { name: 'Powder Blue', tone: 'blue', c: { paper: '#a9bccb', panel: '#f6f7f6', gold: '#b39a62', ink: '#2c3e52', soft: '#6f8296' } },
      { name: 'Blush Gold', tone: 'blush', c: { paper: '#dcb7ad', panel: '#fbf5f1', gold: '#b48a5e', ink: '#5a3a35', soft: '#946e66' } },
    ],
    mockup: { surface: 'linen', props: ['seal', 'babysbreath', 'ribbon'], envelope: 'ivory-gold' },
    video: { style: 'reveal' },
    render(c) {
      const hang = (x, len, inner) => `<line x1="${x}" y1="0" x2="${x}" y2="${len}" stroke="${c.gold}" stroke-width="1"/>` + at(x, len, inner);
      return {
        css: `
        .bis{font-family:'Amiri';font-size:42px;color:${c.gold}}
        .k{font-family:'Marcellus';font-size:30px;letter-spacing:.24em;color:${c.ink}}
        .b{font-family:'Cormorant Garamond';font-size:26px;line-height:1.45;color:${c.ink};font-style:italic}
        .n{font-family:'Parisienne';font-size:84px;line-height:1.15;color:${c.ink}}
        .p{font-family:'Marcellus';font-size:20px;letter-spacing:.22em;color:${c.soft}}
        .d{font-family:'Marcellus';font-size:25px;letter-spacing:.16em;color:${c.ink};line-height:1.7}`,
        html: paper({ grain: .06 }) +
          svg(`<path d="${O.archPath(90, 90, 820, 1220)}" fill="${c.panel}"/><path d="${O.archPath(112, 112, 776, 1176)}" fill="none" stroke="${c.gold}" stroke-width="1.4"/>`, { l: 1 }) +
          svg(`<g transform="translate(0,112)">${hang(420, 90, O.star5({ r: 12, color: c.gold }))}${hang(500, 150, O.crescent({ r: 34, color: c.gold }))}${hang(580, 70, O.star5({ r: 10, color: c.gold }))}${hang(360, 40, O.star5({ r: 7, color: c.gold }))}${hang(640, 120, O.star5({ r: 8, color: c.gold }))}</g>`, { l: 2 }) +
          block(`<div class="bis">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`, { top: 330, l: 3, cls: 'center' }) +
          block(`<div class="k">Majlis Aqiqah<br>&amp; Cukur Jambul</div>`, { top: 415, l: 3, cls: 'center' }) +
          block(`<div class="b">Dengan rasa syukur atas kurniaan Ilahi,<br>kami menjemput anda meraikan cahaya mata kami</div>`, { top: 540, l: 4, cls: 'center' }) +
          block(`<div class="n">Muhammad Rayyan</div>`, { top: 640, l: 5, cls: 'center' }) +
          block(`<div class="p">PUTERA SULUNG · LAHIR 2 JANUARI 2027</div>`, { top: 760, l: 5, cls: 'center' }) +
          svg(at(500, 830, O.flourish({ w: 220, color: c.gold, style: 2 })), { l: 6 }) +
          block(`<div class="d">Sabtu, 6 Februari 2027<br>11.00 pagi – 3.00 petang<br>Kediaman kami, Bangi</div>`, { top: 870, l: 6, cls: 'center' }) +
          block(`<div class="b" style="font-size:23px">Semoga kehadiran anda membawa berkat</div>`, { top: 1060, l: 7, cls: 'center' }) +
          sample(c.ink, 'bottom:130px'),
      };
    },
  },
  /* ------------------------------------------------------------ BAB-002 */
  {
    code: BAB(2), slug: 'little-cloud', name: 'Little Cloud', collection: 'baby-family',
    concept: 'Baby Shower',
    description: 'Puffy clouds, a sleepy crescent moon and tiny stars drift over a powder-soft sky. Dreamy, calm and sweet for a baby shower or baby announcement.',
    styles: ['Pastel', 'Illustrated', 'Playful'], tone: 'blue', lang: 'English',
    fonts: ['Young Serif', 'Sacramento', 'Outfit'],
    colourways: [
      { name: 'Powder Sky', tone: 'blue', c: { paper: '#dce8ef', cloud: '#ffffff', ink: '#2f4a5f', acc: '#e7c77c', soft: '#6d8799' } },
      { name: 'Blush Dawn', tone: 'blush', c: { paper: '#f3dcd6', cloud: '#fffaf7', ink: '#5b3a3a', acc: '#e0b46e', soft: '#9a7470' } },
      { name: 'Butter Morning', tone: 'pastel', c: { paper: '#f5ecc9', cloud: '#fffdf6', ink: '#4f4528', acc: '#d9a35a', soft: '#8f8360' } },
    ],
    mockup: { surface: 'paper-pastel', props: ['ribbon', 'pearls', 'babysbreath'], envelope: 'pastel' },
    video: { style: 'playful' },
    render(c) {
      const R = rng(3);
      let stars = '';
      for (let i = 0; i < 26; i++) stars += at(R.range(40, 960).toFixed(0), R.range(40, 1360).toFixed(0), R() < .5 ? O.sparkle({ r: R.range(6, 12), color: c.acc }) : O.star5({ r: R.range(4, 8), color: c.cloud }), { op: .9 });
      const cl = [[170, 260, 1.4], [820, 200, 1.1], [880, 1150, 1.5], [130, 1220, 1.2], [600, 1310, .9]];
      return {
        css: `
        .k{font-family:'Sacramento';font-size:110px;color:${c.ink};line-height:1}
        .h{font-family:'Young Serif';font-size:78px;color:${c.ink};line-height:1.05}
        .b{font-family:'Outfit';font-weight:300;font-size:26px;line-height:1.6;color:${c.ink}}
        .d{font-family:'Outfit';font-weight:500;font-size:22px;letter-spacing:.3em;text-transform:uppercase;color:${c.ink};line-height:1.8}`,
        html: paper({ grain: .04 }) + svg(stars, { l: 1 }) +
          svg(cl.map(([x, y, s]) => at(x, y, O.cloud({ s, color: c.cloud }))).join(''), { l: 2 }) +
          svg(at(500, 360, O.crescent({ r: 70, color: c.acc, off: .42 }), { r: -20 }), { l: 3 }) +
          block(`<div class="k">oh baby</div>`, { top: 470, l: 4, cls: 'center' }) +
          block(`<div class="h">A Baby Shower<br>for Hannah</div>`, { top: 600, l: 4, cls: 'center' }) +
          block(`<div class="b">Join us to shower the mama-to-be with love,<br>little gifts and lots of sweet wishes</div>`, { top: 810, l: 5, cls: 'center' }) +
          block(`<div class="d">Sunday · 14 March 2027<br>2 pm · The Nest Café, Subang</div>`, { top: 940, l: 6, cls: 'center' }) +
          sample(c.ink, 'bottom:1290px'),
      };
    },
  },
  /* ------------------------------------------------------------ BAB-003 */
  {
    code: BAB(3), slug: 'pink-or-blue', name: 'Pink or Blue?', collection: 'baby-family',
    concept: 'Gender Reveal',
    description: 'A soft diagonal split of two pastel tones with a single balloon holding the big question. Simple, joyful and very shareable.',
    styles: ['Playful', 'Pastel', 'Modern'], tone: 'pastel', lang: 'English',
    fonts: ['Playfair Display', 'Jost', 'Allura'],
    colourways: [
      { name: 'Classic Pink & Blue', tone: 'pastel', c: { a: '#f2cfd1', b: '#cfe0ec', ink: '#3b3a4a', ballA: '#e7a9ae', ballB: '#9fc2db', paper: '#f2cfd1' } },
      { name: 'Sage & Blush', tone: 'sage', c: { a: '#f0d5cc', b: '#d3e0cf', ink: '#3d4136', ballA: '#e1a99a', ballB: '#a9bf9f', paper: '#f0d5cc' } },
      { name: 'Lilac & Lemon', tone: 'lilac', c: { a: '#e2d6ef', b: '#f5ecc0', ink: '#3e3650', ballA: '#b9a3d6', ballB: '#ecd47e', paper: '#e2d6ef' } },
    ],
    mockup: { surface: 'paper-pastel', props: ['confetti', 'ribbon', 'pearls'], envelope: 'pastel' },
    video: { style: 'playful' },
    render(c) {
      return {
        bg: `linear-gradient(125deg, ${c.a} 0 50%, ${c.b} 50% 100%)`,
        css: `
        .t{font-family:'Jost';font-size:17px;letter-spacing:.46em;text-transform:uppercase;color:${c.ink}}
        .h{font-family:'Playfair Display';font-style:italic;font-size:110px;line-height:1;color:${c.ink}}
        .q{font-family:'Playfair Display';font-size:150px;line-height:1;color:#fff}
        .k{font-family:'Allura';font-size:76px;color:${c.ink};line-height:1}
        .s{font-family:'Jost';font-weight:400;font-size:24px;letter-spacing:.14em;line-height:1.8;color:${c.ink}}`,
        html: paper({ grain: .05 }) +
          svg(at(380, 330, O.balloon({ r: 120, color: c.ballA, len: 260, sway: 20 })) + at(620, 330, O.balloon({ r: 120, color: c.ballB, len: 260, sway: -20 })), { l: 1 }) +
          block(`<div class="q" style="display:flex;justify-content:center;gap:120px"><span>?</span><span>?</span></div>`, { top: 245, l: 2 }) +
          block(`<div class="t">You're invited to our</div>`, { top: 720, l: 3, cls: 'center' }) +
          block(`<div class="h">Gender Reveal</div>`, { top: 765, l: 3, cls: 'center' }) +
          block(`<div class="k">he or she — what will it be?</div>`, { top: 900, l: 4, cls: 'center' }) +
          block(`<div class="s">Hosted by Nabil &amp; Qistina<br>Saturday, 20 February 2027 · 4 pm<br>Taman Tasik Titiwangsa, Kuala Lumpur</div>`, { top: 1010, l: 5, cls: 'center' }) +
          sample(c.ink),
      };
    },
  },
  /* ------------------------------------------------------------ BAB-004 */
  {
    code: BAB(4), slug: 'first-bloom', name: 'First Bloom', collection: 'baby-family',
    concept: 'First Birthday',
    description: 'A wreath of painted daisies and tiny buds encircles a big, friendly numeral. Fresh, gentle and garden-sweet for a first birthday or family celebration.',
    styles: ['Floral', 'Pastel', 'Illustrated'], tone: 'pastel', lang: 'English',
    fonts: ['Fraunces', 'Caveat', 'Outfit'],
    colourways: [
      { name: 'Peach Daisy', tone: 'pastel', c: { paper: '#fbeee4', ink: '#5d3d2e', acc: '#e7a07f', leaf: ['#a9b88f', '#8fa077'], petal: '#fffdf8', center: '#f0b84f', bud: '#f4c3ad' } },
      { name: 'Sky Daisy', tone: 'blue', c: { paper: '#eaf1f4', ink: '#2b4253', acc: '#7aa6c2', leaf: ['#a3b896', '#879c7c'], petal: '#ffffff', center: '#f0c45f', bud: '#bcd5e4' } },
      { name: 'Lemon Daisy', tone: 'pastel', c: { paper: '#f8f3dc', ink: '#4d4524', acc: '#d7ae47', leaf: ['#a8b58a', '#8b9b6f'], petal: '#ffffff', center: '#e7a64a', bud: '#f2dc8b' } },
    ],
    mockup: { surface: 'linen', props: ['candle', 'ribbon', 'confetti'], envelope: 'pastel' },
    video: { style: 'reveal' },
    render(c) {
      const R = rng(7);
      let wreath = '';
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * 360, r = 270 + R.range(-12, 12);
        const x = 500 + r * Math.cos(a * Math.PI / 180), y = 520 + r * Math.sin(a * Math.PI / 180);
        wreath += at(x.toFixed(1), y.toFixed(1), `<path d="${O.leafPath(56, 15)}" fill="${R.pick(c.leaf)}"/>`, { r: (a + 90 + R.range(-30, 30)).toFixed(0) });
      }
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 360 + 8, r = 272;
        const x = 500 + r * Math.cos(a * Math.PI / 180), y = 520 + r * Math.sin(a * Math.PI / 180);
        wreath += at(x.toFixed(1), y.toFixed(1), i % 3 === 2 ? O.blossom({ r: 18, color: c.bud, center: c.acc, seed: i }) : O.daisy({ r: R.range(30, 40), color: c.petal, center: c.center, stroke: '#e6dccb', seed: i }), { r: R.range(0, 60).toFixed(0) });
      }
      return {
        css: `
        .num{font-family:'Fraunces';font-weight:300;font-size:400px;line-height:1;color:${c.ink}}
        .k{font-family:'Caveat';font-size:60px;color:${c.acc};line-height:1}
        .h{font-family:'Fraunces';font-style:italic;font-size:64px;color:${c.ink};line-height:1.1}
        .s{font-family:'Outfit';font-weight:400;font-size:22px;letter-spacing:.24em;text-transform:uppercase;line-height:1.9;color:${c.ink}}`,
        html: paper({ grain: .05 }) +
          svg(`<g filter="url(#wc)">${wreath}</g>`, { l: 1 }) +
          block(`<div class="num">1</div>`, { top: 300, l: 2, cls: 'center' }) +
          block(`<div class="k">our little sunshine</div>`, { top: 860, l: 3, cls: 'center' }) +
          block(`<div class="h">Sofia is turning one</div>`, { top: 935, l: 3, cls: 'center' }) +
          block(`<div class="s">Sunday · 9 May 2027 · 11 am<br>Bloom Garden Café, Shah Alam</div>`, { top: 1060, l: 4, cls: 'center' }) +
          sample(c.ink),
      };
    },
  },
];
