import * as O from '../lib/orn.mjs';
import { svg, block, at, paper, sample, foilText, W, H } from '../lib/kit.mjs';

const SPC = (n) => `SPC-00${n}`;

export default [
  /* ------------------------------------------------------------ SPC-001 */
  {
    code: SPC(1), slug: 'come-home', name: 'Come Home', collection: 'special-occasions',
    concept: 'Housewarming',
    description: 'A hand-drawn house and key in warm terracotta line art with an easy, friendly serif. Welcoming and relaxed for housewarmings and doa selamat rumah baru.',
    styles: ['Illustrated', 'Minimal', 'Modern'], tone: 'mocha', lang: 'English',
    fonts: ['Fraunces', 'Caveat', 'Outfit'],
    colourways: [
      { name: 'Terracotta & Sand', tone: 'mocha', c: { paper: '#f3e7d8', ink: '#4b2e22', line: '#b5603f', soft: '#8b6a58', arch: '#ead6c0' } },
      { name: 'Olive & Oat', tone: 'sage', c: { paper: '#efeadb', ink: '#33392a', line: '#6c7f4a', soft: '#73795f', arch: '#e2e0cc' } },
      { name: 'Denim & Linen', tone: 'blue', c: { paper: '#eeece6', ink: '#23324a', line: '#456a96', soft: '#66758a', arch: '#dde3ea' } },
    ],
    mockup: { surface: 'linen', props: ['key', 'twine', 'olive'], envelope: 'kraft' },
    video: { style: 'detail' },
    render(c) {
      return {
        css: `
        .k{font-family:'Caveat';font-size:62px;color:${c.line};line-height:1}
        .h{font-family:'Fraunces';font-weight:400;font-size:104px;line-height:1;letter-spacing:-.02em;color:${c.ink}}
        .h i{font-style:italic;font-weight:300}
        .s{font-family:'Outfit';font-weight:400;font-size:22px;letter-spacing:.22em;text-transform:uppercase;line-height:1.9;color:${c.ink}}
        .b{font-family:'Fraunces';font-style:italic;font-size:28px;color:${c.soft};line-height:1.5}`,
        html: paper({ grain: .06 }) +
          svg(`<path d="${O.archPath(250, 110, 500, 470)}" fill="${c.arch}"/>`, { l: 1 }) +
          svg(at(500, 440, O.houseLine({ s: 1.45, color: c.line, sw: 2 })) + at(700, 220, O.keyLine({ s: .9, color: c.line, sw: 2 }), { r: -30 }), { l: 2 }) +
          block(`<div class="k">we've got the keys!</div>`, { top: 640, l: 3, cls: 'center' }) +
          block(`<div class="h">Come <i>home</i><br>with us</div>`, { top: 720, l: 4, cls: 'center' }) +
          block(`<div class="b">A housewarming &amp; doa selamat for our new home</div>`, { top: 960, l: 5, cls: 'center' }) +
          block(`<div class="s">Saturday · 5 June 2027 · 12 pm<br>No. 8, Jalan Cempaka, Cyberjaya<br>Hosted by Irwan &amp; Mira</div>`, { top: 1040, l: 6, cls: 'center' }) +
          sample(c.ink, 'bottom:80px'),
      };
    },
  },
  /* ------------------------------------------------------------ SPC-002 */
  {
    code: SPC(2), slug: 'silver-years', name: 'Silver Years', collection: 'special-occasions',
    concept: 'Anniversary',
    description: 'A foil-effect numeral cradled in a fine laurel, set on soft dove grey with an elegant script. Graceful for silver, ruby and golden anniversaries.',
    styles: ['Elegant', 'Classic', 'Luxe'], tone: 'mono', lang: 'English',
    fonts: ['Gilda Display', 'Italianno', 'Jost'],
    colourways: [
      { name: 'Silver Dove', tone: 'mono', c: { paper: '#e6e5e2', ink: '#2b2c30', soft: '#6e7076', g1: '#7a7e85', g2: '#c9ccd1', g3: '#4f535a' } },
      { name: 'Ruby Forty', tone: 'maroon', c: { paper: '#f2e4e1', ink: '#4a1f26', soft: '#8b5e63', g1: '#a63a46', g2: '#e59aa2', g3: '#76212c' } },
      { name: 'Golden Fifty', tone: 'champagne', c: { paper: '#f1e9da', ink: '#3b2e1e', soft: '#7f6d55', g1: '#b48b4e', g2: '#f1dba6', g3: '#87673a' } },
    ],
    mockup: { surface: 'marble', props: ['pearls', 'ribbon', 'seal'], envelope: 'champagne' },
    video: { style: 'tilt' },
    render(c) {
      const gid = 'sg2';
      return {
        css: `
        .t{font-family:'Jost';font-size:16px;letter-spacing:.48em;text-transform:uppercase;color:${c.soft}}
        .num{font-family:'Gilda Display';font-size:330px;line-height:1;${foilText(c.g1, c.g2, c.g3)}}
        .k{font-family:'Italianno';font-size:110px;color:${c.ink};line-height:1}
        .h{font-family:'Gilda Display';font-size:44px;letter-spacing:.06em;color:${c.ink}}
        .s{font-family:'Jost';font-weight:300;font-size:21px;letter-spacing:.24em;text-transform:uppercase;line-height:1.9;color:${c.ink}}`,
        html: paper({ grain: .05 }) +
          svg(`<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.g3}"/><stop offset=".5" stop-color="${c.g2}"/><stop offset="1" stop-color="${c.g1}"/></linearGradient></defs>` + at(500, 420, O.laurel({ r: 230, color: `url(#${gid})`, n: 16, line: true, sw: 1.3, open: 70 })), { l: 1 }) +
          block(`<div class="t">Celebrating</div>`, { top: 170, l: 2, cls: 'center' }) +
          block(`<div class="num">25</div>`, { top: 230, l: 3, cls: 'center' }) +
          block(`<div class="h">years of love</div>`, { top: 610, l: 4, cls: 'center' }) +
          block(`<div class="k">Rahim &amp; Salmah</div>`, { top: 720, l: 5, cls: 'center' }) +
          svg(`<line x1="420" y1="890" x2="580" y2="890" stroke="${c.soft}" stroke-width="1"/>`, { l: 6 }) +
          block(`<div class="s">Join our family for a<br>silver anniversary dinner<br><br>Saturday · 19 June 2027 · 7.30 pm<br>Seri Pagi Restaurant, Kuala Lumpur</div>`, { top: 930, l: 6, cls: 'center' }) +
          sample(c.soft, 'bottom:80px'),
      };
    },
  },
  /* ------------------------------------------------------------ SPC-003 */
  {
    code: SPC(3), slug: 'the-next-chapter', name: 'The Next Chapter', collection: 'special-occasions',
    concept: 'Retirement / Family Celebration',
    description: 'A sailboat line drawing heading for open water, with a literary serif and a warm handwritten note. Made for retirements, reunions and private celebrations.',
    styles: ['Illustrated', 'Modern', 'Minimal'], tone: 'blue', lang: 'English',
    fonts: ['Fraunces', 'Caveat', 'Jost'],
    colourways: [
      { name: 'Deep Teal & Sand', tone: 'blue', c: { paper: '#24474a', ink: '#f1e9db', soft: '#b9c7c3', line: '#e3cfa8', sun: '#e3b77a' } },
      { name: 'Sand & Navy', tone: 'ivory', c: { paper: '#efe6d6', ink: '#1f2f45', soft: '#6a7484', line: '#2f4a6b', sun: '#e0a96d' } },
      { name: 'Sunset Clay', tone: 'mocha', c: { paper: '#c97b5c', ink: '#fbf1e6', soft: '#f4d6c2', line: '#fbf1e6', sun: '#f5d08c' } },
    ],
    mockup: { surface: 'linen-dark', props: ['pen', 'twine', 'card'], envelope: 'sand' },
    video: { style: 'cinematic' },
    render(c) {
      return {
        css: `
        .t{font-family:'Jost';font-size:16px;letter-spacing:.46em;text-transform:uppercase;color:${c.soft}}
        .h{font-family:'Fraunces';font-weight:300;font-size:108px;line-height:1;letter-spacing:-.02em;color:${c.ink}}
        .h i{font-style:italic}
        .k{font-family:'Caveat';font-size:56px;color:${c.sun};line-height:1.1}
        .s{font-family:'Jost';font-weight:300;font-size:21px;letter-spacing:.22em;text-transform:uppercase;line-height:1.9;color:${c.ink}}`,
        html: paper({ grain: .05, dark: c.paper < '#9' }) +
          svg(`<circle cx="640" cy="300" r="84" fill="${c.sun}" opacity=".9"/>` + at(470, 360, O.sailboat({ s: 1.6, color: c.line, sw: 2 })), { l: 1 }) +
          block(`<div class="t">Fair winds, Cikgu Zainal</div>`, { top: 560, l: 2, cls: 'center' }) +
          block(`<div class="h">The <i>next</i><br>chapter</div>`, { top: 620, l: 3, cls: 'center' }) +
          block(`<div class="k">after 32 wonderful years of teaching</div>`, { top: 860, l: 4, cls: 'center' }) +
          block(`<div class="s">A retirement celebration<br>Sunday · 25 July 2027 · 11 am<br>Dewan Sekolah, Kuala Terengganu</div>`, { top: 980, l: 5, cls: 'center' }) +
          sample(c.soft, 'bottom:80px'),
      };
    },
  },
];
