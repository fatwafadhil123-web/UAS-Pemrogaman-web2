/* views/dashboard.js - halaman Beranda: saldo, statistik, akses cepat, banner promo, transaksi terakhir. */
(function (BK) {
  'use strict';

  const { $, esc, delegate } = BK.utils.dom;
  const { rupiah, tanggalJam } = BK.utils.format;
  const { state } = BK.core;
  const { receipt } = BK.components;

  // Tombol akses cepat (cat = id kategori, dipakai untuk ikon & warna)
  const QUICK = [
    { cat: 'pln', label: 'Listrik', href: '#/tagihan?kategori=pln' },
    { cat: 'pdam', label: 'Air PDAM', href: '#/tagihan?kategori=pdam' },
    { cat: 'internet', label: 'Internet', href: '#/tagihan?kategori=internet' },
    { cat: 'seminar', label: 'Seminar', href: '#/tagihan?kategori=seminar' },
    { cat: 'spp', label: 'SPP Kuliah', href: '#/spp' },
    { cat: 'pulsa', label: 'Pulsa & Data', href: '#/pulsa' },
  ];

  const BANNERS = [
    { badge: 'Promo', title: 'Bayar listrik tanpa biaya admin', text: 'Cek tagihan PLN lalu bayar lewat QRIS. Gratis biaya admin.' },
    { badge: 'Baru', title: 'SPP bisa dicicil per semester', text: 'Pilih beberapa cicilan sekaligus, totalnya terhitung otomatis.' },
    { badge: 'Hemat', title: 'Paket data mulai Rp15.000', text: 'Tersedia untuk Telkomsel, XL, Indosat, Tri, Smartfren, dan Axis.' },
  ];

  let page = null;
  let slide = 0;
  let timer = null;

  /** Hitung angka ringkasan dari seluruh transaksi */
  function stats() {
    const all = state.get('transactions');
    const now = new Date();
    const sum = (list) => list.reduce((t, x) => t + x.total, 0);
    const thisMonth = all.filter((x) => {
      const d = new Date(x.createdAt);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    });
    const counts = {};
    all.forEach((x) => { counts[x.category] = (counts[x.category] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return { count: all.length, month: sum(thisMonth), total: sum(all), top: top ? receipt.categoryLabel(top[0]) : '-' };
  }

  const statCard = (icon, label, value, accent = false) => `
    <div class="card stat-card ${accent ? 'stat-card--accent' : ''}">
      <span class="stat-card__icon"><i class="fa-solid ${icon}" aria-hidden="true"></i></span>
      <p class="stat-card__label">${esc(label)}</p>
      <p class="stat-card__value">${esc(value)}</p>
    </div>`;

  function recentHtml() {
    const list = state.get('transactions').slice(0, 5);
    if (!list.length) {
      return `
        <div class="empty-state">
          <i class="fa-solid fa-receipt" aria-hidden="true"></i>
          <h3>Belum ada transaksi</h3>
          <p>Transaksi pertamamu akan muncul di sini.</p>
          <a class="btn btn-primary btn-sm" href="#/tagihan">Bayar tagihan</a>
        </div>`;
    }
    return `<ul class="recent-list">${list.map((t) => `
      <li class="recent-item" role="button" tabindex="0" data-id="${esc(t.id)}">
        <span class="recent-item__icon"><i class="fa-solid ${receipt.categoryIcon(t.category)}" aria-hidden="true"></i></span>
        <span class="recent-item__body"><strong>${esc(t.description)}</strong><span>${esc(tanggalJam(t.createdAt))}</span></span>
        <span class="recent-item__amount">${esc(rupiah(t.total))}</span>
      </li>`).join('')}</ul>`;
  }

  function render() {
    const s = stats();
    const first = String((state.get('user') || {}).name || 'Pengguna').split(' ')[0];
    return `
      <div id="dash-page" class="dash-grid">
        <div class="dash-balance">
          <div class="balance-card">
            <div>
              <p class="balance-card__label">Saldo simulasi</p>
              <p class="balance-card__amount">${esc(rupiah(state.get('balance')))}</p>
            </div>
            <div class="balance-card__foot">
              <span>Halo, ${esc(first)}!</span>
              <a class="btn btn-sm" href="#/profil"><i class="fa-solid fa-plus" aria-hidden="true"></i> Top up saldo</a>
            </div>
          </div>
        </div>

        <div class="dash-stats">
          ${statCard('fa-receipt', 'Total transaksi', String(s.count))}
          ${statCard('fa-calendar-day', 'Pengeluaran bulan ini', rupiah(s.month), true)}
          ${statCard('fa-coins', 'Total pengeluaran', rupiah(s.total))}
          ${statCard('fa-star', 'Layanan terbanyak', s.top, true)}
        </div>

        <section class="card dash-quick" aria-labelledby="quick-title">
          <h3 class="section-title" id="quick-title"><i class="fa-solid fa-bolt" aria-hidden="true"></i> Layanan</h3>
          <div class="quick-grid">
            ${QUICK.map((q) => `
              <a class="quick-item quick-item--${q.cat}" href="${q.href}">
                <span class="quick-item__icon"><i class="fa-solid ${receipt.categoryIcon(q.cat)}" aria-hidden="true"></i></span>
                ${esc(q.label)}
              </a>`).join('')}
          </div>
        </section>

        <div class="dash-banner">
          <div class="carousel" role="region" aria-roledescription="carousel" aria-label="Promo">
            <div class="carousel__track">
              ${BANNERS.map((b, i) => `
                <div class="carousel__slide" role="group" aria-label="Promo ${i + 1} dari ${BANNERS.length}">
                  <span class="carousel__badge">${esc(b.badge)}</span>
                  <h3>${esc(b.title)}</h3>
                  <p>${esc(b.text)}</p>
                </div>`).join('')}
            </div>
            <button type="button" class="carousel__nav carousel__nav--prev" data-nav="-1" aria-label="Promo sebelumnya"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
            <button type="button" class="carousel__nav carousel__nav--next" data-nav="1" aria-label="Promo berikutnya"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
            <div class="carousel__dots">
              ${BANNERS.map((b, i) => `<button type="button" class="carousel__dot" data-dot="${i}" aria-label="Ke promo ${i + 1}" aria-current="${i === 0}"></button>`).join('')}
            </div>
          </div>
        </div>

        <section class="card dash-recent" aria-labelledby="recent-title">
          <div class="flex justify-between items-center mb-16">
            <h3 class="section-title mb-0" id="recent-title"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i> Transaksi terakhir</h3>
            <a href="#/riwayat" class="fw-600">Lihat semua</a>
          </div>
          ${recentHtml()}
        </section>
      </div>`;
  }

  /* ---------- Carousel ---------- */

  function goTo(i) {
    slide = (i + BANNERS.length) % BANNERS.length;
    $('.carousel__track', page).style.transform = `translateX(-${slide * 100}%)`;
    page.querySelectorAll('.carousel__dot').forEach((d, n) => d.setAttribute('aria-current', String(n === slide)));
  }

  function startAuto() {
    stopAuto();
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer = setInterval(() => goTo(slide + 1), 5000);
  }

  function stopAuto() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function init(root) {
    page = $('#dash-page', root);
    slide = 0;

    delegate(page, 'click', '[data-nav]', (e, b) => { goTo(slide + Number(b.dataset.nav)); startAuto(); });
    delegate(page, 'click', '[data-dot]', (e, b) => { goTo(Number(b.dataset.dot)); startAuto(); });
    const carousel = $('.carousel', page);
    carousel.addEventListener('mouseenter', stopAuto);
    carousel.addEventListener('mouseleave', startAuto);
    startAuto();

    // Klik transaksi terakhir -> buka struk
    const open = (el) => {
      const trx = state.get('transactions').find((t) => t.id === el.dataset.id);
      if (trx) receipt.show(trx);
    };
    delegate(page, 'click', '.recent-item', (e, el) => open(el));
    delegate(page, 'keydown', '.recent-item', (e, el) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(el); }
    });
  }

  /** Dipanggil router saat meninggalkan halaman: hentikan carousel otomatis */
  function destroy() {
    stopAuto();
    page = null;
  }

  BK.views.dashboard = { render, init, destroy };
})(window.BK);