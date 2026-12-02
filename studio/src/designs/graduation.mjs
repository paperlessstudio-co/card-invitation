import * as O from '../lib/orn.mjs';
import { svg, block, at, paper, sample, foilText, W, H } from '../lib/kit.mjs';

const GRD = (n) => `GRD-00${n}`;

export default [
  /* ------------------------------------------------------------ GRD-001 */
  {
    code: GRD(1), slug: 'laurel-and-ink', name: 'Laurel & Ink', collection: 'graduation',
    concept: 'University Graduation',
    description: 'A foil-effect laurel wreath and stately roman capitals on a deep academic ground. Proud, formal and worthy of the convocation hall.',
    styles: ['Classic', 'Elegant', 'Luxe'], tone: 'navy', lang: 'English',
    fonts: ['Cinzel', 'EB Garamond', 'Pinyon Script'],
    colourways: [
      { name: 'Academic Navy', tone: 'navy', c: { paper: '#1d2740', ink: '#f1ebdf', soft: '#b9b4ab', g1: '#c9a464', g2: '#f3e0b0', g3: '#9b7a43' } },
      { name: 'Oxford Green', tone: 'green', c: { paper: '#1f3a30', ink: '#eff0e4', soft: '#b5bba9', g1: '#c8aa6b', g2: '#f1e3b8', g3: '#987b45' } },
      { name: 'Scholar Burgundy', tone: 'maroon', c: { paper: '#4b1f2a', ink: '#f4e9de', soft: '#cdb6ab', g1: '#cda769', g2: '#f5e2b5', g3: '#a07c44' } },
    ],
    mockup: { surface: 'wood-dark', props: ['tassel', 'pen', 'seal-dark'], envelope: 'jewel' },
    video: { style: 'reveal' },
    render(c) {
      const gid = 'lg1';
      return {
        css: `
        .t{font-family:'Cinzel';font-size:22px;letter-spacing:.34em;color:${c.soft}}
        .n{font-family:'Cinzel';font-size:76px;letter-spacing:.08em;line-height:1.1;${foilText(c.g1, c.g2, c.g3)}}
        .k{font-family:'Pinyon Script';font-size:60px;color:${c.ink}}
        .b{font-family:'EB Garamond';font-style:italic;font-size:30px;color:${c.ink};line-height:1.5}
        .s{font-family:'EB Garamond';font-size:26px;letter-spacing:.12em;color:${c.ink};line-height:1.7}`,
        html: paper({ grain: .05, dark: true }) +
          svg(`<rect x="56" y="56" width="888" height="1288" fill="none" stroke="${c.g1}" stroke-width="1"/><rect x="68" y="68" width="864" height="1264" fill="none" stroke="${c.g1}" stroke-width=".5"/>`, { l: 1 }) +
          svg(`<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.g3}"/><stop offset=".45" stop-color="${c.g2}"/><stop offset="1" stop-color="${c.g1}"/></linearGradient></defs>` + at(500, 360, O.laurel({ r: 175, color: `url(#${gid})`, n: 14, leaf: 1.15 })) + at(500, 345, O.mortarboard({ s: 1.4, color: c.g1, tassel: c.g2, line: true, sw: 2 })), { l: 2 }) +
          block(`<div class="t">With pride we celebrate</div>`, { top: 600, l: 3, cls: 'center' }) +
          block(`<div class="n">Aiman Hakimi</div>`, { top: 650, l: 4, cls: 'center' }) +
          block(`<div class="b">Bachelor of Architecture (Hons)<br>Class of 2027</div>`, { top: 770, l: 5, cls: 'center' }) +
          svg(at(500, 905, O.flourish({ w: 260, color: c.g1, style: 3 })), { l: 5 }) +
          block(`<div class="k">a graduation celebration</div>`, { top: 940, l: 6, cls: 'center' }) +
          block(`<div class="s">Saturday · 23 October 2027 · 7 pm<br>The Scholars' Hall, Kuala Lumpur</div>`, { top: 1045, l: 6, cls: 'center' }) +
          sample(c.soft, 'bottom:96px'),
      };
    },
  },
  /* ------------------------------------------------------------ GRD-002 */
  {
    code: GRD(2), slug: 'class-of', name: 'Class Of', collection: 'graduation',
    concept: 'Graduation Party',
    description: 'A bold poster layout with chunky geometric type, a tossed mortarboard and warm earthy colour blocks. Loud, proud and party-ready.',
    styles: ['Modern', 'Playful', 'Editorial'], tone: 'mocha', lang: 'English',
    fonts: ['Unbounded', 'Caveat', 'Manrope'],
    colourways: [
      { name: 'Terracotta', tone: 'mocha', c: { paper: '#f2e6d6', block: '#c4643f', ink: '#2c2420', soft: '#7d6656', cap: '#2c2420', tassel: '#e8b04b' } },
      { name: 'Cobalt', tone: 'blue', c: { paper: '#ecebe6', block: '#2f56a3', ink: '#151b2c', soft: '#5f6782', cap: '#151b2c', tassel: '#f0c24b' } },
      { name: 'Forest', tone: 'green', c: { paper: '#eeeadf', block: '#3e6b4f', ink: '#1d2a21', soft: '#5f6f62', cap: '#1d2a21', tassel: '#e9b04f' } },
    ],
    mockup: { surface: 'concrete', props: ['confetti', 'tassel', 'clip'], envelope: 'kraft' },
    video: { style: 'structured' },
    render(c) {
      return {
        css: `
        .h{font-family:'Unbounded';font-weight:800;font-size:122px;line-height:.9;letter-spacing:-.03em;color:${c.paper};text-transform:uppercase}
        .y{font-family:'Unbounded';font-weight:800;font-size:250px;line-height:.8;letter-spacing:-.05em;color:${c.ink}}
        .k{font-family:'Caveat';font-size:64px;color:${c.block};line-height:1}
        .s{font-family:'Manrope';font-weight:600;font-size:22px;letter-spacing:.14em;text-transform:uppercase;line-height:1.8;color:${c.ink}}
        .s span{color:${c.soft}}`,
        html: paper({ grain: .05 }) +
          svg(`<rect x="0" y="0" width="${W}" height="560" fill="${c.block}"/>`, { l: 1 }) +
          block(`<div class="h">Class<br>of</div>`, { top: 110, left: 80, l: 2 }) +
          svg(at(760, 250, O.mortarboard({ s: 2.2, color: c.cap, tassel: c.tassel }), { r: -14 }), { l: 3 }) +
          block(`<div class="y">2027</div>`, { top: 470, left: 64, l: 3 }) +
          block(`<div class="k">come celebrate Nurul's big day!</div>`, { top: 790, left: 80, l: 4 }) +
          svg(`<line x1="80" y1="890" x2="920" y2="890" stroke="${c.ink}" stroke-width="3"/>`, { l: 5 }) +
          block(`<div style="display:flex;gap:60px"><div class="s"><span>When</span><br>Saturday<br>30 Oct 2027<br>4 – 8 pm</div><div class="s"><span>Where</span><br>The Backyard<br>Jalan Ampang<br>Kuala Lumpur</div><div class="s"><span>Bring</span><br>Good vibes<br>&amp; an empty<br>stomach</div></div>`, { top: 925, left: 80, l: 5 }) +
          sample(c.ink, 'left:80px;text-align:left;bottom:70px'),
      };
    },
  },
  /* ------------------------------------------------------------ GRD-003 */
  {
    code: GRD(3), slug: 'scholars-note', name: "Scholar's Note", collection: 'graduation',
    concept: 'Minimal Academic Celebration',
    description: 'A quiet crest of an open book and star above restrained classical capitals on a calm, muted ground. Thoughtful and minimal for announcements or small gatherings.',
    styles: ['Minimal', 'Classic', 'Elegant'], tone: 'sage', lang: 'English',
    fonts: ['Marcellus', 'Cormorant Garamond'],
    colourways: [
      { name: 'Sage Ivory', tone: 'sage', c: { paper: '#e5e7dc', ink: '#33402f', soft: '#6e7a62', line: '#8b9779' } },
      { name: 'Stone Blue', tone: 'blue', c: { paper: '#e3e6ea', ink: '#26344a', soft: '#5f6b7d', line: '#7f8ca0' } },
      { name: 'Warm Sand', tone: 'ivory', c: { paper: '#ede5d8', ink: '#47362a', soft: '#86715f', line: '#a18b72' } },
    ],
    mockup: { surface: 'plaster', props: ['pen', 'vellum', 'clip'], envelope: 'paper-white' },
    video: { style: 'detail' },
    render(c) {
      return {
        css: `
        .t{font-family:'Marcellus';font-size:20px;letter-spacing:.42em;color:${c.soft}}
        .h{font-family:'Marcellus';font-size:62px;letter-spacing:.14em;color:${c.ink};line-height:1.15}
        .b{font-family:'Cormorant Garamond';font-style:italic;font-size:32px;color:${c.ink};line-height:1.5}
        .s{font-family:'Cormorant Garamond';font-size:27px;letter-spacing:.06em;color:${c.ink};line-height:1.6}`,
        html: paper({ grain: .06 }) +
          svg(`<rect x="80" y="80" width="840" height="1240" fill="none" stroke="${c.line}" stroke-width="1"/>` + at(500, 80, `<rect x="-60" y="-8" width="120" height="16" fill="${c.paper}"/>`) + at(500, 80, O.star8({ r: 9, color: c.line, sw: 1, inner: false })), { l: 1 }) +
          svg(at(500, 330, O.bookOpen({ s: 1.2, color: c.ink, sw: 1.6 })) + at(500, 220, O.star5({ r: 14, color: c.line })), { l: 2 }) +
          block(`<div class="t">With gratitude &amp; pride</div>`, { top: 470, l: 3, cls: 'center' }) +
          block(`<div class="h">Iman Natasha</div>`, { top: 530, l: 4, cls: 'center' }) +
          block(`<div class="b">Master of Science in Data Science<br>Universiti Malaya, 2027</div>`, { top: 640, l: 4, cls: 'center' }) +
          svg(`<line x1="440" y1="790" x2="560" y2="790" stroke="${c.line}" stroke-width="1"/>`, { l: 5 }) +
          block(`<div class="s">You are warmly invited to an<br>intimate graduation tea<br><br>Sunday, 7 November 2027 · 4 pm<br>Our home, Petaling Jaya</div>`, { top: 830, l: 5, cls: 'center' }) +
          sample(c.soft, 'bottom:120px'),
      };
    },
  },
];
