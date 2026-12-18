/* components/spinner.js - overlay loading layar penuh, spinner inline, dan skeleton.
   Pakai: spinner.show('Memproses pembayaran...') lalu spinner.hide() */
(function (BK) {
  'use strict';

  const { $, esc } = BK.utils.dom;
  let depth = 0; // jumlah permintaan show() yang belum di-hide()

  function show(text = 'Memproses...') {
    depth += 1;
    $('#loading-text').textContent = text;
    $('#loading-overlay').hidden = false;
  }

  function hide() {
    depth = Math.max(0, depth - 1);
    if (depth === 0) $('#loading-overlay').hidden = true;
  }

  /** HTML spinner inline untuk di dalam card/tombol */
  const inline = (text = 'Memuat...') =>
    `<div class="inline-loading" role="status"><span class="spinner" aria-hidden="true"></span><span>${esc(text)}</span></div>`;

  /** HTML skeleton (garis abu-abu berkilau) sebagai placeholder saat memuat data */
  const skeleton = (lines = 3) =>
    '<div aria-hidden="true"><span class="skeleton skeleton--title"></span>' + '<span class="skeleton"></span>'.repeat(lines) + '</div>';

  BK.components.spinner = { show, hide, inline, skeleton };
})(window.BK);
