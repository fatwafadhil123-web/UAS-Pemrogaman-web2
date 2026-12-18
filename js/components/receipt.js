/* components/receipt.js - struk transaksi: tampil di modal, cetak (window.print + print.css), dan unduh PDF (jsPDF).

   Cara pakai:
     BK.components.receipt.show(trx, { success: true });  // setelah bayar (ada banner "Pembayaran Berhasil")
     BK.components.receipt.show(trx);                     // dari Riwayat (struk saja)

   Bentuk trx.details yang dibaca struk (semuanya opsional):
     rows:      [{ label, value }]   baris detail (mis. nama, periode, nomor tujuan)
     breakdown: [{ label, amount }]  rincian biaya sebelum biaya admin. Bila kosong: "Jumlah tagihan" = trx.amount
     reference: string               nomor VA / ref QRIS / kode kasir */
(function (BK) {
  'use strict';

  const { esc } = BK.utils.dom;
  const { rupiah, tanggalJam } = BK.utils.format;

  // Label & ikon kategori transaksi (dipakai juga oleh Beranda dan Riwayat)
  const CATEGORIES = {
    pln: { label: 'Listrik PLN', icon: 'fa-bolt' },
    pdam: { label: 'Air PDAM', icon: 'fa-droplet' },
    internet: { label: 'Internet', icon: 'fa-wifi' },
    seminar: { label: 'Seminar', icon: 'fa-chalkboard-user' },
    spp: { label: 'Biaya Kuliah / SPP', icon: 'fa-graduation-cap' },
    pulsa: { label: 'Pulsa & Paket Data', icon: 'fa-mobile-screen-button' },
  };
  const categoryLabel = (id) => (CATEGORIES[id] ? CATEGORIES[id].label : String(id || '-'));
  const categoryIcon = (id) => (CATEGORIES[id] ? CATEGORIES[id].icon : 'fa-receipt');

  const FOOTER = 'Struk ini dibuat oleh BayarKita sebagai simulasi. Tidak ada uang sungguhan yang berpindah.';

  /** Susun data struk menjadi bentuk siap tampil (dipakai oleh HTML dan PDF supaya isinya selalu sama) */
  function model(trx) {
    const pm = BK.components.paymentMethod;
    const d = trx.details || {};
    const breakdown = Array.isArray(d.breakdown) && d.breakdown.length ? d.breakdown : [{ label: 'Jumlah tagihan', amount: trx.amount }];

    const info = [
      ['Tanggal', tanggalJam(trx.createdAt)],
      ['Kategori', categoryLabel(trx.category)],
      ['Metode', pm.label(trx)],
    ];
    if (d.reference) info.push([pm.refLabel(trx.method), d.reference]);

    const fees = breakdown.map((b) => [b.label, rupiah(b.amount)]);
    fees.push(['Biaya admin', trx.adminFee ? rupiah(trx.adminFee) : 'Gratis']);

    return {
      id: trx.id,
      description: trx.description,
      info,
      detail: (Array.isArray(d.rows) ? d.rows : []).map((r) => [r.label, String(r.value ?? '-')]),
      fees,
      total: rupiah(trx.total),
      status: String(trx.status || 'lunas').toUpperCase(),
    };
  }

  const rowsHtml = (rows) =>
    `<dl class="receipt__rows">${rows.map(([k, v]) => `<div class="receipt__row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;

  /** HTML struk (elemen .receipt) */
  function html(trx) {
    const m = model(trx);
    return `
      <article class="receipt" aria-label="Struk pembayaran ${esc(m.id)}">
        <header class="receipt__head">
          <div class="receipt__logo"><img src="assets/img/logo.svg" alt="">BayarKita</div>
          <p class="receipt__sub">Bukti pembayaran (simulasi)</p>
          <p class="receipt__id">${esc(m.id)}</p>
        </header>
        ${rowsHtml(m.info)}
        ${m.detail.length ? `<p class="receipt__section">DETAIL</p>${rowsHtml(m.detail)}` : ''}
        <p class="receipt__section">RINCIAN BIAYA</p>
        ${rowsHtml(m.fees)}
        <div class="receipt__total"><span>Total</span><span>${esc(m.total)}</span></div>
        <span class="receipt__status">${esc(m.status)}</span>
        <p class="receipt__foot">${esc(FOOTER)}</p>
      </article>`;
  }

  /** Banner sukses di atas struk (tidak ikut tercetak, lihat print.css) */
  function successBanner(trx) {
    return `
      <div class="success-state">
        <div class="success-state__icon"><i class="fa-solid fa-check" aria-hidden="true"></i></div>
        <h3>Pembayaran Berhasil</h3>
        <p>Terima kasih, transaksimu sudah tercatat.</p>
        <p class="success-state__amount">${esc(rupiah(trx.total))}</p>
      </div>`;
  }

  /** Cetak struk. print.css memastikan hanya .receipt di dalam modal yang tercetak */
  function print() {
    window.print();
  }

  /* ---------- PDF (jsPDF) ---------- */

  /** Gambar struk ke dokumen jsPDF; mengembalikan posisi y akhir (untuk menghitung tinggi kertas) */
  function drawPdf(doc, m, W, M) {
    const inner = W - 2 * M;
    const GRAY = [107, 124, 133];
    const DARK = [27, 43, 52];
    const PRIMARY = [15, 157, 138];
    const GREEN = [47, 166, 106];
    const lh = (size) => size * 0.3528 * 1.15; // tinggi baris (mm) dari ukuran font (pt)
    let y = M;

    const center = (text, size, bold, color) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      doc.setTextColor(...color);
      doc.text(text, W / 2, y + lh(size) * 0.8, { align: 'center' });
      y += lh(size) + 1;
    };

    const line = () => {
      doc.setDrawColor(190, 200, 205);
      doc.setLineWidth(0.3);
      doc.setLineDashPattern([1.2, 1], 0);
      doc.line(M, y, W - M, y);
      doc.setLineDashPattern([], 0);
      y += 3;
    };

    const section = (text) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...GRAY);
      doc.text(text, M, y + 2);
      y += 4.5;
    };

    const row = (label, value) => {
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...GRAY);
      const left = doc.splitTextToSize(label, inner * 0.4);
      doc.text(left, M, y + 2.4);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...DARK);
      const right = doc.splitTextToSize(String(value), inner * 0.56);
      doc.text(right, W - M, y + 2.4, { align: 'right' });
      y += Math.max(left.length, right.length) * lh(8.5) + 1;
    };

    center('BayarKita', 15, true, PRIMARY);
    center('Bukti pembayaran (simulasi)', 8, false, GRAY);
    center(m.id, 9, true, DARK);
    y += 1;
    line();

    m.info.forEach(([k, v]) => row(k, v));
    if (m.detail.length) {
      line();
      section('DETAIL');
      m.detail.forEach(([k, v]) => row(k, v));
    }
    line();
    section('RINCIAN BIAYA');
    m.fees.forEach(([k, v]) => row(k, v));
    line();

    // Total
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...DARK);
    doc.text('Total', M, y + 3);
    doc.setFontSize(13);
    doc.text(m.total, W - M, y + 3.2, { align: 'right' });
    y += 9;

    // Stempel status
    doc.setDrawColor(...GREEN);
    doc.setLineWidth(0.6);
    doc.roundedRect(W / 2 - 16, y, 32, 9, 2, 2);
    doc.setTextColor(...GREEN);
    doc.setFontSize(12);
    doc.text(m.status, W / 2, y + 6.2, { align: 'center' });
    y += 14;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...GRAY);
    const foot = doc.splitTextToSize(FOOTER, inner);
    doc.text(foot, W / 2, y, { align: 'center' });
    y += foot.length * lh(7);

    return y + M;
  }

  /** Unduh struk sebagai PDF. Mengembalikan true bila berhasil */
  function downloadPdf(trx) {
    const lib = window.jspdf;
    if (!lib || !lib.jsPDF) {
      BK.components.toast.error('Library PDF belum termuat. Periksa koneksi internet lalu coba lagi.');
      return false;
    }
    try {
      const m = model(trx);
      const W = 80; // lebar kertas struk (mm)
      const M = 6; // margin (mm)
      // Gambar sekali di dokumen percobaan untuk mengukur tinggi, lalu gambar lagi di dokumen asli
      const height = drawPdf(new lib.jsPDF({ unit: 'mm', format: [W, 500] }), m, W, M);
      const doc = new lib.jsPDF({ unit: 'mm', format: [W, Math.max(height, 90)] });
      drawPdf(doc, m, W, M);
      doc.save(`Struk-${trx.id}.pdf`);
      BK.components.toast.success('Struk PDF berhasil diunduh.');
      return true;
    } catch (err) {
      console.error('[receipt] gagal membuat PDF', err);
      BK.components.toast.error('Gagal membuat PDF struk.');
      return false;
    }
  }

  /** Tampilkan struk di modal. Opsi: { success: boolean, onClose: fn } */
  function show(trx, { success = false, onClose = null } = {}) {
    const m = BK.components.modal.open({
      title: success ? 'Struk Pembayaran' : 'Detail Transaksi',
      size: 'md',
      onClose,
      body: (success ? successBanner(trx) : '') + html(trx),
      footer: `
        <button type="button" class="btn btn-ghost" data-close>Tutup</button>
        <button type="button" class="btn btn-outline" data-action="pdf"><i class="fa-solid fa-file-pdf" aria-hidden="true"></i> Unduh PDF</button>
        <button type="button" class="btn btn-primary" data-action="print"><i class="fa-solid fa-print" aria-hidden="true"></i> Cetak</button>`,
    });
    m.el.querySelector('[data-action="pdf"]').addEventListener('click', () => downloadPdf(trx));
    m.el.querySelector('[data-action="print"]').addEventListener('click', print);
    return m;
  }

  BK.components.receipt = { show, html, print, downloadPdf, categoryLabel, categoryIcon, CATEGORIES };
})(window.BK);