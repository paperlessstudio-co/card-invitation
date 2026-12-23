// Scene script for "How to Order with Paperless Studio".
// Times are in seconds. Positions come from the real page coordinates in
// assets/screens/meta.json, so every tap lands on the real buttons.
// Edit caption / sticker text here. Sounds are few and soft on purpose (owner, 2026-12-23):
// one music-box note per step, a soft tap on the main buttons, a chime at the happy moments.

const step = (n, title, sub = '') =>
  `<div class="eyebrow">STEP ${n}</div><div class="ttl">${title}</div>${sub ? `<div class="sub">${sub}</div>` : ''}`;

window.CHIPS = ['Wedding', 'Engagement', 'Birthday', 'Baby &amp; Family'];
window.MENU_ITEMS = ['Choose…', 'Tunang / Engagement', 'Kahwin / Wedding', 'Aqiqah', 'Cukur Jambul', 'Birthday', 'Baby Shower', 'Gender Reveal', 'Other Events'];
const SAMPLE = META.sample;
const REF = 'PS-7K2M4Q';         // fictional order number used in the captures
T.chipIdx.set(0, -1);
const L = 118, R = 962;          // decoration columns beside the phone
const STK_Y = 1555;              // sticker line (clear of platform UI at the bottom)

const SOFT = { sound: 'tap' };
// one gentle note as each step title appears, climbing from step to step
const note = (t, n) => sfx(t + .15, 'step' + n);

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
decor(1.15, 6.45, 'sparkle', 850, 560, 110, { front: true });
decor(1.3, 6.45, 'pearl', 240, 1000, 80, { front: true });
cap(1.7, 3.95, `<div class="big" style="font-size:100px">Your perfect invitation is just a few <em>clicks</em> away.</div>`, { top: 150 });
cap(4.05, 6.45, `<div class="big" style="font-size:100px">Here’s how to order with <em>Paperless Studio!</em></div>`, { top: 150 });

// ───────────── SCENE 2 · VISIT OUR WEBSITE (link in the Threads bio) ─────────────
// The profile is an illustration built from the real public profile
// (threads.com/@paperlessstudio.co): name, bio, link and pinned post text.
T.cay.to(6.45, 7.3, BASE_AY, 'io');
T.tprof.to(6.5, 6.85, 1, 'io'); T.bbarO.to(6.5, 6.8, 0, 'linear');
note(6.75, 1);
const cap2 = (cap(6.75, 0, step('01', 'Visit Our <em>Website</em>', 'Tap the link in our Threads bio · @paperlessstudio.co')), CAPS[CAPS.length - 1]);
zoom(7.5, 8.3, 1.45, 195, 47 + 190, 540, 900);
sticker(8.1, 10.0, 'Tap the link in our bio', 540, STK_Y, { icon: 'sparkle' });
const linkPt = { x: 150, y: 47 + 221 };
T.tlink.to(9.22, 9.3, 1, 'out'); T.tlink.to(9.55, 9.8, 0, 'linear');
t = tap(9.3, linkPt, SOFT);
// the link opens the website
unzoom(t + .1, t + .9);
T.tprof.to(t + .15, t + .55, 0, 'io'); T.bbarO.to(t + .2, t + .5, 1, 'linear');
T.progO.to(t + .1, t + .15, 1, 'linear'); T.prog.to(t + .15, t + .95, 1, 'out'); T.progO.to(t + .95, t + 1.1, 0, 'linear');
t += 2.0;
cap2.t1 = t - .1;
decor(t - 1.15, t + 1.2, 'sparkle', L, 640, 120);      // after the zoom, so the profile stays clear
decor(t - 1.0, t + 1.2, 'heart', R, 660, 130, { rot: 6 });

// ───────────── SCENE 3 · CHOOSE YOUR DESIGN ─────────────
t += .1;
const s3 = t;
cap(t, 0, step('02', 'Choose Your <em>Design</em>')); note(t, 2);
const cap3 = CAPS[CAPS.length - 1];
T.chips.to(t + .4, t + .9, 1, 'out');
t = swipe(t + .6, 1090, 1.15) + .1;                 // "Our Collections"
['wedding', 'engagement', 'birthday', 'baby'].forEach((k, i) => { glow(t + i * .55, t + i * .55 + .7, boxAt('home', k)); T.chipIdx.set(t + i * .55 + .1, i); });
t += 4 * .55 + .35;
T.chipIdx.set(t + .1, 0);
t = tap(t + .5, pt('home', 'wedding', .55, .5), SOFT);
t = nav(t + .05, 'wedding', 0) + .45;
t = swipe(t, 1010, 1.2) + .35;                      // floral designs
t = swipe(t, 1420, 1.0) + .4;                       // more designs
t = swipe(t, 900, 1.0);                             // back to the first one
sticker(t - .3, t + 1.5, 'Tap a design to see details', 540, STK_Y, { icon: 'sparkle' });
t = tap(t + .8, pt('wedding', 'w01', .5, .4), SOFT);
T.chips.to(t, t + .4, 0, 'io');
t = nav(t + .05, 'design', 0);
cap3.t1 = t + .05;
decor(s3 + .3, t, 'bow', L, 640, 170, { rot: -10 });
decor(s3 + .5, t, 'envelope', R, 660, 180, { rot: 8 });
decor(s3 + 4, t, 'flower', L, 1420, 150);

// ───────────── SCENE 4 · CHOOSE YOUR PACKAGE ─────────────
const s4 = t + .1;
cap(s4, 0, step('03', 'Choose Your <em>Package</em>', 'Preview the design, pick a colour theme &amp; package')); note(s4, 3);
const cap4 = CAPS[CAPS.length - 1];
t = zoom(s4 + .4, s4 + 1.2, 1.3, 195, 47 + 375, 540, 1150) + 1.0;   // the invitation preview
unzoom(t, t + .8);
t = swipe(t + .3, 1060, 1.15) + .2;                 // colour themes
t = tap(t + .4, pt('design', 'colourBlush', .5, .4)) + .35;
t = swipe(t, 1420, .85);                            // package
zoom(t - .3, t + .4, 1.32, 195, 47 + 1610 - 1420 + 23, 540, 1040);
t = tap(t + 1.0, pt('design', 'pkgCombo', .5, .5), SOFT);
swap(t - .15, 'design_combo', .3);
sticker(t + .2, t + 2.7, 'Bundle = E-Card + Video', 540, STK_Y, { icon: 'gift' });
t += 1.9;
unzoom(t - .2, t + .6);
t = swipe(t, 2150, 1.0) + .1;                       // summary + order button
zoom(t, t + .6, 1.25, 195, 47 + 2437 - 2150 + 70, 540, 1120);
t = tap(t + 1.2, pt('design_combo', 'order', .5, .5), SOFT);
unzoom(t, t + .6);
t = nav(t + .1, 's1', 0); setBar(t - .2, 's1');
cap4.t1 = t - .05;
decor(s4 + .2, t, 'gift', R, 660, 180, { rot: 6 });
decor(s4 + .4, t, 'sparkle', L, 640, 120);
decor(s4 + 5, t, 'pearl', L, 1380, 90);

// ───────────── SCENE 5 · FILL IN YOUR DETAILS ─────────────
const s5 = t + .1;
cap(s5, 0, step('04', 'Fill In Your <em>Details</em>', 'Names · Date · Time · Venue')); note(s5, 4);
const cap5 = CAPS[CAPS.length - 1];
t = tap(s5 + .7, pt('s1', 'name', .4, .5));
kbUp(t, 'abc'); scrollTo(t, t + .4, 330, 'io');
zoom(t + .1, t + .8, 1.2, 195, 330, 540, 1110);
t = typeText(t + .45, { page: 's1', key: 'name' }, SAMPLE.name, 24) + .12;
kbMode(t - .05, 'tel');
t = typeText(t, { page: 's1', key: 'phone' }, SAMPLE.phone, 20) + .1;
kbMode(t, 'abc'); scrollTo(t, t + .35, 368, 'io');
t = typeText(t + .4, { page: 's1', key: 'threads' }, SAMPLE.threads, 22) + .2;
scrollTo(t, t + .3, 225, 'io'); kbDown(t + .08); unzoom(t, t + .7);
swap(t + .3, 's1_filled', .3);
t = tap(t + .95, barPt('s1'));
t = nav(t + .05, 's2', 0); setBar(t - .2, 's2');
t = swipe(t + .3, 330, .75) + .1;                   // design + colour confirmed
t = tap(t + .45, barPt('s2'));
t = nav(t + .05, 's3', 0); setBar(t - .2, 's3');    // All-in-One Package or Build Your Own
glow(t + .25, t + 1.15, boxAt('s3', 'allin')); glow(t + 1.05, t + 1.95, boxAt('s3', 'build'));
sticker(t + .2, t + 2.5, 'Full set, or build your own', 540, STK_Y, { icon: 'gift' });
t = tap(t + 2.1, pt('s3', 'build', .5, .4));
swap(t - .1, 's3_build', .3); setBar(t, 's3_build');
t = swipe(t + .4, 520, .85) + .45;                  // the bundle is already chosen
t = swipe(t, 890, .8);                              // add-ons
sticker(t - .2, t + 1.5, 'Add RSVP, PDF or Express', 540, STK_Y, { icon: 'sparkle' });
t = tap(t + 1.35, barPt('s3_build'));
t = nav(t + .05, 's3b', 0); setBar(t - .2, 's3b');  // optional step
sticker(t, t + 1.5, 'Optional, tap Continue to skip', 540, STK_Y - 60, { icon: 'heart' });
t = tap(t + 1.35, barPt('s3b'));
t = nav(t + .05, 's4', 0); setBar(t - .2, 's4');
// event type (native select menu)
window.MENU_TOP = VPY + box('s4', 'type').y + 56;
t = tap(t + .5, pt('s4', 'type', .5, .5));
T.menu.to(t, t + .25, 1, 'out');
const rowY = window.MENU_TOP + 2 * 41 + 20;
T.menuHl.set(t + .7, 2);
t = tap(t + .7, { x: 175, y: rowY });
T.menu.to(t + .05, t + .25, 0, 'in'); T.menuHl.set(t + .3, -1);
swap(t + .15, 's4_wedding', .3);
t = tap(t + .95, pt('s4_wedding', 'bride', .4, .5));
kbUp(t, 'abc'); scrollTo(t, t + .4, 240, 'io');
zoom(t + .1, t + .8, 1.2, 195, 290, 540, 1110);
t = typeText(t + .45, { page: 's4_wedding', key: 'bride' }, SAMPLE.bride, 30) + .1;
t = typeText(t, { page: 's4_wedding', key: 'groom' }, SAMPLE.groom, 30) + .1;
scrollTo(t, t + .4, 740, 'io');
t = typeText(t + .45, { page: 's4_wedding', key: 'time' }, SAMPLE.time, 28) + .1;
t = typeText(t, { page: 's4_wedding', key: 'venue', multi: true }, SAMPLE.venue, 48) + .2;
kbDown(t); unzoom(t, t + .7);
swap(t + .2, 's4_filled', .35);                     // dates picked (native date picker)
zoom(t + .8, t + 1.4, 1.25, 195, 47 + 960 - 740 + 40, 540, 1110);
sticker(t + .9, t + 2.7, 'Double-check every detail', 540, STK_Y, { icon: 'check' });
t = unzoom(t + 2.2, t + 2.8);
t = swipe(t - .3, 1500, .95) + .1;                  // "When do you need your invitation?"
t = tap(t + .5, barPt('s4', 290), SOFT);
t = nav(t + .05, 's5', 0); setBar(t - .2, 's5');
cap5.t1 = t + .1;
decor(s5 + .2, t, 'pencil', R, 660, 190, { rot: 4 });
decor(s5 + .4, t, 'heart', L, 650, 130, { rot: -6 });
decor(s5 + 8, t, 'flower', R, 1420, 140);

// ───────────── SCENE 6 · COMPLETE YOUR PAYMENT ─────────────
const s6 = t + .2;
cap(s6, 0, step('05', 'Complete Your <em>Payment</em>', 'Scan the DuitNow QR · upload your receipt')); note(s6, 5);
const cap6 = CAPS[CAPS.length - 1];
t = swipe(s6 + .35, 640, .85) + .4;                 // review summary
t = swipe(t, box('s5', 'terms').y - 321, 1.05) + .1; // terms
t = tap(t + .6, pt('s5', 'terms', .5, .5));
swap(t - .1, 's5_terms', .25); setBar(t, 's5_terms');
t = swipe(t + .45, box('s5', 'amount').y - 88, .85) + .4; // amount to pay
t = swipe(t, box('s5', 'qr').y - 99, .8);           // DuitNow QR
zoom(t - .2, t + .5, 1.28, 195, 47 + 99 + 205, 540, 1120);
sticker(t + .3, t + 2.6, `Use <b>${REF}</b> as payment reference`, 540, STK_Y, { icon: 'coin' });
t = unzoom(t + 2.1, t + 2.7);
t = tap(t + .15, barPt('s5_terms'));
t = nav(t + .05, 's6', 0); setBar(t - .2, 's6');
t = tap(t + .55, pt('s6', 'drop', .5, .5), SOFT);
T.sheet.to(t, t + .4, 1, 'out');
t = tap(t + 1.0, { x: 64, y: 844 - 560 + 92 + 64 });
T.sheet.to(t + .05, t + .4, 0, 'in');
swap(t + .45, 's6_uploaded', .35); setBar(t + .6, 's6_uploaded');
scrollTo(t + .85, t + 1.35, 170, 'io');
zoom(t + .9, t + 1.5, 1.3, 195, 47 + box('s6_uploaded', 'file').y - 170 + 10, 540, 1120);
sticker(t + 1.1, t + 2.9, 'Receipt uploaded ✓', 540, STK_Y, { icon: 'check' });
t = unzoom(t + 2.5, t + 3.1);
cap6.t1 = t + .5;
decor(s6 + .2, t, 'coin', R, 660, 170, { rot: 10 });
decor(s6 + .4, t, 'sparkle', L, 640, 120);
decor(s6 + 6, t, 'envelope', L, 1420, 150, { rot: -8 });

// ───────────── SCENE 7 · CONFIRMATION ─────────────
t = tap(t + .3, barPt('s6_uploaded', 290), SOFT);
t = nav(t + .05, 'success', 0); setBar(t - .2, '');
const c7 = t + .25;
T.veil.to(c7, c7 + .4, 1, 'out');
T.badge.to(c7 + .1, c7 + .7, 1, 'back');
BURSTS.push({ t: c7 + .45, x: 540, y: 800, seed: 11 });
sfx(c7 + .4, 'chime');
cap(c7 + .7, c7 + 3.6, `<div class="big">You’re all <em>set!</em></div><div class="sub" style="font-size:40px;margin-top:26px">Your draft is usually ready within<br>1–2 working days after we verify your payment.</div>`, { top: 1040 });
T.badge.to(c7 + 3.3, c7 + 3.7, 0, 'in');
T.veil.to(c7 + 3.4, c7 + 3.9, 0, 'io');
t = c7 + 3.9;

// ───────────── SCENE 8 · TRACK YOUR ORDER ─────────────
const s8 = t;
cap(s8, 0, step('06', 'Track Your <em>Order</em>', 'Every update &amp; draft appears on Track Order')); note(s8, 6);
const cap8 = CAPS[CAPS.length - 1];
zoom(s8 + .2, s8 + .9, 1.3, 195, 47 + 370, 540, 1120);     // the order number
sticker(s8 + .7, s8 + 2.8, 'Save your order number!', 540, STK_Y, { icon: 'heart', dark: true });
t = unzoom(s8 + 2.4, s8 + 3.0);
t = swipe(t - .2, box('success', 'track').y - 479, .85);
t = tap(t + .5, pt('success', 'track', .5, .5), SOFT);
t = nav(t + .05, 'track_filled', 0);
zoom(t + .2, t + .8, 1.3, 195, 47 + box('track_filled', 'phone').y - 40, 540, 1100);
sticker(t + .5, t + 2.4, 'Order number + phone number', 540, STK_Y, { icon: 'magnifier' });
t = unzoom(t + 2.0, t + 2.6);
t = tap(t + .2, pt('track_filled', 'go', .5, .5), SOFT);
t = nav(t + .1, 'track_verify', 0, { dur: .35, progress: false });
zoom(t + .3, t + .9, 1.25, 195, 47 + 370, 540, 1120);
t = unzoom(t + 1.7, t + 2.3);
t = swipe(t - .2, box('track_verify', 'steps').y - 306, .85); // progress timeline
zoom(t - .1, t + .5, 1.25, 195, 47 + 306 + 190, 540, 1110);
sticker(t + .2, t + 2.7, 'Keep checking here for updates', 540, STK_Y + 60, { icon: 'magnifier' });
t = unzoom(t + 2.5, t + 3.1);
// payment confirmed: the page now says when the draft is expected (owner, 2026-12-23)
t = nav(t, 'track_paid', 0);
const byY = box('track_paid', 'by').y - 200;
t = swipe(t + .5, byY, .7);
zoom(t - .2, t + .5, 1.3, 195, 47 + 200 + 130, 540, 1040);
glow(t + .6, t + 1.8, boxAt('track_paid', 'by'));
sticker(t + .4, t + 3.3, 'Draft ready in <b>1–2 working days</b>', 540, STK_Y + 40, { icon: 'heart', dark: true });
t = unzoom(t + 3.1, t + 3.7);
cap8.t1 = t;
decor(s8 + .2, t, 'magnifier', R, 660, 170, { rot: 8 });
decor(s8 + .4, t, 'pearl', L, 680, 90);

// ───────────── SCENE 9 · APPROVE YOUR DRAFT (all on Track Order) ─────────────
// Drafts are no longer sent by chat (owner, 2026-12-23): the customer sees the draft on Track Order, and
// approves it or requests changes there, within 3 days. Real page, with sample drafts (draft-card/).
const s9 = t + .1;
cap(s9, 0, step('07', 'Approve Your <em>Draft</em>', 'On Track Order · within 3 days')); note(s9, 7);
const cap9 = CAPS[CAPS.length - 1];
const TIME_Y = box('track_draft1', 'pic').y + box('track_draft1', 'pic').h * .70;   // the time line on the draft
t = nav(s9 + .15, 'track_draft1', 0);
sticker(s9 + .3, s9 + 2.6, 'Your draft is ready!', 540, STK_Y, { icon: 'envelope', dark: true });
zoom(t + .2, t + .8, 1.3, 195, 47 + 260, 540, 960);
glow(t + .9, t + 1.9, boxAt('track_draft1', 'stage'));
t = unzoom(t + 1.8, t + 2.4);
t = swipe(t - .3, 640, 1.15) + .9;                  // the draft
sticker(t - .7, t + 2.2, 'Check names, date, time &amp; venue', 540, STK_Y, { icon: 'magnifier' });
zoom(t, t + .8, 1.75, 195, 47 + TIME_Y - 640 - 15, 540, 1080);
t = unzoom(t + 2.4, t + 3.1);
t = swipe(t - .3, 1010, .95);                       // reply by … / the two buttons
zoom(t - .2, t + .5, 1.25, 195, 47 + 1291 - 1010 + 110, 540, 1100);
sticker(t + .4, t + 2.5, 'You have <b>3 days</b> to reply', 540, STK_Y + 40, { icon: 'heart', dark: true });
sticker(t + 2.7, t + 4.9, 'No reply in 3 days = approved', 540, STK_Y + 40, { icon: 'check' });
t = unzoom(t + 4.7, t + 5.3);
sticker(t - .1, t + 1.6, 'Need changes? Tap here', 540, STK_Y + 40, { icon: 'pencil' });
t = tap(t + 1.1, pt('track_draft1', 'changes', .5, .5), SOFT);
swap(t - .1, 'track_changes', .3);
t = tap(t + .8, pt('track_changes', 'text', .3, .3));
kbUp(t, 'abc'); scrollTo(t, t + .4, 1200, 'io');
zoom(t + .1, t + .8, 1.15, 195, 320, 540, 1110);
t = typeText(t + .5, { page: 'track_changes', key: 'text', multi: true }, SAMPLE.change, 24) + .3;
kbDown(t); unzoom(t, t + .6);
swap(t + .15, 'track_changes_filled', .3);
t = tap(t + 1.0, pt('track_changes_filled', 'send', .5, .5), SOFT);
t = nav(t + .1, 'track_revision', 0);
zoom(t + .1, t + .8, 1.25, 195, 47 + 480, 540, 1120);
sticker(t + .4, t + 2.4, 'Up to 2 minor revisions included', 540, STK_Y + 40, { icon: 'check' });
t = unzoom(t + 2.2, t + 2.8);
t = nav(t, 'track_draft2', 640);                    // the updated draft, on the same page
sfx(t, 'ding');
sticker(t, t + 2.9, 'Updated draft, same page', 540, STK_Y, { icon: 'envelope', dark: true });
zoom(t + .7, t + 1.5, 1.75, 195, 47 + TIME_Y - 640 - 15, 540, 1080);
t = unzoom(t + 2.9, t + 3.6);
t = swipe(t - .3, 1010, .9);
sticker(t, t + 1.4, 'All good? Approve it', 540, STK_Y + 40, { icon: 'heart' });
t = tap(t + 1.0, pt('track_draft2', 'approve', .5, .5), SOFT);
T.dlg.to(t, t + .2, 1, 'out');
t = tap(t + 1.2, { x: 263, y: 340 + 112 });
T.dlg.to(t, t + .2, 0, 'in');
t = nav(t + .2, 'track_approved', 0);
zoom(t + .1, t + .8, 1.25, 195, 47 + 500, 540, 1120);
sfx(t + .3, 'ding2');
BURSTS.push({ t: t + .35, x: 540, y: 1100, seed: 23 });
sticker(t + .4, t + 2.3, 'Draft approved!', 540, STK_Y + 40, { icon: 'check', dark: true });
t = unzoom(t + 2.1, t + 2.7);
t = nav(t, 'track_delivered', 0);
t = swipe(t + .1, 320, .8);
zoom(t - .2, t + .5, 1.25, 195, 47 + 537 - 320 + 140, 540, 1100);
sticker(t + .3, t + 2.8, 'Download within 7 days', 540, STK_Y + 40, { icon: 'gift' });
t = tap(t + 1.6, pt('track_delivered', 'drive', .5, .5)) + 1.2;
cap9.t1 = t;
decor(s9 + .2, t, 'envelope', R, 660, 180, { rot: 6 });
decor(s9 + .4, t, 'heart', L, 660, 130, { rot: -8 });
decor(s9 + 7, t, 'flower', L, 1420, 140);

// ───────────── SCENE 10 · OUTRO ─────────────
const s10 = t + .1;
nav(s10 + .25, 'home', 0, { progress: false });
zoom(s10 + .1, s10 + 1.2, .74, CX, CY, 540, 1395);
T.logoY.set(s10, 300); T.logoS.set(s10, .62);
T.logoO.to(s10 + .4, s10 + 1.1, 1, 'out');
decor(s10 + .5, s10 + 9.4, 'bow', 165, 930, 180, { rot: -12 });
decor(s10 + .7, s10 + 9.4, 'envelope', 915, 1000, 180, { rot: 8 });
decor(s10 + .9, s10 + 9.4, 'heart', 140, 1380, 140);
decor(s10 + 1.1, s10 + 9.4, 'flower', 945, 1440, 160);
decor(s10 + 1.3, s10 + 9.4, 'sparkle', 150, 1700, 100);
decor(s10 + 1.5, s10 + 9.4, 'pearl', 935, 1720, 80);
cap(s10 + .9, s10 + 3.2, `<div class="big" style="font-size:92px">Simple. Easy.<br><em>All in one place.</em></div>`, { top: 470 });
cap(s10 + 3.35, s10 + 5.6, `<div class="big" style="font-size:92px">Order, track &amp; approve<br><em>on our website.</em></div>`, { top: 470 });
cap(s10 + 5.75, s10 + 9.4, `<div class="big" style="font-size:104px">Order yours <em>today!</em></div>`, { top: 500 });
T.urlO.to(s10 + 6.0, s10 + 6.6, 1, 'out');
sfx(s10 + 5.75, 'chime', .7);
window.DURATION = s10 + 9.4;
