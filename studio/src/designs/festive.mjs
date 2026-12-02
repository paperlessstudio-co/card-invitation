import * as O from '../lib/orn.mjs';
import { svg, block, at, paper, sample, foilText, W, H } from '../lib/kit.mjs';
import { rng } from '../lib/rng.mjs';

const FST = (n) => `FST-00${n}`;

export default [
  /* ------------------------------------------------------------ FST-001 */
  {
    code: FST(1), slug: 'lebaran-di-kampung', name: 'Lebaran di Kampung', collection: 'festive',
    concept: 'Hari Raya Open House',
    description: 'Hanging woven ketupat, glowing pelita and a songket band on soft kampung green. Warm, nostalgic and ready for Rumah Terbuka Aidilfitri.',
    styles: ['Traditional', 'Illustrated', 'Festive'], tone: 'green', lang: 'Bahasa Melayu',
    fonts: ['Forum', 'Parisienne', 'Cormorant Garamond', 'Amiri'],
    colourways: [
      { name: 'Daun Pisang', tone: 'green', c: { paper: '#f4efe0', band: '#2f5a43', ink: '#24452f', soft: '#6b7f66', gold: '#c8a35a', k1: '#6f9a5f', k2: '#d6c06e', kl: '#36573a' } },
      { name: 'Biru Malam', tone: 'navy', c: { paper: '#f3efe5', band: '#203152', ink: '#1f2e4c', soft: '#5f6b82', gold: '#c9a560', k1: '#6f9a5f', k2: '#d6c06e', kl: '#36573a' } },
      { name: 'Merah Bata', tone: 'maroon', c: { paper: '#f6eee3', band: '#7b2e2a', ink: '#5e2420', soft: '#8f625a', gold: '#c99f5a', k1: '#7d9c62', k2: '#dcc477', kl: '#3e5a3d' } },
    ],
    mockup: { surface: 'batik', props: ['ketupat', 'pelita', 'ribbon'], envelope: 'green' },
    video: { style: 'envelope' },
    render(c) {
      const hang = (x, len, s) => `<line x1="${x}" y1="0" x2="${x}" y2="${len}" stroke="${c.gold}" stroke-width="1.2"/>` + at(x, len + 46 * s, O.ketupat({ s: 40 * s, a: c.k1, b: c.k2, line: c.kl }), { r: 180 });
      return {
        css: `
        .ar{font-family:'Amiri';font-size:54px;color:${c.gold}}
        .k{font-family:'Parisienne';font-size:92px;color:${c.ink};line-height:1}
        .h{font-family:'Forum';font-size:62px;letter-spacing:.14em;color:${c.ink};line-height:1.1}
        .b{font-family:'Cormorant Garamond';font-style:italic;font-size:28px;color:${c.ink};line-height:1.5}
        .s{font-family:'Forum';font-size:27px;letter-spacing:.12em;color:${c.ink};line-height:1.6}`,
        html: paper({ grain: .06, wash: '#e2dcc4', washOp: .3 }) +
          svg(`<rect width="${W}" height="70" fill="${c.band}"/>` + at(0, 70, O.pucukRebung({ w: W, h: 44, color: c.band, n: 14 })), { l: 1 }) +
          svg(hang(170, 120, 1) + hang(290, 60, .8) + hang(710, 70, .8) + hang(830, 130, 1), { l: 2 }) +
          block(`<div class="ar">عيد مبارك</div>`, { top: 300, l: 3, cls: 'center' }) +
          block(`<div class="k">Salam Aidilfitri</div>`, { top: 380, l: 3, cls: 'center' }) +
          block(`<div class="h">Rumah Terbuka</div>`, { top: 520, l: 4, cls: 'center' }) +
          block(`<div class="b">Dengan hati yang terbuka, keluarga kami<br>menjemput anda ke majlis rumah terbuka kami</div>`, { top: 615, l: 4, cls: 'center' }) +
          svg(at(500, 760, O.flourish({ w: 240, color: c.gold, style: 2 })), { l: 5 }) +
          block(`<div class="s">Sabtu · 3 Syawal 1448H<br>13 Mac 2027 · 11.00 pagi – 5.00 petang<br>Keluarga Encik Razak, Kuala Kangsar</div>`, { top: 800, l: 5, cls: 'center' }) +
          block(`<div class="b" style="font-size:24px">Maaf zahir &amp; batin</div>`, { top: 985, l: 6, cls: 'center' }) +
          svg([200, 380, 620, 800].map((x, i) => at(x, 1185, O.pelita({ s: i % 3 ? 1 : 1.2, body: '#b07a4f', flame: '#f2c46b' }))).join('') + `<line x1="80" y1="1198" x2="920" y2="1198" stroke="${c.gold}" stroke-width="1"/>`, { l: 6 }) +
          sample(c.ink, 'bottom:70px'),
      };
    },
  },
  /* ------------------------------------------------------------ FST-002 */
  {
    code: FST(2), slug: 'lantern-night', name: 'Lantern Night', collection: 'festive',
    concept: 'Eid Celebration',
    description: 'Fine-line lanterns hang beneath a crescent moon on a deep night sky, with Arabic greeting calligraphy in gold. Elegant and festive for Eid dinners and gatherings.',
    styles: ['Islamic', 'Elegant', 'Festive'], tone: 'navy', lang: 'English',
    fonts: ['Amiri', 'Cormorant Garamond', 'Jost'],
    colourways: [
      { name: 'Midnight Gold', tone: 'navy', c: { paper: '#16213a', ink: '#f1eadb', soft: '#a9adb8', g1: '#c9a560', g2: '#f3dfab', g3: '#9d7c43' } },
      { name: 'Emerald Night', tone: 'green', c: { paper: '#123128', ink: '#eff0e3', soft: '#a2b3a6', g1: '#c9a862', g2: '#f1e1ae', g3: '#987b43' } },
      { name: 'Plum Dusk', tone: 'maroon', c: { paper: '#3a1f36', ink: '#f3e8e6', soft: '#c0a7b6', g1: '#cfa76a', g2: '#f4e0b4', g3: '#a07c46' } },
    ],
    mockup: { surface: 'velvet', props: ['lantern', 'pearls', 'ribbon-dark'], envelope: 'jewel' },
    video: { style: 'cinematic' },
    render(c) {
      const R = rng(9);
      let stars = '';
      for (let i = 0; i < 40; i++) stars += at(R.range(30, 970).toFixed(0), R.range(30, 1370).toFixed(0), R() < .3 ? O.sparkle({ r: R.range(5, 10), color: c.g2 }) : `<circle r="${R.range(1, 2.4).toFixed(1)}" fill="${c.ink}"/>`, { op: R.range(.4, .9).toFixed(2) });
      return {
        css: `
        .ar{font-family:'Amiri';font-weight:700;font-size:120px;line-height:1.3;${foilText(c.g1, c.g2, c.g3)}}
        .h{font-family:'Cormorant Garamond';font-weight:500;font-size:76px;letter-spacing:.04em;color:${c.ink};line-height:1.05}
        .t{font-family:'Jost';font-size:16px;letter-spacing:.48em;text-transform:uppercase;color:${c.soft}}
        .s{font-family:'Cormorant Garamond';font-size:28px;color:${c.ink};line-height:1.55}`,
        html: paper({ grain: .04, dark: true }) + svg(stars, { l: 1 }) +
          svg(at(180, 0, O.lantern({ s: 1.2, color: c.g1, glow: c.g2, string: 150 })) + at(320, 0, O.lantern({ s: .85, color: c.g1, glow: c.g2, string: 70 })) + at(680, 0, O.lantern({ s: .85, color: c.g1, glow: c.g2, string: 110 })) + at(820, 0, O.lantern({ s: 1.2, color: c.g1, glow: c.g2, string: 40 })) + at(500, 170, O.crescent({ r: 56, color: c.g2, off: .4 }), { r: -25 }), { l: 2 }) +
          block(`<div class="ar">عيد مبارك</div>`, { top: 420, l: 3, cls: 'center' }) +
          block(`<div class="t">You are warmly invited to an</div>`, { top: 640, l: 4, cls: 'center' }) +
          block(`<div class="h">Eid Dinner<br>&amp; Gathering</div>`, { top: 690, l: 4, cls: 'center' }) +
          svg(at(500, 905, O.star8({ r: 14, color: c.g1, sw: 1.2, inner: false })) + `<line x1="330" y1="905" x2="470" y2="905" stroke="${c.g1}"/><line x1="530" y1="905" x2="670" y2="905" stroke="${c.g1}"/>`, { l: 5 }) +
          block(`<div class="s">Saturday, 13 March 2027 · 8 pm<br>The Hamid Family Home, Seremban<br><i>Come as you are, leave with full hearts</i></div>`, { top: 950, l: 5, cls: 'center' }) +
          sample(c.soft, 'bottom:80px'),
      };
    },
  },
  /* ------------------------------------------------------------ FST-003 */
  {
    code: FST(3), slug: 'evergreen-gathering', name: 'Evergreen Gathering', collection: 'festive',
    concept: 'Christmas Gathering',
    description: 'A half-wreath of hand-drawn pine, holly and glass baubles above a cosy, classic serif. Warm and timeless for Christmas suppers and year-end get-togethers.',
    styles: ['Classic', 'Botanical', 'Festive'], tone: 'green', lang: 'English',
    fonts: ['Playfair Display', 'Pinyon Script', 'Jost'],
    colourways: [
      { name: 'Classic Evergreen', tone: 'green', c: { paper: '#f6f1e6', pine: '#3e5a46', ink: '#2f3f33', soft: '#6f7f71', bauble: ['#a7473f', '#c9a35f', '#3e5a46'], berry: '#a2443c' } },
      { name: 'Frosted Blue', tone: 'blue', c: { paper: '#eef2f3', pine: '#4a6a72', ink: '#25384a', soft: '#6a7d8a', bauble: ['#9db7c9', '#d2d6dc', '#c9a35f'], berry: '#c2554b' } },
      { name: 'Red Velvet', tone: 'maroon', c: { paper: '#7a2229', pine: '#e8dcc6', ink: '#f6eee2', soft: '#e0c6b0', bauble: ['#f6eee2', '#d9b46c', '#c58f84'], berry: '#f6eee2' } },
    ],
    mockup: { surface: 'wood', props: ['pine', 'twine', 'candle'], envelope: 'kraft' },
    video: { style: 'reveal' },
    render(c) {
      const R = rng(4);
      let wr = '';
      for (let i = 0; i < 26; i++) {
        const a = 180 + (i / 25) * 180;
        const x = 500 + 380 * Math.cos(a * Math.PI / 180), y = 470 + 380 * Math.sin(a * Math.PI / 180);
        wr += at(x.toFixed(1), y.toFixed(1), O.pine({ len: R.range(110, 160), color: c.pine, seed: i, n: 12, sw: 1.2 }), { r: (a + 90 + R.range(-40, 40)).toFixed(0) });
      }
      [[200, 3], [330, 0], [500, 1], [670, 0], [800, 2]].forEach(([deg, k], i) => {
        const a = 180 + (deg / 1000) * 180 + 0;
        const x = 500 + 380 * Math.cos(a * Math.PI / 180);
      });
      const baubles = [[230, 250, 0], [400, 150, 1], [600, 150, 2], [770, 250, 0], [500, 110, 0]].map(([x, y, k], i) => at(x, y, O.bauble({ r: 26 - (i === 4 ? 4 : 0), color: c.bauble[k], string: 40 }))).join('');
      const hol = at(140, 400, O.holly({ s: 1.3, leaf: c.pine, berry: c.berry }), { r: -40 }) + at(860, 400, O.holly({ s: 1.3, leaf: c.pine, berry: c.berry }), { r: 220 });
      return {
        css: `
        .t{font-family:'Jost';font-size:16px;letter-spacing:.46em;text-transform:uppercase;color:${c.soft}}
        .h{font-family:'Playfair Display';font-size:92px;line-height:1;color:${c.ink}}
        .k{font-family:'Pinyon Script';font-size:84px;color:${c.soft};line-height:1}
        .s{font-family:'Playfair Display';font-size:27px;color:${c.ink};line-height:1.6}`,
        html: paper({ grain: .05 }) + svg(`<g filter="url(#soft)">${wr}${hol}</g>${baubles}`, { l: 1 }) +
          block(`<div class="t">Join us for a</div>`, { top: 560, l: 2, cls: 'center' }) +
          block(`<div class="h">Christmas<br>Supper</div>`, { top: 610, l: 3, cls: 'center' }) +
          block(`<div class="k">good food, warm hearts</div>`, { top: 830, l: 4, cls: 'center' }) +
          block(`<div class="s">Friday, 24 December 2027 · 7 pm<br>The Tan Family Home, Ipoh<br>Bring a little gift for the exchange</div>`, { top: 950, l: 5, cls: 'center' }) +
          sample(c.ink, 'bottom:110px'),
      };
    },
  },
  /* ------------------------------------------------------------ FST-004 */
  {
    code: FST(4), slug: 'midnight-toast', name: 'Midnight Toast', collection: 'festive',
    concept: 'New Year Celebration',
    description: 'Golden firework bursts frame a striking display year set in high-contrast type. Glamorous countdown energy for New Year parties and festive dinners.',
    styles: ['Luxe', 'Modern', 'Festive'], tone: 'mono', lang: 'English',
    fonts: ['Abril Fatface', 'Jost', 'Great Vibes'],
    colourways: [
      { name: 'Black & Gold', tone: 'mono', c: { paper: '#111113', ink: '#f2ece2', soft: '#9b978f', g1: '#cfa968', g2: '#f6e2b0', g3: '#9e7b42' } },
      { name: 'Midnight Silver', tone: 'navy', c: { paper: '#141a2c', ink: '#eef0f4', soft: '#9aa1b2', g1: '#a9aeb7', g2: '#f4f5f7', g3: '#757a85' } },
      { name: 'Champagne Light', tone: 'champagne', c: { paper: '#efe6d6', ink: '#2a2118', soft: '#7f6f5c', g1: '#b58c50', g2: '#e8cf97', g3: '#8b6a36' } },
    ],
    mockup: { surface: 'marble-dark', props: ['confetti-gold', 'ribbon-dark', 'coupe'], envelope: 'black' },
    video: { style: 'playful' },
    render(c) {
      const fw = [[230, 230, 120, 1], [760, 210, 150, 2], [900, 420, 60, 3], [90, 400, 60, 4], [520, 110, 70, 5]].map(([x, y, r, s]) => at(x, y, O.firework({ r, color: c.g1, n: 20, seed: s }))).join('');
      return {
        css: `
        .t{font-family:'Jost';font-size:17px;letter-spacing:.5em;text-transform:uppercase;color:${c.soft}}
        .y{font-family:'Abril Fatface';font-size:300px;line-height:1;letter-spacing:-.02em;${foilText(c.g1, c.g2, c.g3)}}
        .k{font-family:'Great Vibes';font-size:96px;color:${c.ink};line-height:1}
        .s{font-family:'Jost';font-weight:300;font-size:22px;letter-spacing:.26em;text-transform:uppercase;line-height:1.9;color:${c.ink}}`,
        html: paper({ grain: .04, dark: c.paper < '#5' }) + svg(fw, { l: 1 }) +
          block(`<div class="t">Countdown to</div>`, { top: 420, l: 2, cls: 'center' }) +
          block(`<div class="y">2028</div>`, { top: 460, l: 3, cls: 'center' }) +
          block(`<div class="k">Cheers to new beginnings</div>`, { top: 800, l: 4, cls: 'center' }) +
          svg(at(500, 950, O.sparkle({ r: 18, color: c.g2 })) + at(440, 960, O.sparkle({ r: 9, color: c.g1 })) + at(560, 960, O.sparkle({ r: 9, color: c.g1 })), { l: 5 }) +
          block(`<div class="s">Friday, 31 December 2027 · 9 pm till late<br>Skyline Terrace, Johor Bahru<br>Dress to sparkle</div>`, { top: 1060, l: 5, cls: 'center' }) +
          sample(c.soft, 'bottom:70px'),
      };
    },
  },
];
