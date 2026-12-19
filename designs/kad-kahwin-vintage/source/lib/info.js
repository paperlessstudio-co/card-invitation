// SAMPLE event details: fictional, one different set per design (not from the reference).
// The page picks the set by its ?d=N parameter.
(function () {
  const INFOS = {
    1: {
      n1: 'Aisyah', n2: 'Haziq',
      day: 'SABTU', d: '12', m: '06', y: '2027',
      dateLong: 'Sabtu, 12 Jun 2027',
      time: '11.00 pagi – 4.00 petang',
      host1: 'Ahmad Faizal bin Hassan', host2: 'Rosnah binti Ismail',
      bride: 'Nur Aisyah binti Ahmad Faizal', groom: 'Muhammad Haziq bin Kamarul Ariffin',
      venue: 'Dewan Seri Melati', addr1: 'No. 8, Jalan Melati 3/2, Seksyen 3,', addr2: '40000 Shah Alam, Selangor',
      prog: [['11.00 pagi', 'Ketibaan tetamu & jamuan makan'], ['12.30 tgh', 'Ketibaan pengantin'], ['4.00 petang', 'Majlis bersurai']],
      contacts: [['Ahmad Faizal', '012-345 6789'], ['Rosnah', '019-876 5432']],
      invite: "Dato' | Datin | Tuan | Puan | Encik | Cik",
      map: 'https://www.google.com/maps/search/?api=1&query=Dewan+Seri+Melati+Seksyen+3+Shah+Alam+Selangor',
    },
    2: {
      n1: 'Sofea', n2: 'Irfan',
      day: 'AHAD', d: '19', m: '09', y: '2027',
      dateLong: 'Ahad, 19 Sep 2027',
      time: '12.00 tgh – 5.00 petang',
      host1: 'Kamarudin bin Yusof', host2: 'Halimah binti Abdullah',
      bride: 'Nur Sofea binti Kamarudin', groom: 'Muhammad Irfan bin Zulkifli',
      venue: 'Laman Seri Kenanga', addr1: 'Lot 12, Jalan Kenanga 5,', addr2: '43000 Kajang, Selangor',
      prog: [['12.00 tgh', 'Ketibaan tetamu & jamuan makan'], ['1.30 petang', 'Ketibaan pengantin'], ['5.00 petang', 'Majlis bersurai']],
      contacts: [['Kamarudin', '013-456 7812'], ['Halimah', '017-234 5698']],
      invite: "Dato' | Datin | Tuan | Puan | Encik | Cik",
      map: 'https://www.google.com/maps/search/?api=1&query=Laman+Seri+Kenanga+Jalan+Kenanga+5+Kajang+Selangor',
    },
    3: {
      n1: 'Alya', n2: 'Danish',
      day: 'SABTU', d: '04', m: '12', y: '2027',
      dateLong: 'Sabtu, 4 Dis 2027',
      time: '11.30 pagi – 4.30 petang',
      host1: 'Zainal Abidin bin Omar', host2: 'Salmah binti Rahman',
      bride: 'Nur Alya binti Zainal Abidin', groom: 'Muhammad Danish bin Rosli',
      venue: 'Dewan Orkid Permai', addr1: 'No. 21, Jalan Orkid 2, Seksyen 9,', addr2: '43650 Bandar Baru Bangi, Selangor',
      prog: [['11.30 pagi', 'Ketibaan tetamu & jamuan makan'], ['1.00 tgh', 'Ketibaan pengantin'], ['4.30 petang', 'Majlis bersurai']],
      contacts: [['Zainal Abidin', '016-789 0123'], ['Salmah', '018-345 6721']],
      invite: "Dato' | Datin | Tuan | Puan | Encik | Cik",
      map: 'https://www.google.com/maps/search/?api=1&query=Dewan+Orkid+Permai+Seksyen+9+Bandar+Baru+Bangi+Selangor',
    },
  };
  const d = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('d')) || '1';
  window.INFOS = INFOS; window.INFO = INFOS[d] || INFOS[1];
})();
