/* utils/validators.js - aturan validasi input + helper menampilkan pesan error di bawah field.
   Semua validator mengembalikan { valid: boolean, message: string, value: string }.
   "value" adalah nilai yang sudah dibersihkan (mis. spasi dihapus). */
(function (BK) {
  'use strict';

  const ok = (value) => ({ valid: true, message: '', value });
  const fail = (message, value = '') => ({ valid: false, message, value });

  /** Buang spasi dan tanda hubung (untuk nomor yang sering ditulis "0812-3456-789") */
  const clean = (v) => String(v ?? '').replace(/[\s-]/g, '');
  const isDigits = (v) => /^\d+$/.test(v);

  /** Nomor pelanggan: angka 8-12 digit. Kategori seminar boleh alfanumerik (mis. SEM-2026-A01) */
  function customerNumber(raw, category) {
    if (category === 'seminar') {
      const v = String(raw ?? '').trim().toUpperCase();
      if (!v) return fail('Kode seminar wajib diisi.');
      if (!/^[A-Z0-9-]+$/.test(v)) return fail('Kode seminar hanya boleh huruf, angka, dan tanda hubung.', v);
      if (v.length < 8 || v.length > 16) return fail('Kode seminar harus 8-16 karakter.', v);
      return ok(v);
    }
    const v = clean(raw);
    if (!v) return fail('Nomor pelanggan wajib diisi.');
    if (!isDigits(v)) return fail('Nomor pelanggan hanya boleh berisi angka.', v);
    if (v.length < 8) return fail(`Nomor pelanggan kurang ${8 - v.length} digit (minimal 8 digit).`, v);
    if (v.length > 12) return fail('Nomor pelanggan maksimal 12 digit.', v);
    return ok(v);
  }

  /** NIM: tepat 12 digit angka */
  function nim(raw) {
    const v = clean(raw);
    if (!v) return fail('NIM wajib diisi.');
    if (!isDigits(v)) return fail('NIM hanya boleh berisi angka.', v);
    if (v.length !== 12) return fail(`NIM harus 12 digit (sekarang ${v.length} digit).`, v);
    return ok(v);
  }

  /** Nomor HP: 10-13 digit, diawali 08 */
  function phone(raw) {
    const v = clean(raw);
    if (!v) return fail('Nomor HP wajib diisi.');
    if (!isDigits(v)) return fail('Nomor HP hanya boleh berisi angka.', v);
    if (!v.startsWith('08')) return fail('Nomor HP harus diawali 08.', v);
    if (v.length < 10) return fail('Nomor HP minimal 10 digit.', v);
    if (v.length > 13) return fail('Nomor HP maksimal 13 digit.', v);
    return ok(v);
  }

  /** Kode tagihan SPP: tepat 15 digit angka */
  function billCode(raw) {
    const v = clean(raw);
    if (!v) return fail('Kode tagihan wajib diisi.');
    if (!isDigits(v)) return fail('Kode tagihan hanya boleh berisi angka.', v);
    if (v.length !== 15) return fail(`Kode tagihan harus 15 digit (sekarang ${v.length} digit).`, v);
    return ok(v);
  }

  /** Nominal pulsa custom: min Rp5.000, maks Rp1.000.000, kelipatan Rp1.000 */
  const PULSA_MIN = 5000;
  const PULSA_MAX = 1000000;
  const PULSA_STEP = 1000;
  function pulsaAmount(raw) {
    const v = String(raw ?? '').replace(/[.\s]/g, '').replace(/^rp/i, '');
    if (!v) return fail('Nominal wajib diisi.');
    if (!isDigits(v)) return fail('Nominal hanya boleh berisi angka.', v);
    const n = Number(v);
    if (n < PULSA_MIN) return fail('Nominal minimal Rp5.000.', v);
    if (n > PULSA_MAX) return fail('Nominal maksimal Rp1.000.000.', v);
    if (n % PULSA_STEP !== 0) return fail('Nominal harus kelipatan Rp1.000.', v);
    return ok(v);
  }

  /** Nominal top-up saldo simulasi (Profil): min Rp10.000, maks Rp10.000.000 */
  function topupBalance(raw) {
    const v = String(raw ?? '').replace(/[.\s]/g, '').replace(/^rp/i, '');
    if (!v) return fail('Nominal wajib diisi.');
    if (!isDigits(v)) return fail('Nominal hanya boleh berisi angka.', v);
    const n = Number(v);
    if (n < 10000) return fail('Top-up minimal Rp10.000.');
    if (n > 10000000) return fail('Top-up maksimal Rp10.000.000.');
    return ok(v);
  }

  /** Nama untuk login pura-pura: 3-60 karakter, huruf/spasi/titik/apostrof */
  function personName(raw) {
    const v = String(raw ?? '').trim().replace(/\s+/g, ' ');
    if (!v) return fail('Nama wajib diisi.');
    if (v.length < 3) return fail('Nama minimal 3 karakter.', v);
    if (v.length > 60) return fail('Nama maksimal 60 karakter.', v);
    if (!/^[\p{L}\s.'-]+$/u.test(v)) return fail('Nama hanya boleh berisi huruf.', v);
    return ok(v);
  }

  /* ---------- Helper tampilan: pesan error di bawah field ---------- */

  /** Cari elemen .field-error milik sebuah input (di dalam .form-group yang sama) */
  const errorEl = (input) => {
    const group = input.closest('.form-group');
    return group ? group.querySelector('.field-error') : null;
  };

  /** Tampilkan hasil validasi pada input: kelas is-invalid/is-valid + teks error + aria-invalid */
  function showResult(input, result) {
    const err = errorEl(input);
    input.classList.toggle('is-invalid', !result.valid);
    input.classList.toggle('is-valid', result.valid);
    input.setAttribute('aria-invalid', String(!result.valid));
    if (err) err.textContent = result.message;
    return result.valid;
  }

  /** Hapus status validasi (mis. saat field dikosongkan atau form direset) */
  function clearResult(input) {
    const err = errorEl(input);
    input.classList.remove('is-invalid', 'is-valid');
    input.removeAttribute('aria-invalid');
    if (err) err.textContent = '';
  }

  /** Validasi real-time: cek saat mengetik (hanya jika sudah ada isi) dan saat blur.
      Mengembalikan fungsi check() untuk dipakai juga saat submit. */
  function bindField(input, validator, { onChange } = {}) {
    const check = () => {
      const result = validator(input.value);
      showResult(input, result);
      return result;
    };
    input.addEventListener('input', () => {
      if (!input.value.trim()) clearResult(input);
      else {
        const result = check();
        if (onChange) onChange(result);
      }
    });
    input.addEventListener('blur', () => { if (input.value.trim()) check(); });
    return check;
  }

  BK.utils.validators = {
    customerNumber, nim, phone, billCode, pulsaAmount, topupBalance, personName,
    showResult, clearResult, bindField,
    limits: { PULSA_MIN, PULSA_MAX, PULSA_STEP },
  };
})(window.BK);