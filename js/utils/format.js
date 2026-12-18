/* utils/format.js - format rupiah, tanggal, dan teks */
(function (BK) {
  'use strict';

  const rupiah = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');

  const tanggal = (d) =>
    new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

  const tanggalJam = (d) =>
    new Date(d).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(/\./g, ':');

  /** Inisial dari nama, maksimal 2 huruf. "Fatwa Fadhil Ramadhani" -> "FF" */
  const initials = (name) =>
    String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  BK.utils.format = { rupiah, tanggal, tanggalJam, initials };
})(window.BK);
