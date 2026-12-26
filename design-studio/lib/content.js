/* Shared Bahasa Melayu wording. Couple names and dates are SAMPLE content for the catalogue;
   anything in [square brackets] is a labelled placeholder to be replaced with the customer's details. */
window.Content = function (o) {
  const C = Object.assign({
    event: 'Walimatulurus',
    eventLong: 'Majlis Perkahwinan',
    bismillah: 'بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
    salam: 'Assalamualaikum Warahmatullahi Wabarakatuh',
    parents: '[Nama Penuh Bapa]\n&\n[Nama Penuh Ibu]',
    invite: 'Dengan penuh rasa kesyukuran ke hadrat Ilahi, kami dengan segala hormatnya menjemput\nDato’ | Datin | Tuan | Puan | Encik | Cik\nseisi keluarga hadir ke majlis perkahwinan anakanda kami',
    joiner: 'bersama pasangannya',
    time: '11:00 Pagi – 4:00 Petang',
    venue: '[Nama Dewan / Lokasi Majlis]',
    address: '[Alamat Penuh Majlis, Poskod, Bandar, Negeri]',
    programme: [['11:00 Pagi', 'Ketibaan Tetamu & Jamuan'], ['12:30 Tengah Hari', 'Ketibaan Pengantin'], ['4:00 Petang', 'Majlis Bersurai']],
    contacts: [['[Nama Waris 1]', '01X-XXX XXXX'], ['[Nama Waris 2]', '01X-XXX XXXX']],
    doa: 'Semoga dengan kehadiran Dato’ | Datin | Tuan | Puan seisi keluarga akan menyerikan lagi majlis kami serta mendapat keberkatan daripada Allah SWT.',
    verse: '“Dan Kami ciptakan kamu berpasang-pasangan.”',
    verseRef: 'Surah An-Naba’ 78:8',
    qrLabel: 'Imbas untuk Lokasi',
    qrPlaceholder: '[Kod QR\nLokasi]',
  }, o);
  return C;
};
window.nl2br = (s) => s.split('\n').map(x => x.replace(/&/g, '&amp;').replace(/</g, '&lt;')).join('<br>');
/* placeholder QR box (no destination supplied) */
window.qrBox = function (size, color, bg = 'transparent', label = '[Kod QR\nLokasi]') {
  const fs = size * 0.11;
  return `<div style="width:${size}px;height:${size}px;border:${Math.max(2, size * 0.012)}px dashed ${color};border-radius:${size * 0.06}px;background:${bg};display:flex;align-items:center;justify-content:center;text-align:center;font-family:'Montserrat';font-weight:500;font-size:${fs}px;line-height:1.35;color:${color};letter-spacing:0.04em">${nl2br(label)}</div>`;
};
