/* data/payments.js - data metode pembayaran: VA (bank), QRIS, dan teller/kasir. Semua hanya simulasi */
(function (BK) {
  'use strict';

  // Tiga metode pembayaran beserta biaya admin
  const methods = [
    { id: 'va', name: 'Virtual Account', description: 'Transfer lewat ATM atau m-banking', icon: 'fa-building-columns', adminFee: 2500 },
    { id: 'qris', name: 'QRIS', description: 'Scan QR dari e-wallet atau m-banking', icon: 'fa-qrcode', adminFee: 0 },
    { id: 'teller', name: 'Teller / Kasir', description: 'Bayar langsung di kantor layanan', icon: 'fa-store', adminFee: 5000 },
  ];

  // Bank untuk Virtual Account. Nomor VA = vaPrefix + 12 digit (prefix hanya contoh, bukan prefix asli)
  const banks = [
    {
      id: 'bca',
      name: 'BCA',
      vaPrefix: '39358',
      steps: {
        ATM: [
          'Masukkan kartu ATM dan PIN BCA.',
          'Pilih menu Transaksi Lainnya > Transfer > ke Rekening BCA Virtual Account.',
          'Masukkan nomor Virtual Account di atas, lalu tekan Benar.',
          'Periksa nominal dan nama tujuan, lalu konfirmasi pembayaran.',
        ],
        'M-Banking': [
          'Buka aplikasi m-banking BCA dan login.',
          'Pilih m-Transfer > BCA Virtual Account.',
          'Masukkan nomor Virtual Account, lalu tekan Send.',
          'Periksa detail pembayaran, masukkan PIN m-BCA untuk menyelesaikan.',
        ],
      },
    },
    {
      id: 'bni',
      name: 'BNI',
      vaPrefix: '8808',
      steps: {
        ATM: [
          'Masukkan kartu ATM dan PIN BNI.',
          'Pilih Menu Lain > Transfer > Rekening Tabungan > Virtual Account Billing.',
          'Masukkan nomor Virtual Account dan nominal pembayaran.',
          'Konfirmasi transaksi, simpan bukti transfer.',
        ],
        'M-Banking': [
          'Buka aplikasi BNI Mobile Banking dan login.',
          'Pilih Transfer > Virtual Account Billing.',
          'Masukkan nomor Virtual Account, lalu lanjutkan.',
          'Periksa rincian dan masukkan password transaksi.',
        ],
      },
    },
    {
      id: 'mandiri',
      name: 'Mandiri',
      vaPrefix: '88908',
      steps: {
        ATM: [
          'Masukkan kartu ATM dan PIN Mandiri.',
          'Pilih Bayar/Beli > Lainnya > Multipayment.',
          'Masukkan kode perusahaan, lalu nomor Virtual Account.',
          'Periksa tagihan yang tampil, lalu konfirmasi pembayaran.',
        ],
        'M-Banking': [
          'Buka aplikasi Livin\' by Mandiri dan login.',
          'Pilih Bayar > Multipayment.',
          'Cari penyedia layanan, lalu masukkan nomor Virtual Account.',
          'Periksa nominal dan masukkan PIN untuk menyelesaikan.',
        ],
      },
    },
    {
      id: 'bri',
      name: 'BRI',
      vaPrefix: '26215',
      steps: {
        ATM: [
          'Masukkan kartu ATM dan PIN BRI.',
          'Pilih Transaksi Lain > Pembayaran > Lainnya > BRIVA.',
          'Masukkan nomor Virtual Account, lalu tekan Benar.',
          'Periksa data pembayaran, lalu konfirmasi.',
        ],
        'M-Banking': [
          'Buka aplikasi BRImo dan login.',
          'Pilih menu BRIVA.',
          'Masukkan nomor Virtual Account dan nominal pembayaran.',
          'Periksa rincian, lalu masukkan PIN untuk menyelesaikan.',
        ],
      },
    },
  ];

  // Durasi kode QRIS sebelum kedaluwarsa: 5 menit
  const qrisDurationMs = 5 * 60 * 1000;

  // Lokasi kantor layanan fiktif untuk pembayaran di teller/kasir
  const tellerLocations = [
    { id: 'loc-1', name: 'Kantor Layanan Pamulang', address: 'Jl. Raya Pamulang No. 12, Tangerang Selatan', hours: 'Senin-Jumat 08.00-16.00' },
    { id: 'loc-2', name: 'Kantor Layanan Depok', address: 'Jl. Margonda Raya No. 45, Depok', hours: 'Senin-Sabtu 08.00-17.00' },
    { id: 'loc-3', name: 'Kantor Layanan Jakarta Selatan', address: 'Jl. Fatmawati Raya No. 8, Jakarta Selatan', hours: 'Senin-Jumat 09.00-16.00' },
  ];

  const getMethod = (id) => methods.find((m) => m.id === id) || null;
  const getBank = (id) => banks.find((b) => b.id === id) || null;

  /** Biaya admin per metode; 0 jika metode tidak dikenal */
  const adminFee = (methodId) => (getMethod(methodId) ? getMethod(methodId).adminFee : 0);

  BK.data.payments = { methods, banks, qrisDurationMs, tellerLocations, getMethod, getBank, adminFee };
})(window.BK);