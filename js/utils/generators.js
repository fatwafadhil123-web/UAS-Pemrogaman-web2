/* utils/generators.js - pembuat ID transaksi, nomor VA, kode kasir, dan payload QRIS (semuanya simulasi) */
(function (BK) {
  'use strict';

  // Huruf & angka tanpa karakter yang mudah tertukar (0/O, 1/I)
  const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  /** Angka acak 0..max-1. Memakai crypto bila tersedia, kalau tidak Math.random */
  function randomIndex(max) {
    if (window.crypto && window.crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return buf[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  /** String acak dengan panjang n dari kumpulan karakter tertentu */
  function randomString(n, chars = CHARSET) {
    let out = '';
    for (let i = 0; i < n; i += 1) out += chars[randomIndex(chars.length)];
    return out;
  }

  /** n digit angka acak (boleh diawali 0) */
  const digits = (n) => randomString(n, '0123456789');

  /** Nomor VA unik: prefix bank + 12 digit. Contoh: vaNumber('39108') -> "39108482915037264" */
  const vaNumber = (prefix) => String(prefix) + digits(12);

  /** Kode pembayaran kasir 8 karakter. Contoh: "K7P2XM9D" */
  const paymentCode = () => randomString(8);

  const pad = (n) => String(n).padStart(2, '0');

  /** ID transaksi. Format: BK-YYYYMMDD-XXXXXX. Bila daftar ID lama diberikan, dijamin tidak kembar. */
  function transactionId(existingIds = []) {
    const d = new Date();
    const date = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    let id;
    do { id = `BK-${date}-${randomString(6)}`; } while (existingIds.includes(id));
    return id;
  }

  /** Teks yang dimasukkan ke QR code simulasi. Bukan format QRIS asli. */
  function qrisPayload({ amount, reference }) {
    return ['BAYARKITA', 'QRIS-SIMULASI', reference || randomString(10), Math.round(amount), Date.now()].join('|');
  }

  /** Waktu sekarang dalam format ISO (untuk field createdAt transaksi) */
  const nowISO = () => new Date().toISOString();

  BK.utils.generators = { randomString, digits, vaNumber, paymentCode, transactionId, qrisPayload, nowISO };
})(window.BK);