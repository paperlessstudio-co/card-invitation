import * as O from '../lib/orn.mjs';
import { svg, block, at, paper, sample, deckle, foilText, W, H } from '../lib/kit.mjs';

const WED = (n) => `WED-00${n}`;

export default [
  /* ------------------------------------------------------------ WED-001 */
  {
    code: WED(1), slug: 'seri-laman', name: 'Seri Laman', collection: 'wedding',
    concept: 'Islamic Wedding',
    description: 'A softly pointed mihrab arch framed by a fine eight-point geometric lattice, with Bismillah calligraphy and a Quranic verse to close. Serene, reverent and refined.',
    styles: ['Islamic', 'Classic', 'Elegant'], tone: 'champagne', lang: 'Bahasa Melayu',
    fonts: ['Cormorant Garamond', 'Pinyon Script', 'Cinzel', 'Aref Ruqaa'],
    colourways: [
      { name: 'Champagne Ivory', tone: 'champagne', c: { paper: '#f4ecdf', panel: '#fbf7f0', gold: '#b8955f', ink: '#4f3a26', soft: '#8b6f4e' } },
      { name: 'Sage & Gold', tone: 'sage', c: { paper: '#e9ece0', panel: '#f8f8f2', gold: '#a8915f', ink: '#36432f', soft: '#6f7d62' } },
      { name: 'Dusty Rose', tone: 'rose', c: { paper: '#f1e2dc', panel: '#fcf6f3', gold: '#b48a6a', ink: '#5b3338', soft: '#93666a' } },
    ],
    mockup: { surface: 'travertine', props: ['seal', 'pearls', 'ribbon'], envelope: 'ivory-gold' },
    video: { style: 'reveal' },
    render(c) {
      const pat = O.islamicPattern({ s: 90, color: c.gold, sw: 1, op: .45 });
      const arch = O.mihrabPath(120, 110, 760, 1180, .2);
      const arch2 = O.mihrabPath(104, 90, 792, 1216, .2);
      return {
        css: `
        .bis{font-family:'Aref Ruqaa';font-size:56px;color:${c.gold};direction:rtl}
        .sal{font-family:'Cormorant Garamond';font-style:italic;font-size:23px;color:${c.soft}}
        .k{font-family:'Cinzel';font-size:22px;letter-spacing:.34em;color:${c.ink}}
        .b{font-family:'Cormorant Garamond';font-size:26px;line-height:1.45;color:${c.ink}}
        .n{font-family:'Pinyon Script';font-size:92px;line-height:1.08;color:${c.ink}}
        .amp{font-family:'Cormorant Garamond';font-style:italic;font-size:52px;color:${c.gold};line-height:1}
        .d{font-family:'Cinzel';font-size:24px;letter-spacing:.22em;color:${c.ink}}
        .s{font-family:'Cormorant Garamond';font-size:25px;line-height:1.5;color:${c.ink}}
        .v{font-family:'Cormorant Garamond';font-style:italic;font-size:21px;line-height:1.45;color:${c.soft}}`,
        html: svg(`<defs>${pat.def}</defs><rect width="${W}" height="${H}" fill="${pat.fill}"/>`, { l: 1 }) + paper({ grain: .06 }) +
          svg(`<path d="${arch2}" fill="none" stroke="${c.gold}" stroke-width="1.2"/><path d="${arch}" fill="${c.panel}" stroke="${c.gold}" stroke-width="2.4"/>` +
            at(500, 1290, O.star8({ r: 22, color: c.gold, fill: c.panel, sw: 1.4 })), { l: 2 }) +
          svg(at(500, 200, O.star8({ r: 16, color: c.gold, sw: 1.2 })), { l: 3 }) +
          block(`<div class="bis">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`, { top: 238, l: 3, cls: 'center' }) +
          block(`<div class="sal">Assalamualaikum warahmatullahi wabarakatuh</div>`, { top: 335, l: 3, cls: 'center' }) +
          block(`<div class="k">Walimatulurus</div>`, { top: 395, l: 4, cls: 'center' }) +
          block(`<div class="b">Dengan penuh rasa syukur, kami mempersilakan<br>anda sekeluarga ke majlis perkahwinan</div>`, { top: 448, l: 4, cls: 'center' }) +
          block(`<div class="n">Nur Iman</div><div class="amp">&amp;</div><div class="n">Muhammad Adam</div>`, { top: 555, l: 5, cls: 'center' }) +
          svg(at(500, 880, O.flourish({ w: 300, color: c.gold, style: 3 })), { l: 6 }) +
          block(`<div class="d">Ahad · 18 April 2027</div>`, { top: 912, l: 6, cls: 'center' }) +
          block(`<div class="s">12.00 tengah hari – 4.00 petang<br>Laman Seri Melur, Putrajaya</div>`, { top: 968, l: 6, cls: 'center' }) +
          block(`<div class="v">“Dan di antara tanda-tanda kebesaran-Nya, Dia menciptakan<br>untukmu pasangan hidup dari jenismu sendiri.”<br>— Surah Ar-Rum : 21</div>`, { top: 1088, l: 7, cls: 'center' }) +
          sample(c.ink, 'bottom:30px'),
      };
    },
  },
  /* ------------------------------------------------------------ WED-002 */
  {
    code: WED(2), slug: 'atelier', name: 'Atelier', collection: 'wedding',
    concept: 'Minimalist Editorial Wedding',
    description: 'Oversized high-contrast serif names, a whisper-thin rule and a magazine-style information grid. Pure typography with plenty of room to breathe.',
    styles: ['Minimal', 'Editorial', 'Modern'], tone: 'ivory', lang: 'English',
    fonts: ['Bodoni Moda', 'Jost', 'Pinyon Script'],
    colourways: [
      { name: 'Ivory & Ink', tone: 'ivory', c: { paper: '#f4efe6', ink: '#1f1b18', soft: '#6d655c', acc: '#9b8466' } },
      { name: 'Oat & Chocolate', tone: 'mocha', c: { paper: '#ebe1d3', ink: '#3d2a20', soft: '#7a6555', acc: '#a07c5e' } },
      { name: 'Blush & Plum', tone: 'blush', c: { paper: '#f3e4df', ink: '#3f2230', soft: '#7c5a63', acc: '#b07f80' } },
    ],
    mockup: { surface: 'plaster', props: ['vellum', 'clip', 'pen'], envelope: 'paper-white' },
    video: { style: 'detail' },
    render(c) {
      return {
        css: `
        .t{font-family:'Jost';font-weight:500;font-size:16px;letter-spacing:.42em;text-transform:uppercase;color:${c.ink}}
        .n{font-family:'Bodoni Moda';font-weight:400;font-size:190px;line-height:.92;letter-spacing:-.02em;color:${c.ink}}
        .n i{font-style:italic}
        .and{font-family:'Pinyon Script';font-size:78px;color:${c.acc};margin:34px 0 4px 120px;line-height:1}
        .col{font-family:'Jost';font-size:19px;line-height:1.75;letter-spacing:.16em;text-transform:uppercase;color:${c.ink}}
        .col b{font-weight:500;display:block;color:${c.soft};font-size:14px;letter-spacing:.38em;margin-bottom:10px}
        .side{position:absolute;right:56px;top:700px;transform:rotate(90deg);transform-origin:right top;font-family:'Jost';font-size:14px;letter-spacing:.5em;color:${c.soft};white-space:nowrap}
        .foot{font-family:'Bodoni Moda';font-style:italic;font-size:24px;color:${c.soft}}`,
        html: paper({ grain: .06 }) +
          block(`<div style="display:flex;justify-content:space-between"><span class="t">The Wedding of</span><span class="t">N°. 01</span></div>`, { top: 90, left: 90, right: 90, l: 1 }) +
          block(`<div class="n"><i>Sofea</i></div><div class="and">and</div><div class="n">Daniel</div>`, { top: 300, left: 84, l: 2 }) +
          `<div class="side" data-l="3">SOFEA &amp; DANIEL — 22.05.2027</div>` +
          svg(`<line x1="90" y1="905" x2="910" y2="905" stroke="${c.ink}" stroke-width="1"/>`, { l: 3 }) +
          block(`<div style="display:flex;gap:70px"><div class="col"><b>When</b>Saturday<br>22 May 2027<br>Four o'clock</div><div class="col"><b>Where</b>The Glasshouse<br>Seputeh<br>Kuala Lumpur</div></div>`, { top: 955, left: 90, l: 4 }) +
          block(`<div class="foot">Dinner &amp; dancing to follow. Kindly reply by the first of April.</div>`, { top: 1210, left: 90, l: 5 }) +
          sample(c.ink, 'left:90px;text-align:left;bottom:60px'),
      };
    },
  },
  /* ------------------------------------------------------------ WED-004 */
  {
    code: WED(4), slug: 'olive-grove', name: 'Olive Grove', collection: 'wedding',
    concept: 'Botanical Wedding',
    description: 'A single sweeping olive branch climbs the left edge while a signature script and airy serif sit in the open field beside it. Natural, calm and garden-fresh.',
    styles: ['Botanical', 'Minimal', 'Romantic'], tone: 'sage', lang: 'English',
    fonts: ['Cormorant Garamond', 'Alex Brush', 'Jost'],
    colourways: [
      { name: 'Olive & Cream', tone: 'sage', c: { paper: '#f6f3ea', leaf: ['#7d8a62', '#94a07a', '#6a7752'], olive: '#4f5a3c', ink: '#3c4434', soft: '#7d8670' } },
      { name: 'Eucalyptus Grey', tone: 'sage', c: { paper: '#f3f4f0', leaf: ['#8fa39c', '#a9b9b2', '#738b84'], olive: '#4d625c', ink: '#33433f', soft: '#6f817c' } },
      { name: 'Autumn Olive', tone: 'mocha', c: { paper: '#f5efe4', leaf: ['#8a8a5c', '#a39a6a', '#6e6d46'], olive: '#5a3d2c', ink: '#4a3628', soft: '#86705c' } },
    ],
    mockup: { surface: 'linen-sage', props: ['olive', 'twine', 'seal'], envelope: 'sage' },
    video: { style: 'cinematic' },
    render(c) {
      const branch = O.sprig({ len: 1250, bend: -120, n: 30, kind: 'olive', colors: c.leaf, stem: c.olive, sw: 2.2, seed: 21, leafScale: 1.55, berries: c.olive });
      const branch2 = O.sprig({ len: 330, bend: 40, n: 10, kind: 'olive', colors: c.leaf, stem: c.olive, sw: 1.6, seed: 8, leafScale: 1.2, berries: c.olive });
      return {
        css: `
        .t{font-family:'Jost';font-size:16px;letter-spacing:.38em;text-transform:uppercase;color:${c.soft}}
        .n{font-family:'Alex Brush';font-size:138px;line-height:1;color:${c.ink}}
        .amp{font-family:'Cormorant Garamond';font-style:italic;font-size:54px;color:${c.soft};line-height:1}
        .b{font-family:'Cormorant Garamond';font-size:27px;line-height:1.5;color:${c.ink}}
        .d{font-family:'Cormorant Garamond';font-size:26px;letter-spacing:.2em;text-transform:uppercase;color:${c.ink};line-height:1.6}`,
        html: paper({ grain: .07 }) +
          svg(at(80, 1430, branch, { r: -84, filter: 'soft' }) + at(40, 900, branch2, { r: -62, filter: 'soft' }), { l: 1 }) +
          block(`<div class="t">Together with their families</div>`, { top: 250, left: 330, right: 70, l: 2, cls: 'center' }) +
          block(`<div class="n">Hana</div><div class="amp">and</div><div class="n">Irfan</div>`, { top: 330, left: 330, right: 70, l: 3, cls: 'center' }) +
          block(`<div class="b">request the pleasure of your company<br>as they celebrate their marriage</div>`, { top: 760, left: 330, right: 70, l: 4, cls: 'center' }) +
          block(`<div class="d">Sunday · 6 June 2027<br>at half past ten</div>`, { top: 900, left: 330, right: 70, l: 5, cls: 'center' }) +
          block(`<div class="b">Sage Hill Estate<br>Bentong, Pahang</div>`, { top: 1030, left: 330, right: 70, l: 5, cls: 'center' }) +
          block(`<div class="t" style="font-size:13px">Lunch reception to follow</div>`, { top: 1160, left: 330, right: 70, l: 6, cls: 'center' }) +
          sample(c.ink, 'left:330px;right:70px'),
      };
    },
  },
  /* ------------------------------------------------------------ WED-005 */
  {
    code: WED(5), slug: 'heirloom', name: 'Heirloom', collection: 'wedding',
    concept: 'Vintage-Inspired Wedding',
    description: 'An antique cartouche frame, letterpress-style capitals and a wreathed monogram on aged, deckle-edged paper. Feels like a keepsake found in a grandmother\'s drawer.',
    styles: ['Vintage', 'Classic', 'Elegant'], tone: 'mocha', lang: 'English',
    fonts: ['Libre Caslon Text', 'Pinyon Script', 'Cormorant SC', 'Cormorant Garamond'],
    colourways: [
      { name: 'Sepia & Oxblood', tone: 'mocha', c: { paper: '#efe4cf', wash: '#d8c19c', ink: '#4b3424', acc: '#7b2f2a' } },
      { name: 'Antique Blue', tone: 'ivory', c: { paper: '#ede6d6', wash: '#cfc6b0', ink: '#2e3b4e', acc: '#5d6f8a' } },
      { name: 'Faded Rose', tone: 'rose', c: { paper: '#f1e3d8', wash: '#e0c1b2', ink: '#583433', acc: '#9a5a55' } },
    ],
    mockup: { surface: 'wood', props: ['seal', 'driedflowers', 'twine'], envelope: 'kraft' },
    video: { style: 'envelope' },
    render(c) {
      return {
        clip: deckle({ seed: 5, amp: 9 }),
        css: `
        .k{font-family:'Cormorant SC';font-size:25px;letter-spacing:.3em;color:${c.ink}}
        .mono{font-family:'Pinyon Script';font-size:62px;color:${c.acc};line-height:1}
        .b{font-family:'Cormorant Garamond';font-style:italic;font-size:28px;line-height:1.45;color:${c.ink}}
        .n{font-family:'Libre Caslon Text';font-size:66px;letter-spacing:.12em;text-transform:uppercase;color:${c.ink};line-height:1.1}
        .amp{font-family:'Cormorant Garamond';font-style:italic;font-size:64px;color:${c.acc};line-height:1.1}
        .d{font-family:'Libre Caslon Text';font-size:22px;letter-spacing:.2em;text-transform:uppercase;color:${c.ink};line-height:1.8}`,
        html: paper({ wash: c.wash, washOp: .55, grain: .1, seed: 7 }) +
          svg(`<path d="${O.cartouchePath(70, 70, 860, 1260, 54)}" fill="none" stroke="${c.ink}" stroke-width="2"/><path d="${O.cartouchePath(86, 86, 828, 1228, 42)}" fill="none" stroke="${c.ink}" stroke-width=".8"/>` +
            at(120, 120, O.cornerFlourish({ s: 70, color: c.acc })) + at(880, 120, O.cornerFlourish({ s: 70, color: c.acc }), { r: 90 }) +
            at(880, 1280, O.cornerFlourish({ s: 70, color: c.acc }), { r: 180 }) + at(120, 1280, O.cornerFlourish({ s: 70, color: c.acc }), { r: 270 }), { l: 1 }) +
          svg(at(500, 268, O.laurel({ r: 78, color: c.acc, n: 9, leaf: .8 }), { filter: 'ink' }), { l: 2 }) +
          block(`<div class="mono">M&thinsp;Y</div>`, { top: 232, l: 2, cls: 'center' }) +
          block(`<div class="k">Together with their parents</div>`, { top: 420, l: 3, cls: 'center' }) +
          block(`<div class="n">Mariam</div><div class="amp">&amp;</div><div class="n">Yusof</div>`, { top: 490, l: 4, cls: 'center' }) +
          block(`<div class="b">joyfully invite you to share in<br>the celebration of their marriage</div>`, { top: 765, l: 5, cls: 'center' }) +
          svg(at(500, 880, O.flourish({ w: 240, color: c.acc })), { l: 5 }) +
          block(`<div class="d">Saturday, the fourth of September<br>two thousand twenty-seven<br>at eleven in the morning</div>`, { top: 915, l: 6, cls: 'center' }) +
          block(`<div class="b">Rumah Kenangan, Jalan Tun Perak<br>Melaka</div>`, { top: 1085, l: 6, cls: 'center' }) +
          sample(c.ink, 'bottom:110px'),
      };
    },
  },
  /* ------------------------------------------------------------ WED-006 */
  {
    code: WED(6), slug: 'noir-ivoire', name: 'Noir Ivoire', collection: 'wedding',
    concept: 'Elegant Monochrome Wedding',
    description: 'Ivory lettering on a deep ink ground with a single fine-line botanical. Dramatic, modern and timeless — perfect for evening receptions.',
    styles: ['Monochrome', 'Modern', 'Luxe'], tone: 'mono', lang: 'English',
    fonts: ['Italiana', 'Ballet', 'Jost'],
    colourways: [
      { name: 'Noir', tone: 'mono', c: { paper: '#161514', ink: '#efe9de', soft: '#a9a194', line: '#d9d0c1' } },
      { name: 'Midnight Navy', tone: 'navy', c: { paper: '#141b2b', ink: '#eee8dc', soft: '#a3a6ad', line: '#d4c7a8' } },
      { name: 'Ivory Reverse', tone: 'ivory', c: { paper: '#f2ede4', ink: '#1b1a18', soft: '#6e6961', line: '#2d2b28' } },
    ],
    mockup: { surface: 'slate', props: ['ribbon-dark', 'seal-dark', 'vellum'], envelope: 'black' },
    video: { style: 'tilt' },
    render(c) {
      const stem = O.sprig({ len: 300, bend: -30, n: 12, kind: 'willow', colors: [c.line], line: true, sw: 1.2, seed: 6 });
      const fl = (x, y, r, s) => at(x, y, O.blossom({ r, petals: 6, color: c.line, line: true, stroke: c.line, sw: 1.2, seed: s, round: .9 }));
      return {
        css: `
        .t{font-family:'Jost';font-weight:400;font-size:15px;letter-spacing:.5em;text-transform:uppercase;color:${c.soft}}
        .mono{font-family:'Italiana';font-size:36px;letter-spacing:.3em;color:${c.ink}}
        .n{font-family:'Ballet';font-size:128px;line-height:1.25;color:${c.ink}}
        .amp{font-family:'Italiana';font-size:44px;color:${c.soft};line-height:1}
        .d{font-family:'Italiana';font-size:34px;letter-spacing:.24em;color:${c.ink}}
        .s{font-family:'Jost';font-weight:300;font-size:19px;letter-spacing:.26em;text-transform:uppercase;color:${c.soft};line-height:1.9}`,
        html: paper({ grain: .05, dark: c.paper < '#5' }) +
          svg(`<rect x="44" y="44" width="912" height="1312" fill="none" stroke="${c.line}" stroke-width="1" opacity=".6"/>`, { l: 1 }) +
          block(`<div class="mono">A · R</div>`, { top: 120, l: 1, cls: 'center' }) +
          block(`<div class="t">You are invited to the wedding of</div>`, { top: 270, l: 2, cls: 'center' }) +
          block(`<div class="n">Alya</div><div class="amp">&amp;</div><div class="n">Rayyan</div>`, { top: 330, l: 3, cls: 'center' }) +
          block(`<div class="d">20 · 11 · 2027</div>`, { top: 760, l: 4, cls: 'center' }) +
          block(`<div class="s">Saturday at seven in the evening<br>The Gallery Hall, Bangsar<br>Black tie</div>`, { top: 840, l: 4, cls: 'center' }) +
          svg(at(500, 1300, stem, { r: -90 }) + fl(470, 1080, 16, 1) + fl(532, 1120, 12, 2) + at(500, 1190, O.sprig({ len: 110, bend: 14, n: 5, kind: 'olive', colors: [c.line], line: true, sw: 1, seed: 3 }), { r: -150 }), { l: 5 }) +
          sample(c.soft, 'bottom:70px'),
      };
    },
  },
  /* ------------------------------------------------------------ WED-007 */
  {
    code: WED(7), slug: 'songket-diraja', name: 'Songket Diraja', collection: 'wedding',
    concept: 'Classic Traditional Wedding',
    description: 'Inspired by woven songket: pucuk rebung borders in gilded line frame a cream panel on a jewel-toned ground. A regal choice for a true Raja Sehari.',
    styles: ['Traditional', 'Classic', 'Luxe'], tone: 'maroon', lang: 'Bahasa Melayu',
    fonts: ['Cinzel', 'Great Vibes', 'Cormorant Garamond'],
    colourways: [
      { name: 'Maroon & Gold', tone: 'maroon', c: { paper: '#5a1f2b', gold: '#d6b46e', panel: '#f8f0e1', ink: '#5a1f2b', soft: '#8a5a4a' } },
      { name: 'Emerald & Gold', tone: 'green', c: { paper: '#1f4a3c', gold: '#d2b673', panel: '#f6f1e3', ink: '#1f3f33', soft: '#5f7a66' } },
      { name: 'Royal Navy', tone: 'navy', c: { paper: '#1c2a4a', gold: '#d1b277', panel: '#f6f1e6', ink: '#1c2a4a', soft: '#5f6c85' } },
    ],
    mockup: { surface: 'velvet', props: ['tassel', 'seal', 'pearls'], envelope: 'jewel' },
    video: { style: 'envelope' },
    render(c) {
      const band = O.pucukRebung({ w: 860, h: 64, color: c.gold, n: 12 });
      return {
        css: `
        .k{font-family:'Cinzel';font-size:24px;letter-spacing:.3em;color:${c.ink}}
        .b{font-family:'Cormorant Garamond';font-size:27px;line-height:1.45;color:${c.ink};font-style:italic}
        .n{font-family:'Great Vibes';font-size:112px;line-height:1.05;color:${c.ink}}
        .amp{font-family:'Cinzel';font-size:36px;color:${c.soft}}
        .d{font-family:'Cinzel';font-size:26px;letter-spacing:.2em;color:${c.ink}}
        .s{font-family:'Cormorant Garamond';font-size:26px;line-height:1.5;color:${c.ink}}`,
        html: paper({ grain: .06, dark: true }) +
          svg(at(70, 60, band) + at(70, 1340, band, { s: 1 }).replace('scale(1)', 'scale(1,-1)'), { l: 1 }) +
          svg(`<rect x="110" y="190" width="780" height="1020" rx="6" fill="${c.panel}"/><rect x="126" y="206" width="748" height="988" fill="none" stroke="${c.gold}" stroke-width="1.6"/><rect x="134" y="214" width="732" height="972" fill="none" stroke="${c.gold}" stroke-width=".7"/>` +
            [[126, 206], [874, 206], [126, 1194], [874, 1194]].map(([x, y]) => at(x, y, O.star8({ r: 16, color: c.gold, fill: c.panel, sw: 1.3 }))).join(''), { l: 2 }) +
          block(`<div class="k">Majlis Perkahwinan</div>`, { top: 290, l: 3, cls: 'center' }) +
          block(`<div class="b">Dengan segala hormatnya, kami menjemput<br>Dato' · Datin · Tuan · Puan · Encik · Cik<br>ke majlis perkahwinan anakanda kami</div>`, { top: 350, l: 3, cls: 'center' }) +
          block(`<div class="n">Siti Khadijah</div><div class="amp">dengan</div><div class="n">Ahmad Faris</div>`, { top: 500, l: 4, cls: 'center' }) +
          svg(at(500, 850, O.flourish({ w: 260, color: c.gold })), { l: 5 }) +
          block(`<div class="d">Sabtu · 9 Oktober 2027</div>`, { top: 885, l: 5, cls: 'center' }) +
          block(`<div class="s">11.00 pagi – 4.00 petang<br>Dewan Teratai, Kota Bharu, Kelantan</div>`, { top: 945, l: 6, cls: 'center' }) +
          block(`<div class="b" style="font-size:23px">Kehadiran serta doa restu amatlah dihargai</div>`, { top: 1080, l: 6, cls: 'center' }) +
          sample(c.ink, 'bottom:205px'),
      };
    },
  },
  /* ------------------------------------------------------------ WED-008 */
  {
    code: WED(8), slug: 'lumiere', name: 'Lumière', collection: 'wedding',
    concept: 'Contemporary Luxury Wedding',
    description: 'An arch-cut card with a foil-effect sunburst, fine high-contrast capitals and a flowing modern script. Glamorous yet restrained — made for ballroom evenings.',
    styles: ['Luxe', 'Modern', 'Elegant'], tone: 'champagne', lang: 'English',
    shape: 'arch',
    fonts: ['Bodoni Moda', 'Corinthia', 'Jost'],
    colourways: [
      { name: 'Champagne Foil', tone: 'champagne', c: { paper: '#f3eadb', p2: '#fbf6ee', g1: '#b48a4e', g2: '#f1dcaa', g3: '#8f6a36', ink: '#3a2c20', soft: '#7c6a57' } },
      { name: 'Rose Gold', tone: 'blush', c: { paper: '#f3e3dc', p2: '#fcf4f0', g1: '#b77d6c', g2: '#f2d0c2', g3: '#8d5649', ink: '#432a28', soft: '#866260' } },
      { name: 'Silver Mist', tone: 'mono', c: { paper: '#e9e9e6', p2: '#f8f8f6', g1: '#6c7075', g2: '#b4b8be', g3: '#45484d', ink: '#26282c', soft: '#6b6e73' } },
    ],
    mockup: { surface: 'marble', props: ['ribbon', 'pearls', 'seal'], envelope: 'champagne' },
    video: { style: 'tilt' },
    render(c) {
      const gid = 'fg8';
      const g = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.g3}"/><stop offset=".35" stop-color="${c.g1}"/><stop offset=".5" stop-color="${c.g2}"/><stop offset=".7" stop-color="${c.g1}"/><stop offset="1" stop-color="${c.g3}"/></linearGradient></defs>`;
      let rays = '';
      for (let i = 0; i <= 36; i++) { const a = 180 + i * 5; const x1 = 500 + 120 * Math.cos(a * Math.PI / 180), y1 = 430 + 120 * Math.sin(a * Math.PI / 180), x2 = 500 + (i % 2 ? 300 : 360) * Math.cos(a * Math.PI / 180), y2 = 430 + (i % 2 ? 300 : 360) * Math.sin(a * Math.PI / 180); rays += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="url(#${gid})" stroke-width="${i % 2 ? 1 : 1.6}"/>`; }
      return {
        bg: `linear-gradient(170deg, ${c.p2}, ${c.paper})`,
        css: `
        .t{font-family:'Jost';font-size:15px;letter-spacing:.5em;text-transform:uppercase;color:${c.soft}}
        .n{font-family:'Corinthia';font-size:168px;line-height:.95;${foilText(c.g1, c.g2, c.g3)}}
        .amp{font-family:'Bodoni Moda';font-style:italic;font-size:46px;color:${c.soft};line-height:1}
        .d{font-family:'Bodoni Moda';font-size:30px;letter-spacing:.32em;color:${c.ink}}
        .s{font-family:'Jost';font-weight:300;font-size:19px;letter-spacing:.28em;text-transform:uppercase;color:${c.ink};line-height:1.9}`,
        html: paper({ grain: .05 }) +
          svg(g + `<path d="M40,1400 L40,500 A460,460 0 0 1 960,500 L960,1400" fill="none" stroke="url(#${gid})" stroke-width="2"/><path d="M58,1400 L58,500 A442,442 0 0 1 942,500 L942,1400" fill="none" stroke="url(#${gid})" stroke-width=".8"/>`, { l: 1 }) +
          svg(g + rays + `<circle cx="500" cy="430" r="96" fill="none" stroke="url(#${gid})" stroke-width="1.4"/>`, { l: 2 }) +
          block(`<div class="t">Together with their families</div>`, { top: 600, l: 3, cls: 'center' }) +
          block(`<div class="n">Celine</div><div class="amp">&amp;</div><div class="n">Jonathan</div>`, { top: 650, l: 4, cls: 'center' }) +
          block(`<div class="d">11 · IX · 2027</div>`, { top: 1060, l: 5, cls: 'center' }) +
          block(`<div class="s">Saturday · seven in the evening<br>The Grand Ballroom, Penang</div>`, { top: 1125, l: 6, cls: 'center' }) +
          sample(c.soft, 'bottom:60px'),
      };
    },
  },
  /* ------------------------------------------------------------ WED-003 */
  {
    code: WED(3), slug: 'taman-mawar', name: 'Taman Mawar', collection: 'wedding',
    concept: 'Floral Illustration Wedding',
    description: 'Hand-painted garden roses gather in soft corners around a classic Malay walimatulurus layout. Romantic, airy and quietly traditional.',
    styles: ['Floral', 'Romantic', 'Classic'], tone: 'blush', lang: 'Bahasa Melayu',
    fonts: ['Cormorant Garamond', 'Great Vibes', 'Cinzel'],
    colourways: [
      { name: 'Blush & Mocha', tone: 'blush', c: { paper: '#fbf4ec', wash: '#f0d9cc', ink: '#6b3a2c', accent: '#b98474', rose: ['#f6dfd6', '#e5aa9b', '#a7604f'], rose2: ['#fbefe6', '#eed2c0', '#b7896f'], leaf: ['#a3ab8f', '#8a9577', '#c0c6ae'], vein: '#5b6650' } },
      { name: 'Ivory & Sage', tone: 'sage', c: { paper: '#f8f6ef', wash: '#dfe3d2', ink: '#3f4a3a', accent: '#8b977b', rose: ['#fbf7ef', '#eee2cf', '#c3a988'], rose2: ['#fdfbf5', '#f1ebdc', '#cbb89a'], leaf: ['#9aa889', '#7d8d6e', '#b8c3a6'], vein: '#4f5c45' } },
      { name: 'Dusty Mauve', tone: 'rose', c: { paper: '#f9f1ef', wash: '#e8cfd0', ink: '#5a2f38', accent: '#a46d78', rose: ['#f1d3d6', '#cf8f9a', '#8c4757'], rose2: ['#f8e8e6', '#e5bcbd', '#a87080'], leaf: ['#9ea38c', '#84896f', '#bcc0aa'], vein: '#56594a' } },
    ],
    mockup: { surface: 'linen', props: ['ribbon', 'babysbreath', 'seal'], envelope: 'kraft-blush' },
    video: { style: 'envelope' },
    render(c) {
      const roses = (s) => [
        { r: 62, light: c.rose[0], mid: c.rose[1], dark: c.rose[2], d: 70, a: -8 },
        { r: 50, light: c.rose2[0], mid: c.rose2[1], dark: c.rose2[2], d: 150, a: 30 },
        { r: 40, light: c.rose[0], mid: c.rose[1], dark: c.rose[2], d: 140, a: -40 },
      ];
      const bq = (dir, seed) => O.bouquet({ dir, seed, scale: 1.25, spread: 62, roses: roses(), leaf: c.leaf, vein: c.vein, small: [c.rose[0], c.rose2[1]] });
      return {
        css: `
        .k{font-family:'Cinzel';letter-spacing:.32em;font-size:20px;color:${c.ink}}
        .b{font-family:'Cormorant Garamond';font-size:27px;line-height:1.45;color:${c.ink};font-style:italic}
        .n{font-family:'Great Vibes';font-size:136px;line-height:1;color:${c.ink}}
        .amp{font-family:'Great Vibes';font-size:84px;color:${c.accent};line-height:1}
        .d{font-family:'Cormorant Garamond';font-weight:600;font-size:34px;letter-spacing:.26em;color:${c.ink}}
        .s{font-family:'Cormorant Garamond';font-size:25px;letter-spacing:.06em;color:${c.ink};line-height:1.5}`,
        html: paper({ wash: c.wash, washOp: .45 }) +
          svg(at(-20, -30, bq(48, 4)), { l: 1 }) +
          svg(at(W + 20, H + 20, bq(228, 9)), { l: 2 }) +
          block(`<div class="k">Walimatulurus</div>`, { top: 330, l: 3, cls: 'center' }) +
          block(`<div class="b">Dengan penuh kesyukuran ke hadrat Ilahi,<br>kami menjemput anda ke majlis perkahwinan</div>`, { top: 395, l: 3, cls: 'center' }) +
          block(`<div class="n">Aisyah</div><div class="amp">&amp;</div><div class="n">Hakim</div>`, { top: 505, l: 4, cls: 'center' }) +
          svg(at(500, 905, O.flourish({ w: 280, color: c.accent, style: 2 })), { l: 5 }) +
          block(`<div class="d">SABTU · 13 . 03 . 2027</div>`, { top: 940, l: 5, cls: 'center' }) +
          block(`<div class="s">11.00 pagi – 4.00 petang<br>Dewan Seri Kenanga, Shah Alam</div>`, { top: 1005, l: 6, cls: 'center' }) +
          sample(c.ink),
      };
    },
  },
];
