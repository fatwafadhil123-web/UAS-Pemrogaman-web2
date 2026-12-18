/* data/providers.js - data provider seluler: prefix nomor, nominal pulsa, dan paket data (dummy) */
(function (BK) {
  'use strict';

  /** Buat daftar prefix dari rentang angka. prefixRange(811, 813) -> ['0811','0812','0813'] */
  const prefixRange = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => '0' + (from + i));

  const logo = (id) => `assets/img/providers/${id}.svg`;

  // Urutan sama dengan grid di halaman Isi Pulsa
  const list = [
    {
      id: 'telkomsel',
      name: 'Telkomsel',
      logo: logo('telkomsel'),
      prefixes: [...prefixRange(811, 813), ...prefixRange(821, 823), ...prefixRange(851, 853)],
      packages: [
        { id: 'tsel-1', name: 'Data Hemat', quota: '5 GB', validity: '7 hari', price: 28000 },
        { id: 'tsel-2', name: 'Data Mingguan Plus', quota: '12 GB', validity: '14 hari', price: 52000 },
        { id: 'tsel-3', name: 'Data Bulanan', quota: '25 GB', validity: '30 hari', price: 89000 },
        { id: 'tsel-4', name: 'Data Super Bulanan', quota: '50 GB', validity: '30 hari', price: 139000 },
      ],
    },
    {
      id: 'xl',
      name: 'XL',
      logo: logo('xl'),
      prefixes: [...prefixRange(817, 819), ...prefixRange(877, 878), ...prefixRange(859, 859)],
      packages: [
        { id: 'xl-1', name: 'Xtra Mini', quota: '4 GB', validity: '7 hari', price: 25000 },
        { id: 'xl-2', name: 'Xtra Combo', quota: '15 GB', validity: '30 hari', price: 59000 },
        { id: 'xl-3', name: 'Xtra Combo Plus', quota: '30 GB', validity: '30 hari', price: 95000 },
        { id: 'xl-4', name: 'Xtra Unlimited', quota: '60 GB', validity: '30 hari', price: 149000 },
      ],
    },
    {
      id: 'indosat',
      name: 'Indosat',
      logo: logo('indosat'),
      prefixes: [...prefixRange(814, 816), ...prefixRange(855, 858)],
      packages: [
        { id: 'isat-1', name: 'Freedom Mini', quota: '6 GB', validity: '7 hari', price: 27000 },
        { id: 'isat-2', name: 'Freedom Combo', quota: '14 GB', validity: '30 hari', price: 55000 },
        { id: 'isat-3', name: 'Freedom Internet', quota: '35 GB', validity: '30 hari', price: 98000 },
        { id: 'isat-4', name: 'Freedom Max', quota: '70 GB', validity: '30 hari', price: 155000 },
      ],
    },
    {
      id: 'tri',
      name: 'Tri',
      logo: logo('tri'),
      prefixes: prefixRange(895, 899),
      packages: [
        { id: 'tri-1', name: 'Happy Mini', quota: '5 GB', validity: '7 hari', price: 20000 },
        { id: 'tri-2', name: 'Happy Bulanan', quota: '20 GB', validity: '30 hari', price: 50000 },
        { id: 'tri-3', name: 'Happy Plus', quota: '40 GB', validity: '30 hari', price: 80000 },
        { id: 'tri-4', name: 'Happy Extra', quota: '80 GB', validity: '30 hari', price: 120000 },
      ],
    },
    {
      id: 'smartfren',
      name: 'Smartfren',
      logo: logo('smartfren'),
      prefixes: prefixRange(881, 889),
      packages: [
        { id: 'sf-1', name: 'Unlimited Nonstop Mini', quota: '10 GB', validity: '7 hari', price: 30000 },
        { id: 'sf-2', name: 'Unlimited Nonstop', quota: '30 GB', validity: '30 hari', price: 75000 },
        { id: 'sf-3', name: 'Unlimited Nonstop Plus', quota: '50 GB', validity: '30 hari', price: 105000 },
        { id: 'sf-4', name: 'Unlimited Nonstop Max', quota: '100 GB', validity: '30 hari', price: 165000 },
      ],
    },
    {
      id: 'axis',
      name: 'Axis',
      logo: logo('axis'),
      prefixes: prefixRange(831, 838),
      packages: [
        { id: 'axis-1', name: 'Bronet Mini', quota: '3 GB', validity: '7 hari', price: 15000 },
        { id: 'axis-2', name: 'Bronet 24 Jam', quota: '12 GB', validity: '30 hari', price: 45000 },
        { id: 'axis-3', name: 'Bronet Plus', quota: '25 GB', validity: '30 hari', price: 70000 },
        { id: 'axis-4', name: 'Bronet Extra', quota: '45 GB', validity: '30 hari', price: 99000 },
      ],
    },
  ];

  /** Nominal pulsa yang tersedia sebagai tombol cepat (selain nominal custom) */
  const pulsaNominals = [10000, 25000, 50000, 100000, 200000];

  const getById = (id) => list.find((p) => p.id === id) || null;

  /**
   * Deteksi provider dari 4 digit pertama nomor HP.
   * Mengembalikan objek provider, atau null jika belum 4 digit / prefix tidak dikenal.
   */
  function detect(phone) {
    const prefix = String(phone || '').replace(/\D/g, '').slice(0, 4);
    if (prefix.length < 4) return null;
    return list.find((p) => p.prefixes.includes(prefix)) || null;
  }

  BK.data.providers = { list, pulsaNominals, getById, detect };
})(window.BK);