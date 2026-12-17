// Scene script for "How to Order with Paperless Studio".
// Times are in seconds. Positions come from the real page coordinates in
// assets/screens/meta.json, so the finger lands on the real buttons.
// Edit caption / sticker / chat text here.

const step = (n, title, sub = '') =>
  `<div class="eyebrow">STEP ${n}</div><div class="ttl">${title}</div>${sub ? `<div class="sub">${sub}</div>` : ''}`;

window.CHIPS = ['Wedding', 'Engagement', 'Birthday', 'Baby &amp; Family'];
window.MENU_ITEMS = ['Choose…', 'Tunang / Engagement', 'Kahwin / Wedding', 'Aqiqah', 'Cukur Jambul', 'Birthday', 'Baby Shower', 'Gender Reveal', 'Other Events'];
const SAMPLE = META.sample;
const REF = 'PS-7K2M4Q';         // fictional order number used in the captures
T.chipIdx.set(0, -1);
const L = 118, R = 962;          // decoration columns beside the phone
const STK_Y = 1555;              // sticker line (clear of platform UI at the bottom)

let t = 0;

// ───────────── SCENE 1 · INTRO ─────────────
show(0, 'home', 0);
T.cay.set(0, 2950);
T.logoY.set(0, 930); T.logoS.set(0, 1);
T.logoO.to(0.15, 0.9, 1, 'out');
T.logoO.to(1.35, 1.8, 0, 'io'); T.logoY.to(1.3, 1.85, 820, 'io');
T.cay.to(1.55, 2.9, 1440, 'out');
decor(.35, 6.45, 'bow', 175, 700, 200, { rot: -12 });
decor(.55, 6.45, 'envelope', 905, 760, 210, { rot: 8 });
decor(.75, 6.45, 'heart', 140, 1240, 150, { rot: -8 });
decor(.95, 6.45, 'flower', 945, 1360, 170);
decor(1.15, 6.45, 'sparkle', 850, 560, 110, { front: true, sound: false });
decor(1.3, 6.45, 'pearl', 240, 1000, 80, { front: true, sound: false });
cap(1.7, 3.95, `<div class="big" style="font-size:100px">Your perfect invitation is just a few <em>clicks</em> away.</div>`, { top: 150 });
cap(4.05, 6.45, `<div class="big" style="font-size:100px">Here’s how to order with <em>Paperless Studio!</em></div>`, { top: 150 });
sfx(1.55, 'rise', .7);

// ───────────── SCENE 2 · VISIT OUR WEBSITE (link in the Threads bio) ─────────────
// The profile is an illustration built from the real public profile
// (threads.com/@paperlessstudio.co): name, bio, link and pinned post text.
T.cay.to(6.45, 7.3, BASE_AY, 'io');
T.tprof.to(6.5, 6.85, 1, 'io'); T.bbarO.to(6.5, 6.8, 0, 'linear');
sfx(6.5, 'whoosh', .4);
const cap2 = (cap(6.75, 0, step('01', 'Visit Our <em>Website</em>', 'Tap the link in our Threads bio · @paperlessstudio.co')), CAPS[CAPS.length - 1]);
zoom(7.5, 8.3, 1.45, 195, 47 + 190, 540, 900);
sticker(8.1, 10.0, 'Tap the link in our bio', 540, STK_Y, { icon: 'sparkle' });
const linkPt = { x: 150, y: 47 + 221 };
T.tlink.to(9.22, 9.3, 1, 'out'); T.tlink.to(9.55, 9.8, 0, 'linear');
t = tap(9.3, linkPt);
// the link opens the website
unzoom(t + .1, t + .9);
T.tprof.to(t + .15, t + .55, 0, 'io'); T.bbarO.to(t + .2, t + .5, 1, 'linear');
T.progO.to(t + .1, t + .15, 1, 'linear'); T.prog.to(t + .15, t + .95, 1, 'out'); T.progO.to(t + .95, t + 1.1, 0, 'linear');
fingerOut(t + .1);
sfx(t + .9, 'load', .6);
t += 2.0;
cap2.t1 = t - .1;
decor(t - 1.15, t + 1.2, 'sparkle', L, 640, 120);      // after the zoom, so the profile stays clear
decor(t - 1.0, t + 1.2, 'heart', R, 660, 130, { rot: 6 });

// ───────────── SCENE 3 · CHOOSE YOUR DESIGN ─────────────
t += .1;
const s3 = t;
cap(t, 0, step('02', 'Choose Your <em>Design</em>'));
const cap3 = CAPS[CAPS.length - 1];
T.chips.to(t + .4, t + .9, 1, 'out');
t = swipe(t + .5, 1420, 1.0) + .25;                 // "The collections"
t = swipe(t, 1660, .85); T.chipIdx.set(t - .45, 0); t += .3;    // Wedding
t = swipe(t, 2130, .85); T.chipIdx.set(t - .45, 1); t += .3;    // Engagement
t = swipe(t, 2600, .85); T.chipIdx.set(t - .45, 2); t += .3;    // Birthday
t = swipe(t, 3070, .85); T.chipIdx.set(t - .45, 3); t += .3;    // Baby & Family
t = swipe(t, 1700, .95); T.chipIdx.set(t - .45, 0); t += .2;    // back to Wedding
t = tap(t + .3, pt('home', 'wedding', .3, .88));
t = nav(t + .05, 'wedding', 0) + .25;
t = swipe(t, 640, .95) + .2;
t = swipe(t, 1000, .85);
sticker(t - .1, t + 1.6, 'Tap a design to see details', 540, STK_Y, { icon: 'sparkle' });
t = tap(t + .55, pt('wedding', 'w01', .5, .4));
T.chips.to(t, t + .4, 0, 'io');
t = nav(t + .05, 'design', 0);
fingerOut(t);
cap3.t1 = t + .05;
decor(s3 + .3, t, 'bow', L, 640, 170, { rot: -10 });
decor(s3 + .5, t, 'envelope', R, 660, 180, { rot: 8 });
decor(s3 + 4, t, 'flower', L, 1420, 150, { sound: false });

// ───────────── SCENE 4 · CHOOSE YOUR PACKAGE ─────────────
const s4 = t + .1;
cap(s4, 0, step('03', 'Choose Your <em>Package</em>', 'Preview the design, pick a colour theme &amp; package'));
const cap4 = CAPS[CAPS.length - 1];
t = zoom(s4 + .4, s4 + 1.2, 1.32, 195, 47 + 445, 540, 1180) + .9;   // the invitation preview
unzoom(t, t + .8);
t = swipe(t + .3, 760, .95) + .4;                 // title + description
t = swipe(t, 1200, .85) + .2;                      // colour themes
t = tap(t + .2, pt('design', 'colourBlush', .5, .4)) + .25;
t = swipe(t, 1560, .85);                           // package
zoom(t - .3, t + .4, 1.35, 195, 47 + 1738 - 1560 + 23, 540, 1040);
t = tap(t + .65, pt('design', 'pkgCombo', .5, .5));
swap(t - .15, 'design_combo', .3);
sfx(t + .05, 'select', .7);
sticker(t + .2, t + 2.3, 'Promo: Combo only RM10!', 540, STK_Y, { icon: 'gift', dark: true });
t += .85;
unzoom(t - .2, t + .6);
t = swipe(t, 2020, .85) + .3;                      // summary + order button
zoom(t, t + .6, 1.25, 195, 47 + 2386 - 2020 + 70, 540, 1120);
t = tap(t + 1.1, pt('design_combo', 'order', .5, .5));
unzoom(t, t + .6);
t = nav(t + .1, 's1', 0); setBar(t - .2, 's1');
fingerOut(t);
cap4.t1 = t - .05;
decor(s4 + .2, t, 'gift', R, 660, 180, { rot: 6 });
decor(s4 + .4, t, 'sparkle', L, 640, 120);
decor(s4 + 5, t, 'pearl', L, 1380, 90, { sound: false });

// ───────────── SCENE 5 · FILL IN YOUR DETAILS ─────────────
const s5 = t + .1;
cap(s5, 0, step('04', 'Fill In Your <em>Details</em>', 'Names · Date · Time · Venue'));
const cap5 = CAPS[CAPS.length - 1];
t = tap(s5 + .5, pt('s1', 'name', .4, .5));
kbUp(t, 'abc'); scrollTo(t, t + .4, 330, 'io'); fingerOut(t);
zoom(t + .1, t + .8, 1.2, 195, 330, 540, 1110);
t = typeText(t + .45, { page: 's1', key: 'name' }, SAMPLE.name, 24) + .12;
kbMode(t - .05, 'tel');
t = typeText(t, { page: 's1', key: 'phone' }, SAMPLE.phone, 20) + .1;
kbMode(t, 'abc'); scrollTo(t, t + .35, 480, 'io');
t = typeText(t + .4, { page: 's1', key: 'threads' }, SAMPLE.threads, 22) + .2;
kbDown(t); unzoom(t, t + .7);
swap(t + .2, 's1_filled', .3);
t = tap(t + .9, barPt('s1'));
t = nav(t + .05, 's2', 0); setBar(t - .2, 's2');
t = swipe(t + .35, 420, .75) + .25;                 // design + colour confirmed
t = tap(t + .2, barPt('s2'));
t = nav(t + .05, 's3', 0); setBar(t - .2, 's3');
t = swipe(t + .3, 240, .7) + .1;                    // combo package already selected
t = tap(t + .2, pt('s3', 'combo', .5, .3)) + .25;
t = tap(t + .2, barPt('s3'));
t = nav(t + .05, 's4', 0); setBar(t - .2, 's4');
// event type (native select menu)
window.MENU_TOP = VPY + box('s4', 'type').y + 56;
t = tap(t + .45, pt('s4', 'type', .5, .5));
T.menu.to(t, t + .25, 1, 'out'); sfx(t, 'pop', .6);
const rowY = window.MENU_TOP + 2 * 41 + 20;
T.menuHl.set(t + .65, 2);
t = tap(t + .65, { x: 175, y: rowY });
T.menu.to(t + .05, t + .25, 0, 'in'); T.menuHl.set(t + .3, -1);
swap(t + .15, 's4_wedding', .3);
sticker(t + .35, t + 1.75, 'Wedding fields appear automatically', 540, STK_Y, { icon: 'sparkle' });
t = tap(t + 1.35, pt('s4_wedding', 'bride', .4, .5));
kbUp(t, 'abc'); scrollTo(t, t + .4, 330, 'io'); fingerOut(t);
zoom(t + .1, t + .8, 1.2, 195, 290, 540, 1110);
t = typeText(t + .45, { page: 's4_wedding', key: 'bride' }, SAMPLE.bride, 30) + .1;
t = typeText(t, { page: 's4_wedding', key: 'groom' }, SAMPLE.groom, 30) + .1;
scrollTo(t, t + .4, 840, 'io');
t = typeText(t + .45, { page: 's4_wedding', key: 'time' }, SAMPLE.time, 28) + .1;
t = typeText(t, { page: 's4_wedding', key: 'venue', multi: true }, SAMPLE.venue, 48) + .2;
kbDown(t); unzoom(t, t + .7);
swap(t + .2, 's4_filled', .35);                    // dates picked (native date picker)
zoom(t + .8, t + 1.4, 1.3, 195, 47 + 888 - 840 + 40, 540, 1060);
t = unzoom(t + 2.1, t + 2.7);
t = swipe(t - .3, 1560, .85) + .25;                // "When do you need your invitation?"
t = tap(t + .2, barPt('s4', 290));
t = nav(t + .05, 's5', 0); setBar(t - .2, 's5');
cap5.t1 = t + .1;
decor(s5 + .2, t, 'pencil', R, 660, 190, { rot: 4 });
decor(s5 + .4, t, 'heart', L, 650, 130, { rot: -6 });
decor(s5 + 8, t, 'flower', R, 1420, 140, { sound: false });

// ───────────── SCENE 6 · COMPLETE YOUR PAYMENT ─────────────
const s6 = t + .2;
cap(s6, 0, step('05', 'Complete Your <em>Payment</em>', 'Scan the DuitNow QR · upload your receipt'));
const cap6 = CAPS[CAPS.length - 1];
t = swipe(s6 + .35, 640, .85) + .25;               // review summary
t = swipe(t, 2260, .95) + .15;                     // terms
t = tap(t + .2, pt('s5', 'terms', .5, .5));
swap(t - .1, 's5_terms', .25); setBar(t, 's5_terms');
t = swipe(t + .45, 2830, .85) + .4;                // amount to pay
t = swipe(t, 3090, .8);                            // DuitNow QR
fingerOut(t - .2);
zoom(t - .2, t + .5, 1.3, 195, 47 + 3165 - 3090 + 200, 540, 1120);
sfx(t + .25, 'coin', .55);
sticker(t + .3, t + 2.4, `Use <b>${REF}</b> as payment reference`, 540, STK_Y, { icon: 'coin' });
t = unzoom(t + 1.9, t + 2.5);
t = tap(t + .1, barPt('s5_terms'));
t = nav(t + .05, 's6', 0); setBar(t - .2, 's6');
t = tap(t + .45, pt('s6', 'drop', .5, .5));
T.sheet.to(t, t + .4, 1, 'out'); sfx(t, 'pop', .6);
t = tap(t + 1.0, { x: 64, y: 844 - 560 + 92 + 64 });
T.sheet.to(t + .05, t + .4, 0, 'in'); fingerOut(t + .1);
swap(t + .45, 's6_uploaded', .35); setBar(t + .6, 's6_uploaded');
sfx(t + .8, 'upload', .7);
scrollTo(t + .85, t + 1.35, 170, 'io');
zoom(t + .9, t + 1.5, 1.3, 195, 47 + box('s6_uploaded', 'file').y - 170 + 10, 540, 1120);
sticker(t + 1.1, t + 2.9, 'Receipt uploaded ✓', 540, STK_Y, { icon: 'check' });
t = unzoom(t + 2.5, t + 3.1);
cap6.t1 = t + .3;
decor(s6 + .2, t, 'coin', R, 660, 170, { rot: 10 });
decor(s6 + .4, t, 'sparkle', L, 640, 120);
decor(s6 + 6, t, 'envelope', L, 1420, 150, { rot: -8, sound: false });

// ───────────── SCENE 7 · CONFIRMATION ─────────────
t = tap(t + .1, barPt('s6_uploaded', 290));
t = nav(t + .05, 'success', 0); setBar(t - .2, '');
fingerOut(t);
const c7 = t + .25;
T.veil.to(c7, c7 + .4, 1, 'out');
T.badge.to(c7 + .1, c7 + .7, 1, 'back');
BURSTS.push({ t: c7 + .45, x: 540, y: 800, seed: 11 });
sfx(c7 + .4, 'chime');
cap(c7 + .7, c7 + 4.4, `<div class="big">You’re all <em>set!</em></div><div class="sub" style="font-size:40px;margin-top:26px">Once your payment is verified, we’ll start preparing your invitation.</div>`, { top: 1040 });
T.badge.to(c7 + 4.1, c7 + 4.5, 0, 'in');
T.veil.to(c7 + 4.2, c7 + 4.7, 0, 'io');
t = c7 + 4.7;

// ───────────── SCENE 8 · TRACK YOUR ORDER ─────────────
const s8 = t;
cap(s8, 0, step('06', 'Track Your <em>Order</em>', 'Your order number + phone number'));
const cap8 = CAPS[CAPS.length - 1];
t = swipe(s8 + .3, 380, .85) + .15;                // "Track your order" button
t = tap(t + .2, pt('success', 'track', .5, .5));
t = nav(t + .05, 'track_filled', 0);
fingerOut(t);
zoom(t + .2, t + .8, 1.35, 195, 47 + 367 + 60, 540, 1100);
sticker(t + .5, t + 2.3, 'Order no. + phone auto-filled', 540, STK_Y, { icon: 'magnifier' });
t = unzoom(t + 1.9, t + 2.5);
t = tap(t, pt('track_filled', 'go', .5, .5));
t = nav(t + .1, 'track_result', 0, { dur: .35, progress: false });
fingerOut(t);
zoom(t + .3, t + .9, 1.3, 195, 47 + 400, 540, 1120);
t = unzoom(t + 2.0, t + 2.6);
t = swipe(t, 420, .85);                            // progress timeline
zoom(t - .1, t + .5, 1.28, 195, 47 + 718 - 420 + 175, 540, 1110);
t = unzoom(t + 1.8, t + 2.4);
cap8.t1 = t;
fingerOut(t - 1.8);
decor(s8 + .2, t, 'magnifier', R, 660, 170, { rot: 8 });
decor(s8 + .4, t, 'pearl', L, 680, 90);

// ───────────── SCENE 9 · APPROVE YOUR DRAFT ─────────────
// The website shows the stage; the draft itself is sent and approved through
// Threads messages (per the site's Terms). The chat is a generic illustration.
const s9 = t + .1;
cap(s9, 0, step('07', 'Approve Your <em>Draft</em>', 'Reply within 24 hours to approve or request changes'));
const cap9 = CAPS[CAPS.length - 1];
t = nav(s9 + .15, 'track_draft', 160);             // a few days later: Awaiting Approval
sticker(s9 + .3, s9 + 2.2, 'A few days later…', 540, STK_Y, { icon: 'envelope', dark: true, rot: 0 });
zoom(t + .2, t + .8, 1.35, 195, 47 + 302 - 160 + 40, 540, 1120);
t = unzoom(t + 2.0, t + 2.6);
// switch to the message thread
T.chat.to(t, t + .35, 1, 'io'); T.bbarO.to(t, t + .3, 0, 'linear');
sfx(t, 'whoosh', .4);
zoom(t + .2, t + .9, 1.08, 195, 440, 540, 1168);
const fieldPt = { x: 150, y: 47 + 797 - 58 + 29 };
const sendPt = { x: 358, y: 47 + 797 - 58 - 256 + 29 };
let c = t + .3;
chatMsg(c + 1.0, 'studio', 'Hi Aisyah! 💕 Your draft is ready. Please check all the details and reply within 24 hours.');
chatMsg(c + 1.7, 'studio', '', { pic: 'DRAFT', typing: false });
sticker(c + 2.4, c + 4.6, 'Need changes? Just tell us', 540, STK_Y, { icon: 'pencil' });
c = tap(c + 3.0, fieldPt);
kbUp(c, 'chat'); fingerOut(c);
let e = typeText(c + .35, 'chat', 'Can we change the time to 11:30 am – 4:00 pm? 🙏', 30);
let ev = lastType;
tap(e + .35, sendPt);
ev.focus1 = ev.hide0 = e + .35; ev.hide1 = e + .36;
chatMsg(e + .4, 'me', 'Can we change the time to 11:30 am – 4:00 pm? 🙏');
kbDown(e + .65); fingerOut(e + .65);
chatMsg(e + 1.8, 'studio', 'Sure! Here’s your revised draft ✨');
chatMsg(e + 2.4, 'studio', '', { pic: 'REVISED DRAFT', typing: false });
sticker(e + 2.0, e + 4.0, 'Up to 2 minor revisions included', 540, STK_Y, { icon: 'check' });
c = tap(e + 4.3, fieldPt);
sticker(c - .2, c + 2.2, 'All good? Reply to approve', 540, STK_Y, { icon: 'heart', dark: true });
kbUp(c, 'chat'); fingerOut(c);
e = typeText(c + .35, 'chat', 'Perfect, approved! 😍', 22);
ev = lastType;
tap(e + .35, sendPt);
ev.focus1 = ev.hide0 = e + .35; ev.hide1 = e + .36;
chatMsg(e + .4, 'me', 'Perfect, approved! 😍');
kbDown(e + .65); fingerOut(e + .65);
chatMsg(e + 1.8, 'studio', 'Yay! 🎉 Your final files are ready on Google Drive. Please download them within 7 days.');
sticker(e + 2.3, e + 4.5, 'Final files via Google Drive', 540, 660, { icon: 'gift' });
t = e + 4.6;
unzoom(t - .6, t);
cap9.t1 = t;
decor(s9 + .2, t, 'chat', R, 660, 180, { rot: 6 });
decor(s9 + .4, t, 'heart', L, 660, 130, { rot: -8 });
decor(s9 + 7, t, 'check', L, 1420, 130, { sound: false });

// ───────────── SCENE 10 · OUTRO ─────────────
const s10 = t + .1;
T.chat.to(s10, s10 + .45, 0, 'io'); T.bbarO.to(s10, s10 + .45, 1, 'linear');
nav(s10 + .25, 'home', 0, { progress: false });
zoom(s10 + .1, s10 + 1.2, .74, CX, CY, 540, 1395);
T.logoY.set(s10, 300); T.logoS.set(s10, .62);
T.logoO.to(s10 + .4, s10 + 1.1, 1, 'out');
decor(s10 + .5, s10 + 9.4, 'bow', 165, 930, 180, { rot: -12 });
decor(s10 + .7, s10 + 9.4, 'envelope', 915, 1000, 180, { rot: 8 });
decor(s10 + .9, s10 + 9.4, 'heart', 140, 1380, 140, { sound: false });
decor(s10 + 1.1, s10 + 9.4, 'flower', 945, 1440, 160, { sound: false });
decor(s10 + 1.3, s10 + 9.4, 'sparkle', 150, 1700, 100, { sound: false });
decor(s10 + 1.5, s10 + 9.4, 'pearl', 935, 1720, 80, { sound: false });
cap(s10 + .9, s10 + 3.2, `<div class="big" style="font-size:92px">Simple. Easy.<br><em>All in one place.</em></div>`, { top: 470 });
cap(s10 + 3.35, s10 + 5.6, `<div class="big" style="font-size:92px">Your moments,<br><em>beautifully invited.</em></div>`, { top: 470 });
cap(s10 + 5.75, s10 + 9.4, `<div class="big" style="font-size:104px">Order yours <em>today!</em></div>`, { top: 500 });
T.urlO.to(s10 + 6.0, s10 + 6.6, 1, 'out');
sfx(s10 + 5.75, 'chime', .5);
window.DURATION = s10 + 9.4;
