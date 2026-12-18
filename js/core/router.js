/* core/router.js - router berbasis hash (#/beranda, #/spp, ...) + render menu sidebar */
(function (BK) {
  'use strict';

  const { $, $$, esc, delegate } = BK.utils.dom;
  const { events } = BK.core;

  // Daftar halaman. "view" = nama file di js/views/ dan key di BK.views
  const routes = [
    { path: 'beranda', view: 'dashboard', title: 'Beranda', subtitle: 'Ringkasan saldo dan akses cepat', icon: 'fa-house', group: 'utama', milestone: 'M6' },
    { path: 'tagihan', view: 'bills', title: 'Bayar Tagihan', subtitle: 'Listrik, PDAM, internet, dan seminar', icon: 'fa-file-invoice-dollar', group: 'utama', milestone: 'M3' },
    { path: 'spp', view: 'spp', title: 'Biaya Kuliah / SPP', subtitle: 'Cek tagihan semester dan bayar cicilan', icon: 'fa-graduation-cap', group: 'utama', milestone: 'M4' },
    { path: 'pulsa', view: 'topup', title: 'Isi Pulsa & Paket', subtitle: 'Pulsa dan paket data semua provider', icon: 'fa-mobile-screen-button', group: 'utama', milestone: 'M5' },
    { path: 'riwayat', view: 'history', title: 'Riwayat Transaksi', subtitle: 'Semua transaksi yang pernah kamu lakukan', icon: 'fa-clock-rotate-left', group: 'utama', milestone: 'M6' },
    { path: 'profil', view: 'profile', title: 'Profil', subtitle: 'Data akun dan pengaturan saldo', icon: 'fa-user', group: 'lainnya', milestone: 'M7' },
    { path: 'bantuan', view: 'help', title: 'Bantuan', subtitle: 'Pertanyaan yang sering diajukan', icon: 'fa-circle-question', group: 'lainnya', milestone: 'M7' },
  ];
  const DEFAULT_PATH = 'beranda';
  const GROUP_LABEL = { utama: 'Menu utama', lainnya: 'Lainnya' };

  let activeView = null; // objek view yang sedang tampil (untuk memanggil destroy)

  function currentPath() {
    const m = location.hash.match(/^#\/([\w-]+)/);
    return m ? m[1] : DEFAULT_PATH;
  }

  function resolve() {
    return routes.find((r) => r.path === currentPath()) || routes.find((r) => r.path === DEFAULT_PATH);
  }

  const go = (path) => { location.hash = '#/' + path; };

  /** Bangun menu sidebar dari daftar routes */
  function renderNav() {
    let html = '';
    let lastGroup = '';
    routes.forEach((r) => {
      if (r.group !== lastGroup) {
        html += `<div class="nav-group">${GROUP_LABEL[r.group]}</div>`;
        lastGroup = r.group;
      }
      html += `<a class="nav-item" href="#/${r.path}" data-path="${r.path}"><i class="fa-solid ${r.icon}" aria-hidden="true"></i><span>${esc(r.title)}</span></a>`;
    });
    $('#nav').innerHTML = html;
  }

  /** Tampilan sementara untuk halaman yang view-nya belum dibuat */
  function placeholder(route) {
    return `
      <section class="card placeholder">
        <div class="placeholder__icon"><i class="fa-solid ${route.icon}" aria-hidden="true"></i></div>
        <h2>${esc(route.title)}</h2>
        <p class="text-muted">Halaman ini belum dibuat. Isinya dikerjakan di milestone <strong>${route.milestone}</strong>, pada file <code>js/views/${route.view}.js</code>.</p>
        <div class="placeholder__actions">
          <button type="button" class="btn btn-outline btn-sm" data-test="toast">Tes toast</button>
          <button type="button" class="btn btn-outline btn-sm" data-test="modal">Tes modal</button>
          <button type="button" class="btn btn-outline btn-sm" data-test="confirm">Tes konfirmasi</button>
          <button type="button" class="btn btn-outline btn-sm" data-test="loading">Tes loading</button>
        </div>
      </section>`;
  }

  /** Tombol uji komponen di halaman placeholder (dipasang sekali saja) */
  function bindPlaceholderTests() {
    delegate($('#view'), 'click', '[data-test]', async (e, btn) => {
      const { toast, modal, spinner } = BK.components;
      const kind = btn.dataset.test;
      if (kind === 'toast') {
        toast.success('Pembayaran berhasil diproses.');
        toast.error('Nomor pelanggan tidak ditemukan.');
        toast.info('Kode VA berlaku 24 jam.');
      } else if (kind === 'modal') {
        modal.open({
          title: 'Contoh modal',
          body: '<p>Ini modal bawaan BayarKita. Tekan ESC, klik area gelap, atau tombol tutup.</p>',
          footer: '<button type="button" class="btn btn-primary" data-close>Mengerti</button>',
        });
      } else if (kind === 'confirm') {
        const ok = await modal.confirm({ title: 'Hapus riwayat?', message: 'Semua transaksi akan dihapus permanen.', confirmText: 'Ya, hapus', danger: true });
        toast.show(ok ? 'Dikonfirmasi.' : 'Dibatalkan.', ok ? 'success' : 'info');
      } else if (kind === 'loading') {
        spinner.show('Memproses pembayaran...');
        setTimeout(spinner.hide, 1500);
      }
    });
  }

  /** Render halaman sesuai hash saat ini */
  function render() {
    const route = resolve();
    const view = BK.views[route.view];
    const root = $('#view');

    if (activeView && typeof activeView.destroy === 'function') activeView.destroy();
    activeView = null;

    if (view && typeof view.render === 'function') {
      root.innerHTML = view.render();
      if (typeof view.init === 'function') view.init(root);
      activeView = view;
    } else {
      root.innerHTML = placeholder(route);
    }

    $('#page-title').textContent = route.title;
    $('#page-subtitle').textContent = route.subtitle;
    document.title = route.title + ' - BayarKita';
    $$('.nav-item').forEach((a) => {
      if (a.dataset.path === route.path) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    window.scrollTo(0, 0);
    root.focus({ preventScroll: true });
    events.emit('route:change', route);
  }

  function init() {
    renderNav();
    bindPlaceholderTests();
    if (!location.hash) history.replaceState(null, '', '#/' + DEFAULT_PATH);
    window.addEventListener('hashchange', render);
    render();
  }

  BK.core.router = { init, render, go, routes, resolve };
})(window.BK);
