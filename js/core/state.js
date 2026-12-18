/* core/state.js - state global aplikasi, otomatis disimpan ke localStorage */
(function (BK) {
  'use strict';

  const { storage } = BK.utils;
  const { events } = BK.core;

  // Nama key localStorage untuk tiap bagian state
  const KEYS = {
    user: 'bk_user',
    balance: 'bk_balance',
    transactions: 'bk_transactions',
    paidBills: 'bk_paid_bills',
    sppPaid: 'bk_spp_paid',
    theme: 'bk_theme',
  };

  // Nilai awal (dipakai saat pertama kali buka atau setelah reset)
  const defaults = () => ({
    user: { name: 'Fatwa Fadhil Ramadhani', nim: '231011401061', prodi: 'Teknik Informatika' },
    balance: 2500000,
    transactions: [],
    paidBills: {},
    sppPaid: {},
    theme: null,
  });

  let data = defaults();

  /** Muat state dari localStorage; yang belum ada memakai nilai awal */
  function init() {
    const base = defaults();
    Object.keys(KEYS).forEach((k) => { data[k] = storage.get(KEYS[k], base[k]); });
  }

  const get = (key) => data[key];

  /** Ubah satu bagian state, simpan, lalu beri tahu modul lain */
  function set(key, value) {
    data[key] = value;
    storage.set(KEYS[key], value);
    events.emit('state:change', { key, value });
  }

  /** Tambah transaksi baru di urutan paling atas */
  function addTransaction(trx) {
    set('transactions', [trx, ...data.transactions]);
  }

  /** Hapus semua data aplikasi dan kembali ke nilai awal */
  function reset() {
    storage.clearAll();
    data = defaults();
    events.emit('state:reset');
  }

  BK.core.state = { init, get, set, addTransaction, reset };
})(window.BK);
