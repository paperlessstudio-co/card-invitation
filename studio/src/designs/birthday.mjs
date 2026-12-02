import * as O from '../lib/orn.mjs';
import { svg, block, at, paper, sample, foilText, W, H } from '../lib/kit.mjs';
import { rng } from '../lib/rng.mjs';

const BDY = (n) => `BDY-00${n}`;

export default [
  /* ------------------------------------------------------------ BDY-001 */
  {
    code: BDY(1), slug: 'thirty-darling', name: 'Thirty, Darling', collection: 'birthday',
    concept: 'Editorial Adult Birthday',
    description: 'A magazine-cover approach: a monumental serif numeral, a handwritten name laid over it and crisp small-caps details. Chic, confident and grown-up.',
    styles: ['Editorial', 'Modern', 'Minimal'], tone: 'mocha', lang: 'English',
    fonts: ['Gloock', 'Mrs Saint Delafield', 'Jost'],
    colourways: [
      { name: 'Chocolate & Cream', tone: 'mocha', c: { paper: '#3b2a22', num: '#5a4134', ink: '#f3e8da', soft: '#cdb8a2', script: '#e9c9a9' } },
      { name: 'Cream & Espresso', tone: 'ivory', c: { paper: '#f1e9dd', num: '#e3d5c2', ink: '#2f221b', soft: '#7d6a5a', script: '#9b5d43' } },
      { name: 'Olive Martini', tone: 'sage', c: { paper: '#4a4d36', num: '#5e624a', ink: '#f2efe2', soft: '#cfcdb5', script: '#e5d7a6' } },
    ],
    mockup: { surface: 'wood-dark', props: ['candle', 'ribbon-dark', 'confetti-gold'], envelope: 'mocha' },
    video: { style: 'detail' },
    render(c) {
      return {
        css: `
        .t{font-family:'Jost';font-weight:500;font-size:16px;letter-spacing:.48em;text-transform:uppercase;color:${c.soft}}
        .num{font-family:'Gloock';font-size:720px;line-height:1;color:${c.num};letter-spacing:-.04em}
        .n{font-family:'Mrs Saint Delafield';font-size:200px;line-height:1;color:${c.script};transform:rotate(-8deg)}
        .h{font-family:'Gloock';font-size:64px;line-height:1.05;color:${c.ink}}
        .s{font-family:'Jost';font-weight:400;font-size:20px;letter-spacing:.24em;text-transform:uppercase;color:${c.ink};line-height:1.9}`,
        html: paper({ grain: .06, dark: c.paper < '#9' }) +
          block(`<div style="display:flex;justify-content:space-between"><span class="t">Vol. 30</span><span class="t">Birthday Issue</span></div>`, { top: 80, left: 80, right: 80, l: 1 }) +
          svg(`<line x1="80" y1="124" x2="920" y2="124" stroke="${c.soft}" stroke-width="1"/>`, { l: 1 }) +
          block(`<div class="num">30</div>`, { top: 110, l: 2, cls: 'center' }) +
          block(`<div class="n">Maya</div>`, { top: 470, l: 3, cls: 'center' }) +
          block(`<div class="h">Thirty, flirty<br>&amp; thriving</div>`, { top: 900, left: 80, l: 4 }) +
          block(`<div class="s">Friday · 19 March 2027<br>8 pm until late<br>Atlas Bar, Kuala Lumpur</div>`, { top: 1080, left: 80, l: 5 }) +
          block(`<div class="s" style="text-align:right;color:${c.soft}">Dress<br>cocktail<br>chic</div>`, { top: 1080, right: 80, left: 600, l: 5 }) +
          sample(c.soft, 'left:80px;text-align:left;bottom:60px'),
      };
    },
  },
  /* ------------------------------------------------------------ BDY-002 */
  {
    code: BDY(2), slug: 'balloon-parade', name: 'Balloon Parade', collection: 'birthday',
    concept: "Kids' Birthday Invitation",
    description: 'Bunting, a bobbing balloon bunch and scattered confetti in a soft, grown-up palette that kids still love. Playful but polished.',
    styles: ['Playful', 'Illustrated', 'Pastel'], tone: 'pastel', lang: 'English',
    fonts: ['Fredoka', 'Caveat'],
    colourways: [
      { name: 'Sorbet', tone: 'pastel', c: { paper: '#fbf4ea', ink: '#5b4037', acc: '#e48d74', b: ['#f2b5a2', '#f3d48a', '#a8cbbd', '#c9b5df', '#f4c6cf'] } },
      { name: 'Ocean Day', tone: 'blue', c: { paper: '#f2f6f6', ink: '#24425a', acc: '#4f8db0', b: ['#9cc6dd', '#f2d38e', '#7fb1a8', '#f4b49b', '#c3d8e8'] } },
      { name: 'Jungle Picnic', tone: 'sage', c: { paper: '#f7f3e6', ink: '#3d4a2b', acc: '#c98d3f', b: ['#b8c68f', '#e9c46a', '#d99a6c', '#8fae8b', '#f1d9a6'] } },
    ],
    mockup: { surface: 'paper-pastel', props: ['confetti', 'candle', 'ribbon'], envelope: 'pastel' },
    video: { style: 'playful' },
    render(c) {
      const R = rng(5);
      let bal = '';
      const spots = [[150, 430, 70, 0], [235, 340, 58, 1], [100, 580, 56, 2], [215, 545, 62, 3], [850, 440, 70, 4], [770, 345, 56, 0], [900, 600, 54, 1], [790, 560, 60, 2]];
      spots.forEach(([x, y, r, k], i) => { bal += at(x, y, O.balloon({ r, color: c.b[k], len: 380 - (y - 360), sway: R.range(-14, 14), seed: i })); });
      return {
        css: `
        .k{font-family:'Caveat';font-size:52px;color:${c.acc};line-height:1}
        .n{font-family:'Fredoka';font-weight:600;font-size:150px;line-height:1;color:${c.ink}}
        .age{font-family:'Fredoka';font-weight:500;font-size:44px;color:${c.ink}}
        .age b{display:inline-block;background:${c.acc};color:#fff;border-radius:50%;width:92px;height:92px;line-height:92px;font-size:60px;margin:0 10px;vertical-align:middle}
        .s{font-family:'Fredoka';font-weight:400;font-size:28px;line-height:1.5;color:${c.ink}}
        .c{font-family:'Caveat';font-size:38px;color:${c.acc}}`,
        html: paper({ grain: .05 }) +
          svg(`<g>${O.confetti({ n: 90, colors: c.b, seed: 3, avoid: [300, 260, 700, 1220] })}</g>`, { l: 1 }) +
          svg(at(-40, 70, O.bunting({ w: 1080, sag: 60, n: 14, colors: c.b, string: c.ink })), { l: 1 }) +
          svg(bal, { l: 2 }) +
          block(`<div class="k">come party with</div>`, { top: 290, l: 3, cls: 'center' }) +
          block(`<div class="n">Adam</div>`, { top: 340, l: 3, cls: 'center' }) +
          block(`<div class="age">he's turning <b>5</b></div>`, { top: 520, l: 4, cls: 'center' }) +
          block(`<div class="s">Saturday, 24 April 2027<br>3.00 – 6.00 pm<br>Little Oak Playhouse, Petaling Jaya</div>`, { top: 690, left: 260, right: 260, l: 5, cls: 'center' }) +
          block(`<div class="c">cake · games · giggles</div>`, { top: 930, l: 6, cls: 'center' }) +
          block(`<div class="s" style="font-size:22px">RSVP to Mama Lina by 10 April</div>`, { top: 1010, l: 6, cls: 'center' }) +
          sample(c.ink),
      };
    },
  },
  /* ------------------------------------------------------------ BDY-003 */
  {
    code: BDY(3), slug: 'candlelit-supper', name: 'Candlelit Supper', collection: 'birthday',
    concept: 'Elegant Birthday Dinner',
    description: 'A row of tapered candles glows above foil-effect script on a rich, moody ground. Intimate and grown-up — for a long table and a good bottle.',
    styles: ['Elegant', 'Luxe', 'Classic'], tone: 'maroon', lang: 'English',
    fonts: ['Cormorant Garamond', 'Pinyon Script', 'Cinzel'],
    colourways: [
      { name: 'Bordeaux', tone: 'maroon', c: { paper: '#4a1c24', ink: '#f3e7d6', soft: '#d6b9a0', g1: '#c9a265', g2: '#f6e2b3', g3: '#9f7a42', candle: '#f2e6d4' } },
      { name: 'Forest', tone: 'green', c: { paper: '#22362c', ink: '#efe8d8', soft: '#bdb79f', g1: '#c6a86a', g2: '#f2e3b6', g3: '#9b7f45', candle: '#efe7d6' } },
      { name: 'Midnight', tone: 'navy', c: { paper: '#1b2233', ink: '#ece6da', soft: '#b0adb0', g1: '#c0a06c', g2: '#efe0bd', g3: '#94784a', candle: '#ece6da' } },
    ],
    mockup: { surface: 'linen-dark', props: ['candle', 'ribbon-dark', 'seal-dark'], envelope: 'jewel' },
    video: { style: 'cinematic' },
    render(c) {
      const hs = [190, 240, 290, 250, 200];
      const cand = hs.map((h, i) => at(300 + i * 100, 470, O.candle({ h, w: 22, color: c.candle, flame: c.g2 }))).join('');
      return {
        css: `
        .t{font-family:'Cinzel';font-size:21px;letter-spacing:.36em;color:${c.soft}}
        .n{font-family:'Pinyon Script';font-size:170px;line-height:1;${foilText(c.g1, c.g2, c.g3)}}
        .b{font-family:'Cormorant Garamond';font-style:italic;font-size:34px;color:${c.ink}}
        .d{font-family:'Cinzel';font-size:24px;letter-spacing:.24em;color:${c.ink};line-height:1.9}
        .s{font-family:'Cormorant Garamond';font-size:26px;color:${c.soft};line-height:1.5}`,
        html: paper({ grain: .05, dark: true }) +
          svg(`<rect x="50" y="50" width="900" height="1300" fill="none" stroke="${c.g1}" stroke-width="1"/>`, { l: 1 }) +
          svg(cand + `<line x1="220" y1="472" x2="780" y2="472" stroke="${c.g1}" stroke-width="1.2"/>`, { l: 2 }) +
          block(`<div class="t">A birthday dinner for</div>`, { top: 540, l: 3, cls: 'center' }) +
          block(`<div class="n">Laila</div>`, { top: 590, l: 4, cls: 'center' }) +
          block(`<div class="b">celebrating forty wonderful years</div>`, { top: 800, l: 4, cls: 'center' }) +
          svg(at(500, 885, O.flourish({ w: 200, color: c.g1, style: 3 })), { l: 5 }) +
          block(`<div class="d">Saturday · 6 November 2027<br>Seven-thirty in the evening</div>`, { top: 925, l: 5, cls: 'center' }) +
          block(`<div class="s">The Long Table, Damansara Heights<br>Kindly reply to Sara by 20 October</div>`, { top: 1050, l: 6, cls: 'center' }) +
          sample(c.soft, 'bottom:80px'),
      };
    },
  },
  /* ------------------------------------------------------------ BDY-004 */
  {
    code: BDY(4), slug: 'confetti-hour', name: 'Confetti Hour', collection: 'birthday',
    concept: 'Minimal Pastel Birthday Party',
    description: 'Clean, bold sans-serif caps with a breezy script and a sprinkle of confetti on a soft pastel ground. Minimal with just the right amount of party.',
    styles: ['Minimal', 'Pastel', 'Modern'], tone: 'pastel', lang: 'English',
    fonts: ['Syne', 'Sacramento', 'Manrope'],
    colourways: [
      { name: 'Peach Fizz', tone: 'pastel', c: { paper: '#f8dccd', ink: '#3b2a3a', acc: '#e0866c', conf: ['#ffffff', '#e0866c', '#b9a6d8', '#f3c86f'] } },
      { name: 'Lilac Pop', tone: 'lilac', c: { paper: '#e3dbf1', ink: '#2d2540', acc: '#8c6fc7', conf: ['#ffffff', '#f3b2a0', '#8c6fc7', '#f2d27a'] } },
      { name: 'Mint Sorbet', tone: 'sage', c: { paper: '#d7ebe0', ink: '#1f3a33', acc: '#3f8f7a', conf: ['#ffffff', '#f2a99a', '#3f8f7a', '#f2d27a'] } },
    ],
    mockup: { surface: 'paper-pastel', props: ['confetti', 'ribbon', 'candle'], envelope: 'pastel' },
    video: { style: 'playful' },
    render(c) {
      return {
        css: `
        .k{font-family:'Sacramento';font-size:120px;color:${c.acc};line-height:1}
        .h{font-family:'Syne';font-weight:800;font-size:112px;line-height:.92;letter-spacing:-.01em;color:${c.ink};text-transform:uppercase}
        .s{font-family:'Manrope';font-weight:500;font-size:22px;letter-spacing:.22em;text-transform:uppercase;line-height:1.9;color:${c.ink}}`,
        html: paper({ grain: .05 }) +
          svg(O.confetti({ n: 140, colors: c.conf, seed: 8, avoid: [90, 300, 910, 1180], size: 1.3 }), { l: 1 }) +
          block(`<div class="k">let's celebrate</div>`, { top: 330, left: 100, l: 2 }) +
          block(`<div class="h">Sarah<br>turns <span style="font-size:240px;line-height:.8;display:block;color:${c.acc}">25</span></div>`, { top: 480, left: 100, l: 3 }) +
          svg(`<line x1="100" y1="890" x2="260" y2="890" stroke="${c.ink}" stroke-width="3"/>`, { l: 4 }) +
          block(`<div class="s">Saturday 17 July 2027<br>7 pm — late<br>Studio Nine, Bangsar South</div>`, { top: 930, left: 100, l: 4 }) +
          sample(c.ink, 'left:100px;text-align:left;bottom:90px'),
      };
    },
  },
];
