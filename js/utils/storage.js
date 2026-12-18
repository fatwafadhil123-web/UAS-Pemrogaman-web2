/* utils/storage.js - pembungkus localStorage (JSON + try/catch). Semua key diawali "bk_" */
(function (BK) {
  'use strict';

  function get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (err) {
      console.warn('[storage] gagal membaca', key, err);
      return fallback;
    }
  }

  function set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.warn('[storage] gagal menyimpan', key, err);
      return false;
    }
  }

  function remove(key) {
    try { localStorage.removeItem(key); } catch (err) { /* abaikan */ }
  }

  /** Hapus semua data aplikasi (key berawalan "bk_") */
  function clearAll() {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith('bk_')).forEach((k) => localStorage.removeItem(k));
    } catch (err) { /* abaikan */ }
  }

  BK.utils.storage = { get, set, remove, clearAll };
})(window.BK);
