/* main.js - titik masuk aplikasi: inisialisasi state, tema, router, dan interaksi layout */
(function (BK) {
  'use strict';

  const { $ } = BK.utils.dom;
  const { rupiah, initials } = BK.utils.format;
  const { state, router, events } = BK.core;
  const { theme, toast } = BK.components;

  /** Isi saldo di topbar serta kartu & avatar user (dipanggil ulang saat state berubah) */
  function renderUserWidgets() {
    const user = state.get('user') || {};
    const ini = initials(user.name);

    $('#topbar-balance').textContent = rupiah(state.get('balance'));
    $('#topbar-avatar').textContent = ini;
    $('#sidebar-user').innerHTML = `
      <span class="avatar" aria-hidden="true">${BK.utils.dom.esc(ini)}</span>
      <div class="sidebar__user-info">
        <strong>${BK.utils.dom.esc(user.name || 'Pengguna')}</strong>
        <span>${BK.utils.dom.esc(user.nim || '-')}</span>
      </div>`;
  }

  /** Drawer sidebar untuk layar tablet/mobile */
  function setupDrawer() {
    const app = $('#app');
    const btn = $('#menu-btn');
    const setOpen = (open) => {
      app.classList.toggle('app--menu-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    };

    btn.addEventListener('click', () => setOpen(!app.classList.contains('app--menu-open')));
    $('#sidebar-backdrop').addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', () => { if (window.innerWidth > 1024) setOpen(false); });
    events.on('route:change', () => setOpen(false));
  }

  function start() {
    state.init();
    theme.init();
    renderUserWidgets();
    setupDrawer();
    router.init();

    events.on('state:change', ({ key }) => { if (key === 'balance' || key === 'user') renderUserWidgets(); });
    events.on('state:reset', () => {
      theme.apply('light');
      renderUserWidgets();
      router.render();
      toast.success('Semua data aplikasi sudah direset.');
    });
  }

  document.addEventListener('DOMContentLoaded', start);
})(window.BK);
