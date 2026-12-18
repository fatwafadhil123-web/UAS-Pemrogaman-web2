/* data/faq.js - pertanyaan umum (FAQ) dan info kontak simulasi untuk halaman Bantuan */
(function (BK) {
  'use strict';

  const items = [
    {
      q: 'Apakah BayarKita memproses pembayaran sungguhan?',
      a: 'Tidak. BayarKita adalah aplikasi simulasi untuk keperluan tugas kuliah. Semua transaksi hanya tersimpan di browser kamu dan tidak ada uang yang berpindah.',
    },
    {
      q: 'Bagaimana cara membayar tagihan listrik, PDAM, internet, atau seminar?',
      a: 'Buka menu Bayar Tagihan, pilih kategori, masukkan nomor pelanggan, lalu klik Cek Tagihan. Setelah detail tagihan muncul, pilih metode pembayaran dan klik Bayar Sekarang.',
    },
    {
      q: 'Kenapa saldo tidak berkurang setelah membayar?',
      a: 'Saldo di Beranda hanya tampilan simulasi. Pembayaran lewat Virtual Account, QRIS, dan Teller/Kasir tidak memotong saldo. Kamu bisa menambah saldo lewat menu Profil.',
    },
    {
      q: 'Apa bedanya tiga metode pembayaran?',
      a: 'Virtual Account memakai nomor VA unik per bank dengan biaya admin Rp2.500. QRIS cukup scan kode QR tanpa biaya admin. Teller/Kasir memakai kode pembayaran yang dibawa ke kantor layanan, dengan biaya admin Rp5.000.',
    },
    {
      q: 'Kode QRIS saya kedaluwarsa, apa yang harus dilakukan?',
      a: 'Kode QRIS berlaku 5 menit. Jika waktunya habis, klik tombol Buat Ulang untuk mendapatkan kode QR yang baru.',
    },
    {
      q: 'NIM saya tidak terdaftar saat membayar SPP. Kenapa?',
      a: 'Data SPP di aplikasi ini hanya berisi beberapa NIM contoh. Pastikan NIM terdiri dari 12 digit angka dan gunakan NIM yang tersedia untuk simulasi.',
    },
    {
      q: 'Bagaimana cara mencetak atau mengunduh struk?',
      a: 'Buka struk dari modal sukses setelah pembayaran, atau klik salah satu baris di halaman Riwayat. Lalu pilih Cetak untuk mencetak, atau Unduh PDF untuk menyimpannya.',
    },
    {
      q: 'Bagaimana cara menghapus riwayat atau mereset data aplikasi?',
      a: 'Hapus riwayat transaksi lewat tombol Hapus Riwayat di halaman Riwayat. Untuk mengembalikan semua data (saldo, user, tagihan lunas, tema) ke kondisi awal, gunakan tombol Reset di halaman Profil.',
    },
  ];

  // Info kontak fiktif (bukan layanan sungguhan)
  const contact = {
    email: 'bantuan@bayarkita.example',
    phone: '0800-1234-5678',
    whatsapp: '0812-0000-1234',
    hours: 'Senin-Jumat, 08.00-17.00 WIB',
    note: 'Info kontak ini hanya contoh untuk keperluan simulasi.',
  };

  BK.data.faq = { items, contact };
})(window.BK);