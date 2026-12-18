/* views/history.js - halaman Riwayat Transaksi: tabel + filter, grafik Chart.js, klik baris untuk struk, hapus riwayat. */
(function (BK) {
  'use strict';

  const { $, esc, delegate } = BK.utils.dom;
  const { rupiah, tanggalJam } = BK.utils.format;
  const { state } = BK.core;
  const { receipt, modal, toast, paymentMethod } = BK.components;
  const payments = BK.data.payments;

  // Warna cadangan jika variabel CSS --cat-* tidak ada
  const FALLBACK = { pln: '#F5A623', pdam: '#3B82F6', internet: '#8B5CF6', seminar: '#EC4899', spp: '#0F9D8A', pulsa: '#EF6C3E' };

  let page = null;
  let chart = null;
  let F = { q: '', cat: '', method: '', from: '', to: '' }; // filter aktif

  const catColor = (id) => getComputedStyle(document.documentElement).getPropertyValue(`--cat-${id}`).trim() || FALLBACK[id] || '#0F9D8A';
  const sum = (list) => list.reduce((t, x) => t + x.total, 0);

  /** Transaksi yang lolos semua filter */
  function filtered() {
    const q = F.q.trim().toLowerCase();
    return state.get('transactions').filter((t) => {
      if (F.cat && t.category !== F.cat) return false;
      if (F.method && t.method !== F.method) return false;
      const d = new Date(t.createdAt);
      if (F.from && d < new Date(`${F.from}T00:00:00`)) return false;
      if (F.to && d > new Date(`${F.to}T23:59:59`)) return false;
      if (q && !`${t.id} ${t.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  const statCard = (icon, label, value) => `
    <div class="card stat-card">
      <span class="stat-card__icon"><i class="fa-solid ${icon}" aria-hidden="true"></i></span>
      <p class="stat-card__label">${esc(label)}</p>
      <p class="stat-card__value">${esc(value)}</p>
    </div>`;

  function render() {
    F = { q: '', cat: '', method: '', from: '', to: '' };
    const cats = Object.entries(receipt.CATEGORIES);
    return `
      <div id="history-page">
        <div class="stat-row" id="h-stats"></div>
        <div class="history-layout">
          <section class="card" aria-labelledby="h-title">
            <div class="flex justify-between items-center flex-wrap gap-8 mb-16">
              <h3 class="section-title mb-0" id="h-title"><i class="fa-solid fa-table-list" aria-hidden="true"></i> Daftar transaksi</h3>
              <button type="button" class="btn btn-outline btn-sm" id="h-clear"><i class="fa-solid fa-trash-can" aria-hidden="true"></i> Hapus riwayat</button>
            </div>
            <div class="filter-bar">
              <div class="form-group"><label for="f-q">Cari</label><input class="input" id="f-q" type="search" placeholder="ID atau deskripsi" autocomplete="off"></div>
              <div class="form-group"><label for="f-cat">Kategori</label>
                <select class="select" id="f-cat"><option value="">Semua</option>${cats.map(([id, c]) => `<option value="${id}">${esc(c.label)}</option>`).join('')}</select></div>
              <div class="form-group"><label for="f-method">Metode</label>
                <select class="select" id="f-method"><option value="">Semua</option>${payments.methods.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('')}</select></div>
              <div class="form-group"><label for="f-from">Dari tanggal</label><input class="input" id="f-from" type="date"></div>
              <div class="form-group"><label for="f-to">Sampai tanggal</label><input class="input" id="f-to" type="date"></div>
              <button type="button" class="btn btn-ghost" id="f-reset">Reset</button>
            </div>
            <div id="h-table" aria-live="polite"></div>
          </section>
          <aside class="card chart-card" aria-labelledby="h-chart-title">
            <h3 class="card__title" id="h-chart-title">Pengeluaran per kategori</h3>
            <div id="h-chart"></div>
          </aside>
        </div>
      </div>`;
  }

  function tableHtml(list) {
    if (!state.get('transactions').length) {
      return `
        <div class="empty-state">
          <i class="fa-solid fa-receipt" aria-hidden="true"></i>
          <h3>Belum ada transaksi</h3>
          <p>Bayar tagihan atau isi pulsa dulu, nanti riwayatnya muncul di sini.</p>
          <a class="btn btn-primary btn-sm" href="#/tagihan">Bayar tagihan</a>
        </div>`;
    }
    if (!list.length) {
      return `
        <div class="empty-state">
          <i class="fa-solid fa-filter-circle-xmark" aria-hidden="true"></i>
          <h3>Tidak ada transaksi yang cocok</h3>
          <p>Ubah atau reset filter untuk melihat transaksi lain.</p>
        </div>`;
    }
    return `
      <div class="table-wrap">
        <table class="table table--history">
          <caption class="sr-only">Riwayat transaksi. Klik baris untuk melihat struk.</caption>
          <thead><tr><th scope="col">ID</th><th scope="col">Tanggal</th><th scope="col">Kategori</th><th scope="col">Deskripsi</th><th scope="col">Metode</th><th scope="col" class="text-right">Total</th><th scope="col">Status</th></tr></thead>
          <tbody>${list.map((t) => `
            <tr tabindex="0" data-id="${esc(t.id)}" aria-label="Lihat struk ${esc(t.id)}">
              <td class="col-id">${esc(t.id)}</td>
              <td>${esc(tanggalJam(t.createdAt))}</td>
              <td><span class="cat-tag cat-tag--${esc(t.category)}"><i class="fa-solid ${receipt.categoryIcon(t.category)}" aria-hidden="true"></i> ${esc(receipt.categoryLabel(t.category))}</span></td>
              <td class="col-desc" title="${esc(t.description)}">${esc(t.description)}</td>
              <td>${esc(paymentMethod.label(t))}</td>
              <td class="col-total">${esc(rupiah(t.total))}</td>
              <td><span class="badge badge-success">${esc(String(t.status || 'lunas').toUpperCase())}</span></td>
            </tr>`).join('')}</tbody>
        </table>
      </div>`;
  }

  /** Grafik donut + legenda per kategori dari transaksi yang sedang difilter */
  function renderChart(list) {
    const box = $('#h-chart', page);
    if (chart) { chart.destroy(); chart = null; }
    const byCat = {};
    list.forEach((t) => { byCat[t.category] = (byCat[t.category] || 0) + t.total; });
    const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);

    if (!entries.length) {
      box.innerHTML = '<div class="empty-state"><i class="fa-solid fa-chart-pie" aria-hidden="true"></i><p>Grafik muncul setelah ada transaksi.</p></div>';
      return;
    }
    box.innerHTML = `
      <div class="chart-box"><canvas id="h-canvas" role="img" aria-label="Grafik donut pengeluaran per kategori"></canvas></div>
      <ul class="chart-legend">${entries.map(([id, amt]) => `
        <li><span class="dot" style="background:${esc(catColor(id))}"></span>${esc(receipt.categoryLabel(id))}<span class="amt">${esc(rupiah(amt))}</span></li>`).join('')}</ul>
      <div class="chart-total"><span>Total</span><span>${esc(rupiah(sum(list)))}</span></div>`;

    if (window.Chart) {
      chart = new window.Chart($('#h-canvas', page), {
        type: 'doughnut',
        data: { labels: entries.map(([id]) => receipt.categoryLabel(id)), datasets: [{ data: entries.map(([, a]) => a), backgroundColor: entries.map(([id]) => catColor(id)), borderWidth: 0 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { display: false } } },
      });
    } else {
      $('.chart-box', page).innerHTML = '<p class="text-muted">Grafik gagal dimuat. Periksa koneksi internet.</p>';
    }
  }

  /** Perbarui statistik, tabel, dan grafik sesuai filter */
  function update() {
    const list = filtered();
    const counts = {};
    list.forEach((t) => { counts[t.category] = (counts[t.category] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    $('#h-stats', page).innerHTML =
      statCard('fa-receipt', 'Jumlah transaksi', String(list.length)) +
      statCard('fa-coins', 'Total pengeluaran', rupiah(sum(list))) +
      statCard('fa-star', 'Layanan terbanyak', top ? receipt.categoryLabel(top[0]) : '-');
    $('#h-table', page).innerHTML = tableHtml(list);
    $('#h-clear', page).disabled = !state.get('transactions').length;
    renderChart(list);
  }

  function init(root) {
    page = $('#history-page', root);
    update();

    // Filter: update langsung saat mengetik / memilih
    const bind = (id, key, ev) => $(id, page).addEventListener(ev, (e) => { F[key] = e.target.value; update(); });
    bind('#f-q', 'q', 'input');
    bind('#f-cat', 'cat', 'change');
    bind('#f-method', 'method', 'change');
    bind('#f-from', 'from', 'change');
    bind('#f-to', 'to', 'change');
    $('#f-reset', page).addEventListener('click', () => {
      F = { q: '', cat: '', method: '', from: '', to: '' };
      page.querySelectorAll('.filter-bar input, .filter-bar select').forEach((el) => { el.value = ''; });
      update();
    });

    // Klik baris / Enter -> struk
    const open = (tr) => {
      const trx = state.get('transactions').find((t) => t.id === tr.dataset.id);
      if (trx) receipt.show(trx);
    };
    delegate(page, 'click', 'tr[data-id]', (e, tr) => open(tr));
    delegate(page, 'keydown', 'tr[data-id]', (e, tr) => { if (e.key === 'Enter') open(tr); });

    // Hapus riwayat (tagihan yang pernah dibayar ikut kembali belum lunas)
    $('#h-clear', page).addEventListener('click', async () => {
      const ok = await modal.confirm({
        title: 'Hapus semua riwayat?',
        message: 'Semua transaksi akan dihapus permanen, dan tagihan yang sudah kamu bayar kembali berstatus belum lunas.',
        confirmText: 'Ya, hapus',
        danger: true,
      });
      if (!ok || !page) return;
      state.set('transactions', []);
      state.set('paidBills', {});
      state.set('sppPaid', {});
      update();
      toast.success('Riwayat transaksi sudah dihapus.');
    });
  }

  /** Dipanggil router saat meninggalkan halaman: lepas instance Chart.js */
  function destroy() {
    if (chart) { chart.destroy(); chart = null; }
    page = null;
  }

  BK.views.history = { render, init, destroy };
})(window.BK);