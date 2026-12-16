// Scene script for "How to Order with Paperless Studio".
// Times are in seconds. Positions come from the real page coordinates in
// assets/screens/meta.json, so the finger lands on the real buttons.
// Edit caption text in the cap(...) calls below.

const step = (n, title, sub = '') =>
  `<div class="eyebrow">STEP ${n}</div><div class="ttl">${title}</div>${sub ? `<div class="sub">${sub}</div>` : ''}`;

window.CHIPS = ['Wedding', 'Engagement', 'Birthday', 'Baby &amp; Family'];
window.MENU_ITEMS = ['Choose…', 'Tunang / Engagement', 'Kahwin / Wedding', 'Aqiqah', 'Cukur Jambul', 'Birthday', 'Baby Shower', 'Gender Reveal', 'Other Events'];
const SAMPLE = META.sample;
T.chipIdx.set(0, -1);

let t = 0;

// ───────────── SCENE 1 · INTRO ─────────────
show(0, 'home', 0);
T.cay.set(0, 2950);
T.logoY.set(0, 930); T.logoS.set(0, 1);
T.logoO.to(0.15, 0.9, 1, 'out');
T.logoO.to(1.35, 1.8, 0, 'io'); T.logoY.to(1.3, 1.85, 820, 'io');
T.cay.to(1.55, 2.9, 1440, 'out');
cap(1.7, 3.95, `<div class="big" style="font-size:100px">Your perfect invitation is just a few <em>clicks</em> away.</div>`, { top: 150 });
cap(4.05, 6.45, `<div class="big" style="font-size:100px">Here’s how to order with <em>Paperless Studio!</em></div>`, { top: 150 });
sfx(1.55, 'rise', .7);

// ───────────── SCENE 2 · VISIT OUR WEBSITE ─────────────
t = 6.6;
T.cay.to(6.45, 7.3, BASE_AY, 'io');
cap(6.75, 13.7, step('01', 'Visit Our <em>Website</em>', 'card-invitation.paperlessstudioco.workers.dev'));
T.newtab.to(6.6, 6.85, 1, 'linear'); T.pill.to(6.6, 6.85, 1, 'linear'); T.compact.to(6.6, 6.8, 0, 'linear');
tap(7.9, { x: 195, y: 798 });
kbUp(8.05, 'url'); T.pillUp.to(8.05, 8.37, 1, 'out');
fingerOut(8.15);
zoom(8.2, 9.0, 1.5, 195, 600, 540, 1180);
const urlEnd = typeText(8.55, 'url', 'card-invitation.paperlessstudioco.workers.dev', 21);
const urlEv = lastType;
tap(urlEnd + .35, { x: 347, y: 779 });                       // "go"
t = urlEnd + .5;
kbDown(t); T.pillUp.to(t, t + .28, 0, 'in'); T.pill.to(t + .1, t + .3, 0, 'linear'); T.compact.to(t + .15, t + .4, 1, 'linear');
urlEv.hide0 = t + .1; urlEv.hide1 = t + .3; urlEv.focus1 = t;
unzoom(t, t + .8);
T.progO.to(t, t + .05, 1, 'linear'); T.prog.to(t + .05, t + .8, 1, 'out'); T.progO.to(t + .8, t + .95, 0, 'linear');
T.newtab.to(t + .45, t + .8, 0, 'linear');
fingerOut(t + .1);
sfx(t + .75, 'load', .6);

// ───────────── SCENE 3 · EXPLORE THE CATALOGUE ─────────────
t = 13.85;
cap(t, 26.5, step('02', 'Choose Your <em>Design</em>'));
T.chips.to(t + .4, t + .9, 1, 'out');
t = swipe(t + .5, 1420, 1.1) + .35;                 // "The collections"
t = swipe(t, 1660, .9); T.chipIdx.set(t - .5, 0); t += .4;    // Wedding
t = swipe(t, 2130, .9); T.chipIdx.set(t - .5, 1); t += .35;   // Engagement
t = swipe(t, 2600, .9); T.chipIdx.set(t - .5, 2); t += .35;   // Birthday
t = swipe(t, 3070, .9); T.chipIdx.set(t - .5, 3); t += .35;   // Baby & Family
t = swipe(t, 1700, 1.0); T.chipIdx.set(t - .5, 0); t += .25;  // back to Wedding
t = tap(t + .3, pt('home', 'wedding', .3, .88));
t = nav(t + .05, 'wedding', 0) + .3;
t = swipe(t, 640, 1.0) + .3;
t = swipe(t, 1000, .9) + .25;
t = tap(t + .2, pt('wedding', 'w01', .5, .4));
T.chips.to(t, t + .4, 0, 'io');
t = nav(t + .05, 'design', 0);
fingerOut(t);

// ───────────── SCENE 4 · VIEW DESIGN DETAILS / PACKAGE ─────────────
const s4 = t + .1;
cap(s4, 0, step('03', 'Choose Your <em>Package</em>', 'Preview the design, pick a colour theme &amp; package'));
t = zoom(s4 + .4, s4 + 1.3, 1.32, 195, 47 + 445, 540, 1180) + 1.0;   // the invitation preview
unzoom(t, t + .8);
t = swipe(t + .3, 760, 1.0) + .5;                 // title + description
t = swipe(t, 1200, .9) + .25;                      // colour themes
t = tap(t + .2, pt('design', 'colourBlush', .5, .4)) + .3;
t = swipe(t, 1560, .9);                            // package
zoom(t - .3, t + .4, 1.35, 195, 47 + 1738 - 1560 + 23, 540, 1040);
t = tap(t + .7, pt('design', 'pkgCombo', .5, .5));
swap(t - .15, 'design_combo', .3);
sfx(t + .05, 'select', .7);
t += .9;
unzoom(t - .2, t + .6);
t = swipe(t, 2020, .9) + .3;                       // summary + order button
zoom(t, t + .6, 1.25, 195, 47 + 2386 - 2020 + 70, 540, 1120);
t = tap(t + 1.2, pt('design_combo', 'order', .5, .5));
unzoom(t, t + .6);
t = nav(t + .1, 's1', 0); setBar(t - .2, 's1');
fingerOut(t);
CAPS.find(c => c.html.includes('STEP 03')).t1 = t - .05;

// ───────────── SCENE 5 · FILL IN ORDER DETAILS ─────────────
const s5 = t + .1;
cap(s5, 0, step('04', 'Fill In Your <em>Details</em>', 'Names · Date · Time · Venue'));
const cap5 = CAPS[CAPS.length - 1];
t = tap(s5 + .55, pt('s1', 'name', .4, .5));
kbUp(t, 'abc'); scrollTo(t, t + .4, 330, 'io'); fingerOut(t);
zoom(t + .1, t + .8, 1.2, 195, 330, 540, 1110);
t = typeText(t + .5, { page: 's1', key: 'name' }, SAMPLE.name, 19) + .15;
kbMode(t - .05, 'tel');
t = typeText(t, { page: 's1', key: 'phone' }, SAMPLE.phone, 17) + .1;
kbMode(t, 'abc'); scrollTo(t, t + .35, 480, 'io');
t = typeText(t + .4, { page: 's1', key: 'threads' }, SAMPLE.threads, 18) + .25;
kbDown(t); unzoom(t, t + .7);
swap(t + .2, 's1_filled', .3);
t = tap(t + .95, barPt('s1'));
t = nav(t + .05, 's2', 0); setBar(t - .2, 's2');
t = swipe(t + .4, 420, .8) + .3;                    // design + colour confirmed
t = tap(t + .2, barPt('s2'));
t = nav(t + .05, 's3', 0); setBar(t - .2, 's3');
t = swipe(t + .35, 240, .7) + .15;                  // combo package already selected
t = tap(t + .2, pt('s3', 'combo', .5, .3)) + .3;
t = tap(t + .2, barPt('s3'));
t = nav(t + .05, 's4', 0); setBar(t - .2, 's4');
// event type (native select menu)
window.MENU_TOP = VPY + box('s4', 'type').y + 56;
t = tap(t + .5, pt('s4', 'type', .5, .5));
T.menu.to(t, t + .25, 1, 'out'); sfx(t, 'pop', .6);
const rowY = window.MENU_TOP + 2 * 41 + 20;
T.menuHl.set(t + .7, 2);
t = tap(t + .7, { x: 175, y: rowY });
T.menu.to(t + .05, t + .25, 0, 'in'); T.menuHl.set(t + .3, -1);
swap(t + .15, 's4_wedding', .3);
t = tap(t + .85, pt('s4_wedding', 'bride', .4, .5));
kbUp(t, 'abc'); scrollTo(t, t + .4, 330, 'io'); fingerOut(t);
zoom(t + .1, t + .8, 1.2, 195, 290, 540, 1110);
t = typeText(t + .45, { page: 's4_wedding', key: 'bride' }, SAMPLE.bride, 25) + .12;
t = typeText(t, { page: 's4_wedding', key: 'groom' }, SAMPLE.groom, 25) + .12;
scrollTo(t, t + .4, 840, 'io');
t = typeText(t + .45, { page: 's4_wedding', key: 'time' }, SAMPLE.time, 24) + .1;
t = typeText(t, { page: 's4_wedding', key: 'venue', multi: true }, SAMPLE.venue, 42) + .25;
kbDown(t); unzoom(t, t + .7);
swap(t + .2, 's4_filled', .35);                    // dates picked (native date picker)
zoom(t + .8, t + 1.4, 1.3, 195, 47 + 888 - 840 + 40, 540, 1060);
t = unzoom(t + 2.3, t + 2.9);
t = swipe(t - .3, 1560, .9) + .3;                  // "When do you need your invitation?"
t = tap(t + .2, barPt('s4', 290));
t = nav(t + .05, 's5', 0); setBar(t - .2, 's5');
cap5.t1 = t + .1;

// ───────────── SCENE 6 · MAKE PAYMENT ─────────────
const s6 = t + .2;
cap(s6, 0, step('05', 'Complete Your <em>Payment</em>', 'Scan the DuitNow QR · upload your receipt'));
const cap6 = CAPS[CAPS.length - 1];
t = swipe(s6 + .4, 640, .9) + .3;                  // review summary
t = swipe(t, 2260, 1.0) + .2;                      // terms
t = tap(t + .2, pt('s5', 'terms', .5, .5));
swap(t - .1, 's5_terms', .25); setBar(t, 's5_terms');
t = swipe(t + .5, 2830, .9) + .5;                  // amount to pay
t = swipe(t, 3090, .8);                            // DuitNow QR
zoom(t - .2, t + .5, 1.3, 195, 47 + 3165 - 3090 + 200, 540, 1120);
t = unzoom(t + 1.9, t + 2.5);
t = tap(t + .1, barPt('s5_terms'));
t = nav(t + .05, 's6', 0); setBar(t - .2, 's6');
t = tap(t + .5, pt('s6', 'drop', .5, .5));
T.sheet.to(t, t + .4, 1, 'out'); sfx(t, 'pop', .6);
t = tap(t + 1.1, { x: 64, y: 844 - 560 + 92 + 64 });
T.sheet.to(t + .05, t + .4, 0, 'in');
swap(t + .45, 's6_uploaded', .35); setBar(t + .6, 's6_uploaded');
sfx(t + .8, 'upload', .7);
scrollTo(t + .85, t + 1.35, 170, 'io');
zoom(t + .9, t + 1.5, 1.3, 195, 47 + box('s6_uploaded', 'file').y - 170 + 10, 540, 1120);
t = unzoom(t + 2.6, t + 3.2);
cap6.t1 = t + .3;

// ───────────── SCENE 7 · ORDER CONFIRMATION ─────────────
t = tap(t + .1, barPt('s6_uploaded', 290));
t = nav(t + .05, 'success', 0); setBar(t - .2, '');
fingerOut(t);
const c7 = t + .25;
T.veil.to(c7, c7 + .4, 1, 'out');
T.badge.to(c7 + .1, c7 + .65, 1, 'back');
T.tick.to(c7 + .5, c7 + .95, 1, 'out');
BURSTS.push({ t: c7 + .55, x: 540, y: 800, seed: 11 });
sfx(c7 + .5, 'chime');
cap(c7 + .7, c7 + 4.6, `<div class="big">You’re all <em>set!</em></div><div class="sub" style="font-size:40px;margin-top:26px">Once your payment is verified, we’ll start preparing your invitation.</div>`, { top: 1010 });
T.badge.to(c7 + 4.3, c7 + 4.7, 0, 'in');
T.veil.to(c7 + 4.4, c7 + 4.9, 0, 'io');
t = c7 + 4.9;

// ───────────── SCENE 8 · TRACK YOUR ORDER ─────────────
const s8 = t;
cap(s8, 0, step('06', 'Track Your <em>Order</em>', 'Your order number + phone number'));
const cap8 = CAPS[CAPS.length - 1];
t = swipe(s8 + .3, 380, .9) + .2;                  // "Track your order" button
t = tap(t + .2, pt('success', 'track', .5, .5));
t = nav(t + .05, 'track_filled', 0);
fingerOut(t);
zoom(t + .2, t + .8, 1.35, 195, 47 + 367 + 60, 540, 1100);
t = unzoom(t + 2.0, t + 2.6);
t = tap(t, pt('track_filled', 'go', .5, .5));
t = nav(t + .1, 'track_result', 0, { dur: .35, progress: false });
fingerOut(t);
zoom(t + .3, t + .9, 1.3, 195, 47 + 400, 540, 1120);
t = unzoom(t + 2.2, t + 2.8);
t = swipe(t, 420, .9);                             // progress timeline
zoom(t - .1, t + .5, 1.28, 195, 47 + 718 - 420 + 175, 540, 1110);
t = unzoom(t + 2.0, t + 2.6);
cap8.t1 = t;
fingerOut(t - 1.8);

// ───────────── SCENE 9 · OUTRO ─────────────
const s9 = t + .1;
nav(s9, 'home', 0);
zoom(s9 + .1, s9 + 1.2, .74, CX, CY, 540, 1395);
T.logoY.set(s9, 300); T.logoS.set(s9, .62);
T.logoO.to(s9 + .4, s9 + 1.1, 1, 'out');
cap(s9 + .9, s9 + 3.2, `<div class="big" style="font-size:92px">Simple. Easy.<br><em>All in one place.</em></div>`, { top: 470 });
cap(s9 + 3.35, s9 + 5.6, `<div class="big" style="font-size:92px">Your moments,<br><em>beautifully invited.</em></div>`, { top: 470 });
cap(s9 + 5.75, s9 + 9.4, `<div class="big" style="font-size:104px">Order yours <em>today!</em></div>`, { top: 500 });
T.urlO.to(s9 + 6.0, s9 + 6.6, 1, 'out');
sfx(s9 + 5.75, 'chime', .5);
window.DURATION = s9 + 9.4;
