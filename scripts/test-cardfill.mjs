// Rule-based card filling (src/order/cardfill.ts): order form text → the template's card text + flags.
// Run: node scripts/test-cardfill.mjs
import { build } from 'esbuild';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const dir = mkdtempSync(join(tmpdir(), 'cardfill-'));
await build({ entryPoints: ['src/order/cardfill.ts'], bundle: true, format: 'esm', platform: 'node', outfile: join(dir, 'cf.mjs'), logLevel: 'error' });
const C = await import(join(dir, 'cf.mjs'));
rmSync(dir, { recursive: true, force: true });

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓', name); };

ok('names: bin/binti split, title case, brackets dropped', () => {
  assert.deepEqual(C.splitName('NUR ALIA BINTI AHMAD'), { name: 'Nur Alia', bin: 'binti Ahmad', note: '', tag: 'binti' });
  const g = C.splitName('MUHAMMAD AMIR HAKIM BIN ZAINAL (nama bapa - ZAINAL)');
  assert.equal(g.name, 'Muhammad Amir Hakim'); assert.equal(g.bin, 'bin Zainal'); assert.match(g.note, /nama bapa/);
  assert.equal(C.splitName('Aina bt. Rahman').bin, 'binti Rahman');
  assert.equal(C.shortName('Muhammad Amir Hakim'), 'Amir');
  assert.equal(C.shortName('Siti Nur Aishah'), 'Aishah');
  assert.equal(C.shortName('Nurul Izzah'), 'Izzah');
});
ok('phones and contacts', () => {
  assert.equal(C.formatPhone('0123456789'), '012-345 6789');
  assert.equal(C.formatPhone('+60 11 2345 6789'), '011-2345 6789');
  assert.deepEqual(C.findContacts('Untuk pertanyaan: Ali 012-3456789, Aminah 0198765432'), [['Ali', '012-345 6789'], ['Aminah', '019-876 5432']]);
  assert.deepEqual(C.findContacts('+60 13 222 3333 (Kak Long)'), [['Kak Long', '013-222 3333']]);
});
ok('times in Malay', () => {
  assert.equal(C.malayTimeRange('11.30 am - 4.30 pm'), '11.30 Pagi – 4.30 Petang');
  assert.equal(C.malayTimeRange('11:00 pagi hingga 4 petang'), '11 Pagi – 4 Petang');
  assert.equal(C.malayTimeRange('8pm-11pm'), '8 Malam – 11 Malam');
  assert.equal(C.malayTimeRange('12 - 4pm'), '12 Tengahari – 4 Petang');
  assert.equal(C.malayTimeRange('lepas zohor'), null);
});
ok('venue lines', () => {
  assert.deepEqual(C.venueLines('DEWAN SERBAGUNA TAMAN MELATI, JALAN MELATI 3, 53100 KUALA LUMPUR'),
    ['Dewan Serbaguna Taman Melati,', 'Jalan Melati 3, 53100 Kuala Lumpur']);
});
const order = (ev, pkg = 'video-image') => ({ ref: 'PS-TEST01', design_code: 'W04', pkg, input: { ev: { type: 'Kahwin / Wedding', bride: '', groom: '', main: '', bp: '', gp: '', date: '', time: '', venue: '', wording: '', colours: '', music: '', need: '2027-01-01', ...ev } } });
ok('full fill at the bride’s side', () => {
  const { card, flags } = C.fillCard(order({ bride: 'NUR ALIA BINTI AHMAD', groom: 'Muhammad Amir Hakim bin Zainal', bp: 'Ahmad bin Hassan & Rohana binti Musa', date: '2027-01-02', time: '11.30 am - 4.30 pm', venue: 'Dewan Melati, Jalan Melati 3, 53100 Kuala Lumpur', wording: 'Ali 0123456789, Aminah 0198765432', music: 'Selamat Pengantin Baru' }));
  assert.equal(card.day, 'Sabtu'); assert.equal(card.dd, '02'); assert.equal(card.month, 'Januari'); assert.equal(card.yyyy, '2027');
  assert.deepEqual(card.first, { name: 'Nur Alia', bin: 'binti Ahmad' });
  assert.deepEqual(card.second, { name: 'Muhammad Amir Hakim', bin: 'bin Zainal' });
  assert.deepEqual(card.short, ['Alia', 'Amir']); assert.deepEqual(card.monogram, ['A', 'A']);
  assert.deepEqual(card.hosts, ['Ahmad bin Hassan', 'Rohana binti Musa']);
  assert.equal(card.child, 'puteri'); assert.equal(card.event_label, 'Majlis Perkahwinan');
  assert.deepEqual(card.times, [['Waktu Majlis', '11.30 Pagi – 4.30 Petang']]);
  assert.equal(card.contacts.length, 2);
  assert.equal(flags.filter((f) => f.level === 'missing').length, 0, JSON.stringify(flags));
  assert.ok(flags.some((f) => f.field === 'music'));
  assert.deepEqual(C.checkCard(card, 'video-image'), []);
});
ok('groom side, wrong bin, missing things flagged — nothing invented', () => {
  const { card, flags } = C.fillCard(order({ bride: 'SITI AMINAH BIN OSMAN', groom: 'Haziq bin Rosli', gp: 'Rosli bin Kassim & Zaiton binti Ali', date: '2027-03-06', time: 'lepas zohor', venue: '' }, 'image'));
  assert.equal(card.second.bin, 'binti Osman');
  assert.equal(card.child, 'putera'); assert.equal(card.event_label, 'Majlis Bertandang');
  assert.deepEqual(card.contacts, []); assert.deepEqual(card.venue, []); assert.deepEqual(card.times, []);
  const f = (field, level) => flags.some((x) => x.field === field && x.level === level);
  assert.ok(f('bride', 'check')); assert.ok(f('times', 'missing')); assert.ok(f('venue', 'missing')); assert.ok(f('contacts', 'missing')); assert.ok(f('event_label', 'check'));
  assert.ok(!flags.some((x) => x.field === 'music'), 'no music check for Static Image');
});
ok('checkCard catches a wrong weekday', () => {
  const { card } = C.fillCard(order({ bride: 'A binti B', groom: 'C bin D', bp: 'E & F', date: '2027-01-02', time: '11am-4pm', venue: 'Dewan X, Kuala Lumpur', wording: 'Ali 0123456789' }));
  assert.deepEqual(C.checkCard({ ...card, day: 'Ahad' }, 'image').map((x) => x.field), ['day']);
});
ok('W05: both families, and only the fields W05 shows are asked for', () => {
  const { card } = C.fillCard(order({ bride: 'Nur Aisyah binti Rahman', groom: 'Haziq bin Zul', bp: 'Rahman & Hajar', gp: 'Zul & Rosmah', date: '2027-02-14', time: '', venue: 'Dewan Seri Melati, Shah Alam' }));
  assert.deepEqual(card.hosts, ['Rahman', 'Hajar']); assert.deepEqual(card.parents2, ['Zul', 'Rosmah']);
  // W05 has no time or contacts on it: a draft is not held back for them (W04 would be).
  assert.deepEqual(C.checkCard(card, 'video-image', 'W05'), []);
  assert.deepEqual(C.checkCard(card, 'video-image', 'W04').map((x) => x.field).sort(), ['contacts', 'times']);
  assert.deepEqual(C.checkCard({ ...card, venue_short: '' }, 'image', 'W05').map((x) => x.field), ['venue']);
  assert.ok(C.templateFields('W05').has('parents2') && !C.templateFields('W05').has('contacts'));
  for (const [code, t] of Object.entries(C.TEMPLATES)) assert.ok(t.card.w && t.video.w && t.fields.card.length && t.fields.video.length, code);
});
ok('W06: map link becomes the QR (and leaves the address), optional extras', () => {
  const { card } = C.fillCard(order({ bride: 'A binti B', groom: 'C bin D', bp: 'E & F', date: '2027-02-14', time: '11am-4pm', venue: 'Dewan Seri Melati, Shah Alam https://maps.app.goo.gl/AbC123xyz', wording: 'Ali 0123456789' }));
  assert.equal(card.map, 'https://maps.app.goo.gl/AbC123xyz');
  assert.deepEqual(card.venue, ['Dewan Seri Melati, Shah Alam']); assert.equal(card.venue_short, 'Dewan Seri Melati, Shah Alam');
  assert.deepEqual(C.checkCard(card, 'video-image', 'W06'), [], 'map, dress code and RSVP date are optional');
  assert.equal(C.cleanCard({ ...card, map: 'javascript:alert(1)' }).map, '');
  assert.equal(C.cleanCard({ ...card, map: 'http://x.example/a' }).map, '', 'https only');
});
ok('E06: engagement wording, both families, no contacts needed', () => {
  const { card } = C.fillCard(order({ type: 'Tunang / Engagement', bride: 'Aien Farhanah binti Ibrahem', groom: 'Ahmad Faisal bin Aminuddin', bp: 'Hj Ibrahem & Hjh Siti Aminah', gp: 'Ahmad Aminuddin & Fatimah', date: '2026-12-12', time: '11am-4pm', venue: 'Kediaman Pihak Perempuan, Kuala Lumpur' }));
  assert.equal(card.event_label, 'Majlis Pertunangan'); assert.equal(card.child, 'puteri');
  assert.deepEqual(card.parents2, ['Ahmad Aminuddin', 'Fatimah']);
  assert.deepEqual(C.checkCard(card, 'video-image', 'E06'), [], 'E06 shows no contacts or map');
  assert.deepEqual(C.checkCard({ ...card, times: [] }, 'image', 'E06'), [], 'the static card has no time');
  assert.deepEqual(C.checkCard({ ...card, times: [] }, 'video', 'E06').map((x) => x.field), ['times']);
});
ok('cleanCard strips HTML and unknown keys', () => {
  const c = C.cleanCard({ first: { name: '<b>Ali</b>', x: 1 }, parents2: ['<i>Zul</i>'], contacts: [['A', '1'], ['', '']], venue: ['x'], omit: ['couple', 'bad'], evil: 1 });
  assert.equal(c.first.name, 'bAli/b'); assert.deepEqual(c.contacts, [['A', '1']]); assert.deepEqual(c.omit, ['couple']); assert.equal(c.evil, undefined); assert.deepEqual(c.parents2, ['iZul/i', '']);
});
console.log(`All card-filling checks passed (${n}).`);
