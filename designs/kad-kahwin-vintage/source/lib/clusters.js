// Floral cluster compositions per design. Each returns {w,h,items,gold}
(function (G) {
  const { rng } = G.Flora;
  const PAL = {
    maroonAnth: { dark: '#5a1422', mid: '#8e2f3d', light: '#c76f74', spadix: '#ecdcaa' },
    redAnth: { dark: '#6e1a1c', mid: '#a83a30', light: '#d97a62', spadix: '#ecd590' },
    peachAnth: { dark: '#c0725e', mid: '#e7a48c', light: '#f8dccb', spadix: '#efe0a6' },
    whiteOrchid: { light: '#fbf6ec', mid: '#e8dccb', dark: '#a7876d', lip: '#c89a3e' },
    blushOrchid: { light: '#fcf0f0', mid: '#eec2c8', dark: '#b06a80', lip: '#a3345a' },
    pinkOrchid: { light: '#f8d8e2', mid: '#e29ab4', dark: '#a8406c', lip: '#7e1d48' },
    crimsonLily: { light: '#fbf0ea', mid: '#cf6a72', dark: '#86202e' },
    goldMum: { dark: '#94651f', mid: '#d4a44c', light: '#f3dc9e', center: '#9a6420' },
    maroonDahlia: { dark: '#4a1420', mid: '#7e2a38', light: '#bd6a6e', center: '#c9a04a' },
    orangeMum: { dark: '#97491c', mid: '#d98a44', light: '#f5cf90', center: '#9a5a1c' },
    blushDahlia: { dark: '#ae5f62', mid: '#e3aaa4', light: '#fbe9e0', center: '#d9b04a' },
    hibiscus: { dark: '#882846', mid: '#d06a88', light: '#f6cbd4' },
    pinkCosmos: { dark: '#9c3a5c', mid: '#d983a0', light: '#f8d9e0', center: '#d2a43a' },
    pinkRose: { dark: '#9a4252', mid: '#cf7f88', light: '#f4d6d0' },
    burgRose: { dark: '#4e1420', mid: '#83303e', light: '#c07a7a' },
    creamRose: { dark: '#b68e6a', mid: '#e6d0b2', light: '#fbf3e4' },
    peony: { dark: '#b0596a', mid: '#e3a4a6', light: '#fbe6df', center: '#d9b04a' },
    leafDeep: { dark: '#2f4226', mid: '#5b7246', light: '#a4b487' },
    leafOlive: { dark: '#4a5326', mid: '#7c8746', light: '#c1c58c' },
    leafSage: { dark: '#46583e', mid: '#7d9170', light: '#c2cdae' },
    leafBurg: { dark: '#46161a', mid: '#7a3a32', light: '#b47a62' },
    amaranthGreen: { dark: '#55602a', mid: '#94a15a', light: '#cdd496' },
    amaranthGold: { dark: '#6e5a26', mid: '#b09a58', light: '#ddcf92' },
    amaranthBurg: { dark: '#4a1420', mid: '#7e2a38', light: '#b86a70' },
    starBrown: { dark: '#4b2a14', mid: '#8f7c48', light: '#d0c284' },
    ballGreen: { dark: '#3e5a1c', mid: '#6f8f2e', light: '#a9c35a' },
    berryBurg: { dark: '#3e0e16', mid: '#6e2230', light: '#b65a62' },
    blossomPink: { light: '#f9dbe2', mid: '#c8708c', center: '#e3c05b' },
    blossomWhite: { light: '#fffaf0', mid: '#cdbb98', center: '#d9ac49' },
    blossomGold: { light: '#f6e2a0', mid: '#b48a3c', center: '#7c5a1c' },
    magentaStar: { dark: '#86234e', mid: '#c95a86', light: '#f1a9c4' },
  };

  function leavesFan(R, out, n, cx, cy, ang0, ang1, Lmin, Lmax, col, type = 'leaf', spread = 30) {
    for (let i = 0; i < n; i++) {
      const a = ang0 + (ang1 - ang0) * (i / Math.max(1, n - 1)) + (R() - 0.5) * 14;
      const rad = (a - 90) * Math.PI / 180;
      const off = R() * spread;
      const L = Lmin + R() * (Lmax - Lmin);
      const it = { t: type, x: cx + Math.cos(rad) * off, y: cy + Math.sin(rad) * off, rot: a, col };
      if (type === 'leaf') Object.assign(it, { L, W: L * (0.22 + R() * 0.1), bend: (R() - 0.5) * 0.4 });
      else if (type === 'bigLeaf') Object.assign(it, { L, W: L * 0.5 });
      else if (type === 'fern' || type === 'sprig') Object.assign(it, { L, bend: (R() - 0.5) * 0.5 });
      out.push(it);
    }
  }

  const C = {};

  // ===== DESIGN 1 : side bouquet beside gilded frame (maroon / white / gold) =====
  C.d1side = (seed = 1) => {
    const R = rng(seed), it = [], P = PAL;
    const w = 560, h = 1060;
    leavesFan(R, it, 12, 280, 520, -40, 40, 200, 300, P.leafDeep, 'leaf', 200);
    leavesFan(R, it, 9, 280, 560, 140, 220, 180, 280, P.leafDeep, 'leaf', 200);
    leavesFan(R, it, 4, 280, 500, -70, 70, 240, 300, P.leafOlive, 'fern', 60);
    it.push({ t: 'bigLeaf', x: 330, y: 430, rot: 40, L: 240, W: 120, col: P.leafDeep });
    it.push({ t: 'bigLeaf', x: 200, y: 680, rot: -140, L: 220, W: 110, col: P.leafDeep });
    leavesFan(R, it, 5, 270, 560, 60, 120, 200, 280, P.leafOlive, 'leaf', 50);
    // hanging amaranthus
    for (const [x, y, L] of [[150, 800, 260], [380, 860, 200], [260, 880, 170]]) it.push({ t: 'amaranth', x, y, L, col: P.amaranthGreen, sway: (R() - 0.5) * 0.3, w: 11 });
    const F = [
      ['anthurium', 330, 230, 95, P.maroonAnth, -25], ['rose', 230, 400, 110, P.burgRose, 0], ['orchid', 120, 300, 80, P.whiteOrchid, -10],
      ['dahlia', 400, 360, 62, P.goldMum, 0], ['orchid', 380, 520, 84, P.whiteOrchid, 15], ['anthurium', 170, 560, 85, P.maroonAnth, 20],
      ['peony', 270, 650, 100, P.peony, -5], ['lily', 410, 760, 82, P.crimsonLily, 20], ['dahlia', 150, 760, 66, P.goldMum, 0],
      ['rose', 290, 850, 80, P.creamRose, 10], ['anthurium', 400, 900, 66, P.maroonAnth, 160], ['orchid', 120, 160, 58, P.blushOrchid, 0],
      ['dahlia', 260, 150, 50, P.goldMum, 0], ['orchid', 450, 620, 56, P.blushOrchid, 20], ['orchid', 90, 450, 60, P.whiteOrchid, -20],
      ['lily', 210, 920, 60, P.crimsonLily, 0], ['dahlia', 470, 450, 44, P.goldMum, 0], ['orchid', 200, 250, 54, P.whiteOrchid, 0],
    ];
    for (const [t, x, y, r, col, rot] of F) it.push({ t, x, y, r, col, rot, sh: 1, shape: t === 'dahlia' ? 'blade' : undefined, rings: 7, narrow: 0.17 });
    for (let i = 0; i < 16; i++) it.push(R() < 0.5 ? { t: 'bud', x: 80 + R() * 400, y: 120 + R() * 820, r: 30 + R() * 14, col: P.burgRose, rot: (R() - 0.5) * 80 } : { t: 'berry', x: 80 + R() * 400, y: 120 + R() * 820, r: 40 + R() * 16, col: P.berryBurg, rot: (R() - 0.5) * 120 });
    return { w, h, items: it, gold: [] };
  };

  // ===== DESIGN 2 : top garland + corners (burgundy / marigold / deep green) =====
  C.d2top = (seed = 2) => {
    const R = rng(seed), it = [], P = PAL;
    const w = 1080, h = 720;
    for (let x = 40; x <= 1040; x += 100) leavesFan(R, it, 3, x, 120 + Math.sin(x / 1080 * Math.PI) * -40, 120, 240, 150, 260, P.leafDeep, 'leaf', 60);
    it.push({ t: 'bigLeaf', x: 160, y: 120, rot: 150, L: 330, W: 170, col: P.leafDeep });
    it.push({ t: 'bigLeaf', x: 900, y: 110, rot: -150, L: 340, W: 170, col: P.leafDeep });
    it.push({ t: 'bigLeaf', x: 560, y: 40, rot: 175, L: 240, W: 120, col: P.leafBurg });
    it.push({ t: 'bigLeaf', x: 40, y: 300, rot: 200, L: 300, W: 150, col: P.leafBurg });
    it.push({ t: 'bigLeaf', x: 1050, y: 320, rot: 165, L: 300, W: 150, col: P.leafDeep });
    for (let x = 90; x <= 1000; x += 180) leavesFan(R, it, 2, x, 160, 130, 230, 130, 210, P.leafBurg, 'leaf', 50);
    for (const [x, y, L] of [[110, 330, 380], [70, 300, 320], [980, 300, 300], [320, 240, 200], [760, 230, 220]]) it.push({ t: 'amaranth', x, y, L, col: P.amaranthGold, sway: (R() - 0.5) * 0.25, w: 10 });
    const F = [
      ['dahlia', 90, 70, 130, P.maroonDahlia], ['dahlia', 300, 60, 105, P.orangeMum, 'pointed'], ['anthurium', 200, 200, 95, P.redAnth],
      ['rose', 470, 110, 100, P.burgRose], ['peony', 640, 70, 118, P.peony], ['anthurium', 760, 180, 90, P.redAnth],
      ['dahlia', 880, 60, 120, P.orangeMum, 'pointed'], ['dahlia', 1020, 160, 110, P.maroonDahlia], ['anthurium', 40, 240, 85, P.redAnth],
      ['dahlia', 380, 200, 70, P.orangeMum, 'pointed'], ['rose', 960, 300, 82, P.burgRose], ['dahlia', 130, 400, 70, P.maroonDahlia],
      ['dahlia', 560, 220, 58, P.maroonDahlia], ['anthurium', 1000, 420, 70, P.redAnth],
    ];
    for (const [t, x, y, r, col, shape] of F) it.push({ t, x, y, r, col, rot: (R() - 0.5) * 60 + (t === 'anthurium' ? 180 + (x < 540 ? -40 : 40) : 0), sh: 1, shape: shape || 'blade', rings: shape === 'round' ? 4 : 7, narrow: shape === 'round' ? 0.4 : 0.17 });
    for (let i = 0; i < 22; i++) it.push({ t: 'blossom', x: R() * 1080, y: 30 + R() * 330, r: 12 + R() * 10, col: P.blossomGold, rot: R() * 90 });
    const gold = [];
    for (let i = 0; i < 6; i++) gold.push({ t: 'goldLeafLine', x: 100 + i * 180 + R() * 40, y: 160 + R() * 120, rot: 150 + R() * 60, L: 120 + R() * 60, W: 35, stroke: '#d9b25a', sw: 2.4 });
    return { w, h, items: it, gold };
  };

  C.d2corner = (seed = 3) => {
    const R = rng(seed), it = [], P = PAL;
    const w = 620, h = 560;
    leavesFan(R, it, 10, 120, 480, -20, 100, 220, 340, P.leafDeep, 'leaf', 80);
    it.push({ t: 'bigLeaf', x: 140, y: 430, rot: 45, L: 300, W: 150, col: P.leafDeep });
    it.push({ t: 'bigLeaf', x: 80, y: 420, rot: -10, L: 260, W: 130, col: P.leafBurg });
    leavesFan(R, it, 5, 120, 470, 0, 90, 180, 260, P.leafBurg, 'leaf', 60);
    const F = [
      ['dahlia', 90, 430, 120, P.orangeMum, 'pointed'], ['rose', 250, 470, 100, P.burgRose], ['anthurium', 200, 330, 80, P.redAnth],
      ['dahlia', 60, 290, 80, P.maroonDahlia], ['peony', 380, 500, 78, P.peony], ['anthurium', 460, 470, 60, P.redAnth],
      ['dahlia', 150, 210, 55, P.orangeMum, 'pointed'],
    ];
    for (const [t, x, y, r, col, shape] of F) it.push({ t, x, y, r, col, rot: (R() - 0.5) * 60 + (t === 'anthurium' ? 40 : 0), sh: 1, shape: shape || 'blade', rings: shape === 'round' ? 4 : 7, narrow: shape === 'round' ? 0.4 : 0.17 });
    for (let i = 0; i < 10; i++) it.push({ t: 'blossom', x: 40 + R() * 450, y: 200 + R() * 330, r: 11 + R() * 9, col: P.blossomGold, rot: R() * 90 });
    const gold = [];
    for (let i = 0; i < 3; i++) gold.push({ t: 'goldLeafLine', x: 200 + i * 110, y: 420, rot: 40 + i * 15, L: 120 + R() * 50, W: 34, stroke: '#d9b25a', sw: 2.4 });
    return { w, h, items: it, gold };
  };

  C.d2side = (seed = 4) => { // vertical drop on side under garland
    const R = rng(seed), it = [], P = PAL;
    const w = 300, h = 760;
    leavesFan(R, it, 8, 90, 300, 130, 230, 220, 320, P.leafDeep, 'leaf', 200);
    leavesFan(R, it, 4, 90, 260, 20, 80, 160, 240, P.leafBurg, 'leaf', 120);
    it.push({ t: 'amaranth', x: 150, y: 330, L: 420, col: P.amaranthGold, sway: 0.12, w: 11 });
    it.push({ t: 'amaranth', x: 110, y: 380, L: 360, col: P.amaranthGold, sway: -0.1, w: 10 });
    const F = [['rose', 70, 120, 95, P.burgRose], ['anthurium', 120, 280, 80, P.redAnth], ['dahlia', 40, 420, 75, P.orangeMum, 'pointed'], ['dahlia', 90, 560, 55, P.maroonDahlia]];
    for (const [t, x, y, r, col, shape] of F) it.push({ t, x, y, r, col, rot: t === 'anthurium' ? 200 : R() * 60, sh: 1, shape: shape || 'blade', rings: 7, narrow: 0.17 });
    for (let i = 0; i < 6; i++) it.push({ t: 'blossom', x: 20 + R() * 180, y: 100 + R() * 500, r: 11 + R() * 8, col: P.blossomGold, rot: R() * 90 });
    return { w, h, items: it, gold: [] };
  };

  // ===== DESIGN 3 : vertical orchid / hibiscus column (pink / white / sage, gold line) =====
  C.d3col = (seed = 5) => {
    const R = rng(seed), it = [], P = PAL;
    const w = 460, h = 1560;
    // stems & foliage running full height
    for (let y = 1500; y > 250; y -= 150) leavesFan(R, it, 3, 150 + R() * 80, y, -60, 60, 160, 260, R() < 0.5 ? P.leafSage : P.leafDeep, 'leaf', 40);
    leavesFan(R, it, 4, 200, 1450, -40, 40, 300, 420, P.leafOlive, 'fern', 40);
    leavesFan(R, it, 3, 160, 1500, -30, 30, 260, 340, P.leafSage, 'sprig', 30);
    const F = [
      ['orchid', 150, 330, 62, P.pinkOrchid], ['orchid', 240, 420, 70, P.pinkOrchid], ['orchid', 130, 520, 74, P.blushOrchid],
      ['rose', 260, 610, 82, P.pinkRose], ['orchid', 110, 700, 78, P.blushOrchid], ['orchid', 280, 790, 84, P.pinkOrchid],
      ['cosmos', 140, 900, 80, P.pinkCosmos], ['orchid', 300, 990, 80, P.whiteOrchid], ['hibiscus', 340, 1140, 120, P.hibiscus],
      ['orchid', 120, 1100, 88, P.blushOrchid], ['anthurium', 150, 1310, 120, P.peachAnth], ['orchid', 320, 1380, 80, P.pinkOrchid],
      ['star', 380, 860, 40, P.magentaStar], ['star', 60, 980, 36, P.magentaStar], ['star', 380, 1270, 44, P.magentaStar], ['star', 240, 260, 32, P.magentaStar],
      ['anthurium', 400, 1500, 90, P.peachAnth],
    ];
    for (const [t, x, y, r, col] of F) it.push({ t, x, y, r, col, rot: (R() - 0.5) * 40 + (t === 'anthurium' ? -15 : 0), sh: 1 });
    for (let i = 0; i < 12; i++) it.push({ t: 'bud', x: 100 + R() * 220, y: 180 + R() * 600, r: 24 + R() * 14, col: P.pinkRose, rot: (R() - 0.5) * 60 });
    const gold = [];
    for (let i = 0; i < 6; i++) gold.push({ t: i % 2 ? 'goldFrond' : 'goldLeafLine', x: 140 + R() * 200, y: 300 + i * 220, rot: (R() - 0.5) * 80 + (i % 2 ? 25 : -25), L: 200 + R() * 80, W: 55, stroke: '#d8b15c', sw: 2.2 });
    return { w, h, items: it, gold, goldBehind: true };
  };

  C.d3bottom = (seed = 6) => { // low horizontal bed of florals for back/arch base
    const R = rng(seed), it = [], P = PAL;
    const w = 1080, h = 420;
    for (let x = 60; x < 1080; x += 120) leavesFan(R, it, 3, x, 400, -60, 60, 150, 260, R() < 0.5 ? P.leafSage : P.leafDeep, 'leaf', 30);
    const F = [['hibiscus', 120, 300, 110, P.hibiscus], ['orchid', 280, 330, 80, P.blushOrchid], ['anthurium', 430, 300, 95, P.peachAnth], ['rose', 560, 340, 82, P.pinkRose], ['orchid', 700, 320, 82, P.pinkOrchid], ['hibiscus', 860, 310, 100, P.hibiscus], ['orchid', 1000, 340, 74, P.blushOrchid],
      ['star', 200, 230, 36, P.magentaStar], ['star', 640, 240, 34, P.magentaStar], ['star', 960, 230, 36, P.magentaStar]];
    for (const [t, x, y, r, col] of F) it.push({ t, x, y, r, col, rot: (R() - 0.5) * 40, sh: 1 });
    const gold = [];
    for (let i = 0; i < 5; i++) gold.push({ t: 'goldFrond', x: 100 + i * 220, y: 400, rot: (R() - 0.5) * 60, L: 240, stroke: '#d8b15c', sw: 2.2 });
    return { w, h, items: it, gold, goldBehind: true };
  };

  G.Clusters = C; G.PAL = PAL;
})(typeof window !== 'undefined' ? window : globalThis);
