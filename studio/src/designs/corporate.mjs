import * as O from '../lib/orn.mjs';
import { svg, block, at, paper, sample, foilText, W, H } from '../lib/kit.mjs';

const CRP = (n) => `CRP-00${n}`;

export default [
  /* ------------------------------------------------------------ CRP-001 */
  {
    code: CRP(1), slug: 'launch-edition', name: 'Launch Edition', collection: 'corporate',
    concept: 'Product Launch / Corporate Event',
    description: 'A Swiss-style grid, oversized sans-serif and a single champagne accent line. Clean, structured and confident for launches, networking nights and corporate events.',
    styles: ['Modern', 'Minimal', 'Corporate'], tone: 'mono', lang: 'English',
    fonts: ['Syne', 'Manrope'],
    colourways: [
      { name: 'Graphite & Champagne', tone: 'mono', c: { paper: '#1e1f21', ink: '#f2efe9', soft: '#8f8d88', acc: '#d4b98a', grid: '#3a3b3e' } },
      { name: 'Paper & Cobalt', tone: 'blue', c: { paper: '#f1f0ec', ink: '#14161c', soft: '#73767d', acc: '#2f56c9', grid: '#d8d7d2' } },
      { name: 'Clay & Ink', tone: 'mocha', c: { paper: '#d9c7b3', ink: '#1f1915', soft: '#6e5f52', acc: '#8d3f26', grid: '#c4b19c' } },
    ],
    mockup: { surface: 'concrete', props: ['clip', 'pen', 'card'], envelope: 'black' },
    video: { style: 'structured' },
    render(c) {
      let grid = '';
      for (let x = 80; x <= 920; x += 140) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="${c.grid}" stroke-width="1"/>`;
      return {
        css: `
        .t{font-family:'Manrope';font-weight:600;font-size:16px;letter-spacing:.32em;text-transform:uppercase;color:${c.soft}}
        .h{font-family:'Syne';font-weight:800;font-size:116px;line-height:.86;letter-spacing:-.04em;color:${c.ink};text-transform:uppercase}
        .p{font-family:'Syne';font-weight:500;font-size:46px;line-height:1.1;color:${c.acc}}
        .s{font-family:'Manrope';font-weight:500;font-size:21px;line-height:1.7;color:${c.ink}}
        .s b{display:block;font-weight:600;font-size:14px;letter-spacing:.3em;text-transform:uppercase;color:${c.soft};margin-bottom:8px}`,
        html: paper({ grain: .04, dark: c.paper < '#5' }) + svg(grid, { l: 1 }) +
          block(`<div style="display:flex;justify-content:space-between"><span class="t">Invitation</span><span class="t">No. 027</span></div>`, { top: 80, left: 80, right: 80, l: 1 }) +
          block(`<div class="h">The<br>Launch</div>`, { top: 260, left: 72, l: 2 }) +
          svg(`<rect x="80" y="610" width="280" height="6" fill="${c.acc}"/>`, { l: 3 }) +
          block(`<div class="p">Introducing the<br>Lumen Series</div>`, { top: 650, left: 80, l: 3 }) +
          block(`<div class="s" style="max-width:560px">Join Arca Studio for an evening of first looks, conversation and cocktails as we unveil our newest collection.</div>`, { top: 810, left: 80, l: 4 }) +
          block(`<div style="display:grid;grid-template-columns:280px 280px 240px"><div class="s"><b>Date</b>Thursday<br>14 Oct 2027</div><div class="s"><b>Time</b>7.00 pm<br>— 10.00 pm</div><div class="s"><b>Venue</b>Level 32<br>Menara Arca, KL</div></div>`, { top: 1010, left: 80, l: 5 }) +
          block(`<div class="t" style="font-size:13px">RSVP by 1 October · Strictly by invitation</div>`, { top: 1240, left: 80, l: 6 }) +
          sample(c.soft, 'left:80px;text-align:left;bottom:60px'),
      };
    },
  },
  /* ------------------------------------------------------------ CRP-002 */
  {
    code: CRP(2), slug: 'grand-opening', name: 'Grand Opening', collection: 'corporate',
    concept: 'Business Opening',
    description: 'A ribbon awaiting its cut stretches across a classic, shop-front style layout. Warm and welcoming for new stores, cafés, studios and offices.',
    styles: ['Classic', 'Modern', 'Corporate'], tone: 'green', lang: 'English',
    fonts: ['Gilda Display', 'Tenor Sans', 'Pinyon Script'],
    colourways: [
      { name: 'Forest & Cream', tone: 'green', c: { paper: '#24412f', panel: '#f5efe2', ink: '#24412f', soft: '#6e7f70', ribbon: '#b8463b', dark: '#8a3029', acc: '#c9a86a' } },
      { name: 'Mocha & Blush', tone: 'mocha', c: { paper: '#5b4031', panel: '#f8eee6', ink: '#4a3226', soft: '#8b7364', ribbon: '#d68f86', dark: '#a8665e', acc: '#c9a173' } },
      { name: 'Navy & Butter', tone: 'navy', c: { paper: '#1f2c45', panel: '#f8f3e3', ink: '#1f2c45', soft: '#66708a', ribbon: '#e2b24e', dark: '#b28525', acc: '#c9a86a' } },
    ],
    mockup: { surface: 'wood', props: ['ribbon', 'card', 'pen'], envelope: 'kraft' },
    video: { style: 'structured' },
    render(c) {
      return {
        css: `
        .t{font-family:'Tenor Sans';font-size:18px;letter-spacing:.42em;text-transform:uppercase;color:${c.soft}}
        .h{font-family:'Gilda Display';font-size:100px;line-height:1;color:${c.ink}}
        .n{font-family:'Pinyon Script';font-size:96px;color:${c.dark};line-height:1}
        .s{font-family:'Tenor Sans';font-size:22px;letter-spacing:.16em;text-transform:uppercase;line-height:1.9;color:${c.ink}}
        .b{font-family:'Gilda Display';font-size:28px;color:${c.ink};line-height:1.5}`,
        html: paper({ grain: .05, dark: true }) +
          svg(`<rect x="70" y="70" width="860" height="1260" fill="${c.panel}"/><rect x="92" y="92" width="816" height="1216" fill="none" stroke="${c.acc}" stroke-width="1"/>`, { l: 1 }) +
          block(`<div class="t">You're invited to the</div>`, { top: 200, l: 2, cls: 'center' }) +
          block(`<div class="h">Grand<br>Opening</div>`, { top: 255, l: 2, cls: 'center' }) +
          svg(at(70, 520, O.ribbonCut({ w: 860, color: c.ribbon, dark: c.dark })) + at(500, 533, O.bow({ s: 1.1, color: c.ribbon, dark: c.dark })), { l: 3 }) +
          block(`<div class="b">of our very first home</div>`, { top: 640, l: 4, cls: 'center' }) +
          block(`<div class="n">Bakehouse &amp; Co.</div>`, { top: 695, l: 4, cls: 'center' }) +
          svg(at(500, 860, O.flourish({ w: 200, color: c.acc, style: 3 })), { l: 5 }) +
          block(`<div class="s">Saturday · 2 October 2027<br>Ribbon cutting at 10 am<br>12 Jalan Telawi, Bangsar</div>`, { top: 900, l: 5, cls: 'center' }) +
          block(`<div class="b" style="font-style:italic;font-size:24px">Coffee, pastries &amp; a little surprise for every guest</div>`, { top: 1110, l: 6, cls: 'center' }) +
          sample(c.ink, 'bottom:140px'),
      };
    },
  },
  /* ------------------------------------------------------------ CRP-003 */
  {
    code: CRP(3), slug: 'evening-of-gratitude', name: 'An Evening of Gratitude', collection: 'corporate',
    concept: 'Appreciation / Exclusive Dinner',
    description: 'A foil-effect monogram medallion, formal serif and a flowing signature script on ink black. Exclusive and gracious for appreciation dinners and private events.',
    styles: ['Luxe', 'Elegant', 'Corporate'], tone: 'mono', lang: 'English',
    fonts: ['Prata', 'Monsieur La Doulaise', 'Jost'],
    colourways: [
      { name: 'Black Tie Gold', tone: 'mono', c: { paper: '#121212', ink: '#efe8dc', soft: '#a49d92', g1: '#c9a465', g2: '#f3e0b1', g3: '#98773f' } },
      { name: 'Emerald Gold', tone: 'green', c: { paper: '#0f2e26', ink: '#eef0e6', soft: '#a2ae9f', g1: '#c9aa6a', g2: '#f2e3b5', g3: '#987b45' } },
      { name: 'Ivory Engraved', tone: 'ivory', c: { paper: '#f2ece1', ink: '#1d1b18', soft: '#6f685d', g1: '#a9874f', g2: '#dcc28b', g3: '#7f6335' } },
    ],
    mockup: { surface: 'marble-dark', props: ['seal-dark', 'ribbon-dark', 'card'], envelope: 'black' },
    video: { style: 'tilt' },
    render(c) {
      const gid = 'mg3';
      return {
        css: `
        .t{font-family:'Jost';font-size:16px;letter-spacing:.5em;text-transform:uppercase;color:${c.soft}}
        .m{font-family:'Prata';font-size:56px;letter-spacing:.1em;${foilText(c.g1, c.g2, c.g3)}}
        .h{font-family:'Prata';font-size:66px;line-height:1.15;color:${c.ink}}
        .n{font-family:'Monsieur La Doulaise';font-size:92px;line-height:1;${foilText(c.g1, c.g2, c.g3)}}
        .s{font-family:'Jost';font-weight:300;font-size:20px;letter-spacing:.26em;text-transform:uppercase;line-height:2;color:${c.ink}}`,
        html: paper({ grain: .04, dark: c.paper < '#5' }) +
          svg(`<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.g3}"/><stop offset=".5" stop-color="${c.g2}"/><stop offset="1" stop-color="${c.g1}"/></linearGradient></defs><rect x="60" y="60" width="880" height="1280" fill="none" stroke="url(#${gid})" stroke-width="1.2"/>` + at(500, 260, O.medallion({ r: 110, color: `url(#${gid})`, sw: 1.3, n: 16 })) + `<circle cx="500" cy="260" r="58" fill="${c.paper}" stroke="url(#${gid})" stroke-width="1"/>`, { l: 1 }) +
          block(`<div class="m">AS</div>`, { top: 218, l: 2, cls: 'center' }) +
          block(`<div class="t">Arca Studio requests the pleasure of your company at</div>`, { top: 450, left: 120, right: 120, l: 3, cls: 'center' }) +
          block(`<div class="h">An Evening<br>of Gratitude</div>`, { top: 520, l: 4, cls: 'center' }) +
          block(`<div class="n">for our valued partners</div>`, { top: 700, l: 5, cls: 'center' }) +
          block(`<div class="s">Friday · 10 December 2027<br>Seven o'clock in the evening<br>The Library, Hotel Majestic<br>Kuala Lumpur</div>`, { top: 880, l: 6, cls: 'center' }) +
          block(`<div class="t" style="font-size:13px">Black tie · RSVP by 25 November</div>`, { top: 1160, l: 6, cls: 'center' }) +
          sample(c.soft, 'bottom:90px'),
      };
    },
  },
];
