/* views/topup.js - halaman Isi Pulsa & Paket Data.
   Alur: pilih provider / ketik nomor HP (provider terdeteksi otomatis) -> pilih nominal atau paket
         -> preview -> pilih metode -> Bayar Sekarang -> struk. */
(function (BK) {
  'use strict';

  const { $, esc, delegate } = BK.utils.dom;
  const { rupiah } = BK.utils.format;
  const { validators } = BK.utils;
  const { providers } = BK.data;

  // State lokal halaman
  let host = null; // elemen #topup-page
  let S = null; // pilihan pengguna
  let pm = null; // instance komponen metode pembayaran
  let paying = false;
  let lastDetectedId = null; // untuk tahu kapan hasil deteksi provider berubah

  const fresh = () => ({ phone: '', providerId: null, mode: 'pulsa', nominal: null, customRaw: '', packageId: null });
  const kvRow = (label, value) => `<div class="kv__row"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;

  /* ---------- Helper data ---------- */

  const provider = () => providers.getById(S.providerId);
  const detected = () => providers.detect(S.phone);
  const phoneResult = () => validators.phone(S.phone);
  const digits = () => S.phone.replace(/\D/g, '');
  const prettyPhone = () => digits().replace(/^(\d{4})(\d{4})(\d+)$/, '$1 $2 $3');
  const mismatch = () => Boolean(detected() && provider() && detected().id !== provider().id);

  /** Produk yang dipilih: { type, label, price, pkg? } atau null */
  function product() {
    if (S.mode === 'pulsa') {
      return S.nominal ? { type: 'pulsa', label: `Pulsa ${rupiah(S.nominal)}`, price: S.nominal } : null;
    }
    const p = provider();
    const pkg = p && p.packages.find((x) => x.id === S.packageId);
    return pkg ? { type: 'paket', label: `${pkg.name} ${pkg.quota}`, price: pkg.price, pkg } : null;
  }

  const ready = () => phoneResult().valid && Boolean(provider()) && !mismatch() && Boolean(product());

  /** Daftar hal yang belum lengkap (ditampilkan di preview) */
  function missing() {
    const list = [];
    if (!phoneResult().valid) list.push('Nomor HP yang valid');
    if (!provider()) list.push('Provider');
    else if (mismatch()) list.push(`Provider yang sesuai nomor (${detected().name})`);
    if (!product()) list.push(S.mode === 'pulsa' ? 'Nominal pulsa' : 'Paket data');
    return list;
  }

  /* ---------- Template HTML ---------- */

  function layoutHtml() {
    return `
      <div class="layout-2col">
        <div class="stack">
          <section class="card" aria-labelledby="tp-prov-title">
            <h3 class="section-title" id="tp-prov-title"><i class="fa-solid fa-sim-card" aria-hidden="true"></i> Pilih Provider</h3>
            <div id="tp-providers"></div>
          </section>

          <section class="card" aria-labelledby="tp-phone-title">
            <h3 class="section-title" id="tp-phone-title"><i class="fa-solid fa-mobile-screen-button" aria-hidden="true"></i> Nomor HP Tujuan</h3>
            <div class="form-group mb-0">
              <label for="tp-phone">Nomor HP</label>
              <div class="input-group">
                <i class="fa-solid fa-phone" aria-hidden="true"></i>
                <input class="input" id="tp-phone" type="tel" inputmode="numeric" maxlength="16" autocomplete="off"
                  placeholder="Contoh: 081234567890" aria-describedby="tp-phone-error">
              </div>
              <p class="field-error" id="tp-phone-error" role="alert"></p>
              <p class="field-hint">10-13 digit, diawali 08. Provider terdeteksi otomatis dari 4 digit pertama.</p>
            </div>
            <div id="tp-warning" aria-live="polite"></div>
          </section>

          <section class="card" aria-labelledby="tp-product-title">
            <h3 class="section-title" id="tp-product-title"><i class="fa-solid fa-tags" aria-hidden="true"></i> Pilih Produk</h3>
            <div class="tabs" role="tablist" aria-label="Jenis produk">
              <button type="button" class="tab" role="tab" id="tp-tab-pulsa" data-mode="pulsa" aria-selected="true" aria-controls="tp-product">
                <i class="fa-solid fa-coins" aria-hidden="true"></i> Pulsa
              </button>
              <button type="button" class="tab" role="tab" id="tp-tab-paket" data-mode="paket" aria-selected="false" aria-controls="tp-product" tabindex="-1">
                <i class="fa-solid fa-signal" aria-hidden="true"></i> Paket Data
              </button>
            </div>
            <div id="tp-product" role="tabpanel" aria-labelledby="tp-tab-pulsa"></div>
          </section>

          <section class="card" id="tp-method-card" hidden aria-labelledby="tp-method-title">
            <h3 class="section-title" id="tp-method-title"><i class="fa-solid fa-wallet" aria-hidden="true"></i> Pilih Metode Pembayaran</h3>
            <div id="tp-pm"></div>
          </section>
        </div>
        <aside class="sticky-side" aria-label="Preview pembelian">
          <section class="card summary-card preview-card" id="tp-summary"></section>
        </aside>
      </div>`;
  }

  const logoImg = (p, cls = '') =>
    `<img ${cls ? `class="${cls}"` : ''} src="${esc(p.logo)}" alt="" onerror="this.style.visibility='hidden'">`;

  function providersHtml() {
    return `
      <div class="provider-grid" role="group" aria-label="Pilih provider">
        ${providers.list.map((p) => `
          <button type="button" class="provider-card" data-provider="${esc(p.id)}" aria-pressed="false">
            ${logoImg(p)}<span>${esc(p.name)}</span>
          </button>`).join('')}
      </div>`;
  }

  function productHtml() {
    if (S.mode === 'pulsa') {
      return `
        <div class="nominal-grid" role="group" aria-label="Nominal pulsa">
          ${providers.pulsaNominals.map((n) => `<button type="button" class="nominal-btn" data-nominal="${n}" aria-pressed="false">${esc(rupiah(n))}</button>`).join('')}
        </div>
        <div class="custom-nominal form-group">
          <label for="tp-custom">Nominal lain</label>
          <input class="input" id="tp-custom" type="text" inputmode="numeric" maxlength="10" autocomplete="off"
            placeholder="Contoh: 75000" value="${esc(S.customRaw)}" aria-describedby="tp-custom-error">
          <p class="field-error" id="tp-custom-error" role="alert"></p>
          <p class="field-hint">Minimal Rp5.000, maksimal Rp1.000.000, kelipatan Rp1.000.</p>
        </div>`;
    }
    const p = provider();
    if (!p) {
      return `
        <div class="empty-state">
          <i class="fa-solid fa-sim-card" aria-hidden="true"></i>
          <h3>Pilih provider dulu</h3>
          <p>Paket data menyesuaikan provider. Pilih provider atau ketik nomor HP di atas.</p>
        </div>`;
    }
    return `
      <div class="package-grid" role="group" aria-label="Paket data ${esc(p.name)}">
        ${p.packages.map((k, i) => `
          <button type="button" class="package-card" data-pkg="${esc(k.id)}" aria-pressed="false">
            ${i === 1 ? '<span class="badge badge-info package-card__tag">Populer</span>' : ''}
            <span class="package-card__name">${esc(k.name)}</span>
            <span class="package-card__quota">${esc(k.quota)}</span>
            <span class="package-card__meta">Masa aktif ${esc(k.validity)}</span>
            <span class="package-card__price">${esc(rupiah(k.price))}</span>
          </button>`).join('')}
      </div>`;
  }

  function summaryHtml() {
    const title = '<h3 class="card__title"><i class="fa-solid fa-receipt" aria-hidden="true"></i> Preview Pembelian</h3>';
    if (!ready()) {
      const need = missing();
      return `${title}
        <div class="summary-empty">
          <i class="fa-solid fa-mobile-screen-button" aria-hidden="true"></i>
          <p>Lengkapi dulu:</p>
          <ul style="list-style:none;margin:0;padding:0">${need.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
        </div>`;
    }
    const p = provider();
    const prod = product();
    const sel = pm ? pm.getSelection() : null;
    const fee = sel ? sel.adminFee : 0;
    return `${title}
      <div class="preview-card__head">
        ${logoImg(p, 'provider-logo')}
        <div><strong>${esc(prettyPhone())}</strong><span>${esc(p.name)}</span></div>
      </div>
      <dl class="kv">
        ${kvRow('Nomor tujuan', digits())}
        ${kvRow('Provider', p.name)}
        ${kvRow('Jenis', prod.type === 'pulsa' ? 'Pulsa' : 'Paket Data')}
        ${kvRow(prod.type === 'pulsa' ? 'Nominal' : 'Paket', prod.type === 'pulsa' ? rupiah(prod.price) : `${prod.pkg.name} - ${prod.pkg.quota}, ${prod.pkg.validity}`)}
        ${kvRow('Harga', rupiah(prod.price))}
        ${kvRow('Metode', sel ? BK.components.paymentMethod.label(sel) : 'Belum dipilih')}
        ${kvRow('Biaya admin', sel ? (fee ? rupiah(fee) : 'Gratis') : '-')}
        <div class="kv__row kv__row--total"><dt>Total bayar</dt><dd>${esc(rupiah(prod.price + fee))}</dd></div>
      </dl>
      <button type="button" class="btn btn-primary btn-lg btn-block" id="tp-pay" ${paying ? 'disabled' : ''}>
        <i class="fa-solid fa-lock" aria-hidden="true"></i> Bayar Sekarang
      </button>`;
  }

  /* ---------- Pembaruan tampilan ---------- */

  /** Atur status terpilih/terdeteksi/tidak cocok pada kartu provider tanpa membangun ulang (fokus tidak hilang) */
  function paintProviders() {
    const det = detected();
    host.querySelectorAll('.provider-card').forEach((card) => {
      const id = card.dataset.provider;
      card.setAttribute('aria-pressed', String(S.providerId === id));
      card.classList.toggle('is-detected', Boolean(det && det.id === id));
      card.classList.toggle('is-mismatch', mismatch() && S.providerId === id);
    });
  }

  function paintNominals() {
    host.querySelectorAll('.nominal-btn').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.nominal) === S.nominal)));
  }

  function paintPackages() {
    host.querySelectorAll('.package-card').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pkg === S.packageId)));
  }

  function renderWarning() {
    const box = $('#tp-warning', host);
    const det = detected();
    if (mismatch()) {
      box.innerHTML = `
        <div class="phone-warning" role="alert">
          <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
          <span>Nomor ${esc(digits().slice(0, 4))} terdeteksi sebagai <strong>${esc(det.name)}</strong>, tapi kamu memilih <strong>${esc(provider().name)}</strong>.</span>
          <button type="button" class="btn btn-outline btn-sm" data-use-detected="${esc(det.id)}">Pakai ${esc(det.name)}</button>
        </div>`;
    } else if (digits().length >= 4 && !det) {
      box.innerHTML = `
        <div class="phone-warning" role="status">
          <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
          <span>Awalan ${esc(digits().slice(0, 4))} belum dikenali. Pilih provider secara manual.</span>
        </div>`;
    } else {
      box.innerHTML = '';
    }
  }

  function renderSummary() {
    const box = host && $('#tp-summary', host);
    if (box) box.innerHTML = summaryHtml();
  }

  /** Kartu metode pembayaran muncul saat data sudah lengkap; komponen hanya di-mount sekali */
  function syncMethod() {
    const card = $('#tp-method-card', host);
    const show = ready();
    card.hidden = !show;
    if (show && !pm) {
      pm = BK.components.paymentMethod.mount($('#tp-pm', host), {
        getAmount: () => (product() ? product().price : 0),
        onChange: renderSummary,
        onConfirm: pay, // tombol simulasi "Saya Sudah Transfer/Bayar" langsung memproses pembayaran
      });
    }
  }

  /** Harga berubah -> QR lama tidak berlaku lagi */
  function resetQris() {
    const sel = pm && pm.getSelection();
    if (sel && sel.method === 'qris') pm.reset();
  }

  function refresh() {
    paintProviders();
    renderWarning();
    renderSummary();
    syncMethod();
  }

  /** Isi panel produk (nominal atau paket) sesuai tab aktif, lalu pasang ulang input nominal custom */
  function renderProduct() {
    const panel = $('#tp-product', host);
    panel.innerHTML = productHtml();
    panel.setAttribute('aria-labelledby', `tp-tab-${S.mode}`);
    paintNominals();
    paintPackages();

    const custom = $('#tp-custom', host);
    if (!custom) return;
    validators.bindField(custom, validators.pulsaAmount);
    if (S.customRaw) validators.showResult(custom, validators.pulsaAmount(S.customRaw));
    custom.addEventListener('input', () => {
      S.customRaw = custom.value;
      const r = validators.pulsaAmount(custom.value);
      S.nominal = custom.value.trim() && r.valid ? Number(r.value) : null;
      paintNominals();
      resetQris();
      refresh();
    });
  }

  /* ---------- Aksi ---------- */

  function setProvider(id) {
    const changed = S.providerId !== id;
    S.providerId = id;
    if (changed) {
      resetQris();
      if (S.mode === 'paket') { S.packageId = null; renderProduct(); }
    }
    refresh();
  }

  function onPhoneInput(input) {
    S.phone = input.value;
    const det = detected();
    if (det && det.id !== lastDetectedId) setProvider(det.id); // deteksi berubah -> otomatis pilih provider
    else refresh();
    lastDetectedId = det ? det.id : null;
  }

  function setMode(mode) {
    if (mode === S.mode) return;
    S.mode = mode;
    host.querySelectorAll('.tab').forEach((t) => {
      const on = t.dataset.mode === mode;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    resetQris();
    renderProduct();
    refresh();
  }

  function setNominal(n) {
    S.nominal = n;
    S.customRaw = '';
    const custom = $('#tp-custom', host);
    if (custom) { custom.value = ''; validators.clearResult(custom); }
    paintNominals();
    resetQris();
    refresh();
  }

  function setPackage(id) {
    S.packageId = id;
    paintPackages();
    resetQris();
    refresh();
  }

  async function pay() {
    if (paying) return;
    const toast = BK.components.toast;
    const phoneInput = $('#tp-phone', host);
    const pr = phoneResult();
    if (!pr.valid) { validators.showResult(phoneInput, pr); phoneInput.focus(); toast.error(pr.message); return; }
    if (!provider()) { toast.error('Pilih provider dulu ya.'); return; }
    if (mismatch()) { toast.error(`Nomor ini milik ${detected().name}. Ganti provider atau nomornya.`); return; }
    const prod = product();
    if (!prod) { toast.error(S.mode === 'pulsa' ? 'Pilih nominal pulsa dulu ya.' : 'Pilih paket data dulu ya.'); return; }
    if (!pm || !pm.validate()) return;

    const p = provider();
    const selection = pm.getSelection();
    const isPulsa = prod.type === 'pulsa';
    paying = true;
    renderSummary();
    try {
      const rows = [
        { label: 'Nomor tujuan', value: digits() },
        { label: 'Provider', value: p.name },
        { label: 'Jenis', value: isPulsa ? 'Pulsa' : 'Paket Data' },
        { label: isPulsa ? 'Nominal' : 'Paket', value: isPulsa ? rupiah(prod.price) : `${prod.pkg.name} ${prod.pkg.quota}` },
      ];
      if (!isPulsa) rows.push({ label: 'Masa aktif', value: prod.pkg.validity });

      const trx = await BK.components.paymentMethod.process({
        category: 'pulsa',
        description: isPulsa ? `Pulsa ${p.name} ${rupiah(prod.price)} ke ${digits()}` : `Paket ${prod.pkg.name} ${prod.pkg.quota} ${p.name} ke ${digits()}`,
        amount: prod.price,
        selection,
        details: {
          phone: digits(),
          provider: p.id,
          rows,
          breakdown: [{ label: prod.label, amount: prod.price }],
        },
      });
      BK.components.receipt.show(trx, { success: true });
      build(); // form dikosongkan untuk pembelian berikutnya
    } catch (err) {
      console.error('[topup] pembayaran gagal', err);
      toast.error('Pembayaran gagal diproses. Coba lagi ya.');
    } finally {
      paying = false;
      renderSummary();
    }
  }

  /* ---------- Render & init ---------- */

  /** Bangun seluruh isi halaman dari state kosong (dipakai saat pertama kali dan setelah bayar sukses) */
  function build() {
    if (pm) { pm.destroy(); pm = null; }
    S = fresh();
    lastDetectedId = null;
    host.innerHTML = layoutHtml();
    $('#tp-providers', host).innerHTML = providersHtml();
    renderProduct();

    const phone = $('#tp-phone', host);
    validators.bindField(phone, validators.phone);
    phone.addEventListener('input', () => onPhoneInput(phone));
    refresh();
  }

  function render() {
    paying = false;
    return '<div id="topup-page"></div>';
  }

  function init(root) {
    host = $('#topup-page', root);
    build();

    // Event delegation dipasang sekali di host (tahan terhadap build ulang)
    delegate(host, 'click', '.provider-card', (e, card) => setProvider(card.dataset.provider));
    delegate(host, 'click', '[data-use-detected]', (e, btn) => setProvider(btn.dataset.useDetected));
    delegate(host, 'click', '.tab[data-mode]', (e, tab) => setMode(tab.dataset.mode));
    delegate(host, 'click', '.nominal-btn', (e, btn) => setNominal(Number(btn.dataset.nominal)));
    delegate(host, 'click', '.package-card', (e, btn) => setPackage(btn.dataset.pkg));
    delegate(host, 'click', '#tp-pay', pay);
  }

  /** Dipanggil router saat meninggalkan halaman: hentikan timer QRIS */
  function destroy() {
    if (pm) { pm.destroy(); pm = null; }
    host = null;
    paying = false;
  }

  BK.views.topup = { render, init, destroy };
})(window.BK);