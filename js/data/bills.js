/* data/bills.js - data tagihan dummy: PLN, PDAM, Internet, dan Seminar.
   Dipakai oleh views/bills.js. Nomor pelanggan = key objek.
   Status tagihan yang sudah dibayar lewat aplikasi dicatat di state.paidBills (key = billId). */
(function (BK) {
  'use strict';

  // Kategori yang tampil sebagai tab di halaman Bayar Tagihan
  const categories = [
    { id: 'pln', label: 'Listrik PLN', icon: 'fa-bolt', numberLabel: 'Nomor pelanggan', placeholder: 'Contoh: 532100123456', hint: '12 digit angka sesuai ID pelanggan PLN' },
    { id: 'pdam', label: 'Air PDAM', icon: 'fa-droplet', numberLabel: 'Nomor pelanggan', placeholder: 'Contoh: 4410023001', hint: '8-12 digit angka sesuai nomor sambungan PDAM' },
    { id: 'internet', label: 'Internet', icon: 'fa-wifi', numberLabel: 'ID pelanggan', placeholder: 'Contoh: 120345678901', hint: '10-12 digit angka sesuai ID pelanggan internet' },
    { id: 'seminar', label: 'Seminar', icon: 'fa-chalkboard-user', numberLabel: 'Kode pendaftaran', placeholder: 'Contoh: SEM-2026-A01', hint: '8-16 karakter huruf, angka, dan tanda hubung' },
  ];

  // Data tagihan. status: 'lunas' hanya untuk tagihan yang sejak awal sudah lunas (uji kasus "bayar yang sudah lunas")
  const data = {
    pln: {
      '532100123456': { name: 'Budi Santoso', address: 'Jl. Melati No. 12, Pamulang, Tangerang Selatan', service: 'Listrik Pascabayar 1.300 VA', period: 'November 2026', amount: 245000, penalty: 0, dueDate: '2026-12-20' },
      '532100234567': { name: 'Siti Rahmawati', address: 'Jl. Kenanga Blok C3 No. 7, Sawangan, Depok', service: 'Listrik Pascabayar 2.200 VA', period: 'November 2026', amount: 412500, penalty: 0, dueDate: '2026-12-20' },
      '532100345678': { name: 'Ahmad Fauzi', address: 'Jl. Raya Serpong No. 45, Serpong, Tangerang Selatan', service: 'Listrik Pascabayar 1.300 VA', period: 'Oktober 2026', amount: 378000, penalty: 15000, dueDate: '2026-11-20' },
      '532100456789': { name: 'Dewi Lestari', address: 'Perum Griya Asri Blok B2 No. 9, Ciputat', service: 'Listrik Pascabayar 900 VA', period: 'November 2026', amount: 189000, penalty: 0, dueDate: '2026-12-20' },
      '532100567890': { name: 'Rizky Pratama', address: 'Jl. Cempaka No. 3, Bintaro, Tangerang Selatan', service: 'Listrik Pascabayar 3.500 VA', period: 'November 2026', amount: 521000, penalty: 0, dueDate: '2026-12-20', status: 'lunas' },
    },
    pdam: {
      '4410023001': { name: 'Hendra Wijaya', address: 'Jl. Merpati No. 21, Pamulang, Tangerang Selatan', service: 'PDAM Tirta Kerta Raharja - Rumah Tangga', period: 'November 2026', amount: 86500, penalty: 0, dueDate: '2026-12-15' },
      '4410023002': { name: 'Lina Marlina', address: 'Jl. Anggrek No. 8, Ciputat', service: 'PDAM Tirta Kerta Raharja - Rumah Tangga', period: 'Oktober 2026', amount: 124000, penalty: 10000, dueDate: '2026-11-15' },
      '4410023003': { name: 'Joko Susilo', address: 'Jl. Pinang Raya No. 30, Pondok Cabe', service: 'PDAM Tirta Kerta Raharja - Niaga Kecil', period: 'November 2026', amount: 215000, penalty: 0, dueDate: '2026-12-15' },
    },
    internet: {
      '120345678901': { name: 'Andi Kurniawan', address: 'Jl. Flamboyan No. 5, Pamulang', service: 'IndiHome Paket 20 Mbps', period: 'Desember 2026', amount: 335000, penalty: 0, dueDate: '2026-12-25' },
      '230456789012': { name: 'Maya Putri', address: 'Apartemen Green Lake View Tower B, Ciputat', service: 'Biznet Home 30 Mbps', period: 'Desember 2026', amount: 399000, penalty: 0, dueDate: '2026-12-28' },
      '340567890123': { name: 'Bagas Nugroho', address: 'Jl. Mawar No. 17, Reni Jaya, Pamulang', service: 'First Media 50 Mbps', period: 'November 2026', amount: 450000, penalty: 25000, dueDate: '2026-12-05' },
    },
    seminar: {
      'SEM-2026-A01': { name: 'Fatwa Fadhil Ramadhani', address: 'Seminar Nasional Teknologi Web Modern', service: 'Tiket Seminar Reguler', period: '17 Januari 2027', amount: 75000, penalty: 0, dueDate: '2027-01-10' },
      'SEM-2026-B07': { name: 'Nadia Safitri', address: 'Workshop UI/UX untuk Pemula', service: 'Tiket Workshop', period: '24 Januari 2027', amount: 150000, penalty: 0, dueDate: '2027-01-17' },
      'SEM-2026-C15': { name: 'Raka Adiputra', address: 'Seminar Keamanan Siber 2027', service: 'Tiket Seminar VIP', period: '7 Februari 2027', amount: 250000, penalty: 0, dueDate: '2027-01-31' },
    },
  };

  // Tambahkan daftar nomor contoh ke tiap kategori (dipakai sebagai chip "Coba:")
  categories.forEach((c) => { c.examples = Object.keys(data[c.id]); });

  /** Cari tagihan dari kategori + nomor pelanggan. Tidak ketemu -> null */
  function find(category, number) {
    const key = String(number ?? '').trim();
    const rec = data[category] && data[category][key];
    if (!rec) return null;
    return Object.assign({}, rec, { category, number: key, billId: `${category}-${key}` });
  }

  /** Total yang harus dibayar = tagihan pokok + denda */
  const total = (bill) => (Number(bill.amount) || 0) + (Number(bill.penalty) || 0);

  /** Sudah lunas? (dari data awal atau sudah dibayar lewat aplikasi) */
  const isPaid = (bill, paidBills = {}) => bill.status === 'lunas' || Boolean(paidBills[bill.billId]);

  BK.data.bills = { categories, data, find, total, isPaid };
})(window.BK);