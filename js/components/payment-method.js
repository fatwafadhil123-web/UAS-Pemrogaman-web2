/* components/payment-method.js - komponen metode pembayaran yang dipakai bersama oleh Tagihan, SPP, dan Pulsa.

   Cara pakai di view:
     const pm = BK.components.paymentMethod.mount(el, {
       getAmount: () => total,                 // nominal sebelum biaya admin (untuk payload QRIS)
       onChange:  (sel) => renderRingkasan(),  // dipanggil saat metode/bank/QR berubah
       onConfirm: () => bayar(),               // tombol simulasi "Saya Sudah Transfer/Bayar/..." ditekan
     });
     pm.validate();      // false + toast + highlight bila belum siap bayar
     pm.getSelection();  // { method, bank, bankName, adminFee, reference } atau null
     pm.reset(); pm.destroy();

   Setelah validate() lolos, buat transaksi lewat:
     const trx = await BK.components.paymentMethod.process({ category, description, amount, selection, details }); */
(function (BK) {
  'use strict';

  const { esc, delegate } = BK.utils.dom;
  const { rupiah } = BK.utils.format;
  const { generators, delay } = BK.utils;
  const payments = BK.data.payments;

  let uid = 0; // supaya name radio unik bila komponen di-mount lebih dari sekali

  // Label nomor referensi tiap metode (dipakai juga di struk)
  const REF_LABEL = { va: 'No. Virtual Account', qris: 'Ref. QRIS', teller: 'Kode Pembayaran' };
  const refLabel = (methodId) => REF_LABEL[methodId] || 'Referensi';

  /** Nama metode untuk ditampilkan. Contoh: "Virtual Account BCA", "QRIS" */
  function label(sel) {
    if (!sel || !sel.method) return '-';
    const m = payments.getMethod(sel.method);
    const name = m ? m.name : String(sel.method);
    if (sel.method === 'va' && sel.bank) {
      const b = payments.getBank(sel.bank);
      return `${name} ${b ? b.name : String(sel.bank).toUpperCase()}`;
    }
    return name;
  }

  /** Salin teks ke clipboard (dengan cadangan untuk browser yang tidak mendukung Clipboard API) */
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    }
  }

  /** Beri efek "salah" pada area tertentu (goyang + garis merah sebentar) */
  function flash(el) {
    if (!el) return;
    el.classList.add('is-error');
    if (!el.classList.contains('method-list')) {
      el.style.outline = '2px solid var(--danger)';
      el.style.outlineOffset = '4px';
      if (el.animate) {
        el.animate(
          [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }],
          { duration: 320 }
        );
      }
    }
    clearTimeout(el._flashTimer);
    el._flashTimer = setTimeout(() => { el.classList.remove('is-error'); el.style.outline = ''; }, 1600);
    if (el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /** Pasang komponen metode pembayaran ke elemen root */
  function mount(root, opts = {}) {
    const { getAmount = () => 0, onChange = () => {}, onConfirm = () => {} } = opts;
    const name = `pm-method-${++uid}`;

    const sel = { method: null, bank: null, reference: null }; // pilihan pengguna
    const cache = { va: {}, teller: null }; // nomor VA per bank & kode kasir tetap selama komponen aktif
    const qris = { ref: null, expiresAt: 0, expired: false };
    let timer = null;
    let destroyed = false;

    root.innerHTML = `
      <div class="pm">
        <div class="method-list" role="radiogroup" aria-label="Metode pembayaran">
          ${payments.methods.map((m) => `
            <label class="method-card">
              <input type="radio" name="${name}" value="${esc(m.id)}">
              <span class="method-card__icon"><i class="fa-solid ${esc(m.icon)}" aria-hidden="true"></i></span>
              <span class="method-card__body"><strong>${esc(m.name)}</strong><span>${esc(m.description)}</span></span>
              <span class="method-card__fee ${m.adminFee === 0 ? 'method-card__fee--free' : ''}">${m.adminFee === 0 ? 'Gratis' : '+ ' + rupiah(m.adminFee)}</span>
              <i class="fa-solid fa-circle-check method-card__check" aria-hidden="true"></i>
            </label>`).join('')}
        </div>
        <div class="method-detail" hidden aria-live="polite"></div>
      </div>`;

    const pmEl = root.firstElementChild;
    const list = pmEl.querySelector('.method-list');
    const detail = pmEl.querySelector('.method-detail');

    const fee = () => payments.adminFee(sel.method);

    function getSelection() {
      if (!sel.method) return null;
      const bank = sel.bank ? payments.getBank(sel.bank) : null;
      return { method: sel.method, bank: sel.bank, bankName: bank ? bank.name : null, adminFee: fee(), reference: sel.reference };
    }

    const emit = () => onChange(getSelection());

    function stopTimer() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    /* ---------- Virtual Account ---------- */
    function renderVa() {
      detail.innerHTML = `
        <h4 class="method-detail__title">Pilih bank</h4>
        <div class="bank-grid" role="group" aria-label="Pilih bank Virtual Account">
          ${payments.banks.map((b) => `<button type="button" class="bank-btn" data-bank="${esc(b.id)}" aria-pressed="${sel.bank === b.id}">${esc(b.name)}</button>`).join('')}
        </div>
        <div data-va-area></div>`;
      if (sel.bank) renderVaArea();
    }

    function renderVaArea() {
      const bank = payments.getBank(sel.bank);
      const area = detail.querySelector('[data-va-area]');
      if (!bank || !area) return;

      // Nomor VA dibuat sekali per bank supaya tidak berubah saat bank diklik ulang
      if (!cache.va[bank.id]) cache.va[bank.id] = generators.vaNumber(bank.vaPrefix);
      const number = cache.va[bank.id];
      sel.reference = number;

      area.innerHTML = `
        <div class="va-box">
          <div>
            <span class="va-box__label">Nomor Virtual Account ${esc(bank.name)}</span>
            <span class="va-number">${esc(number)}</span>
          </div>
          <button type="button" class="btn btn-outline btn-sm" data-copy="${esc(number)}" aria-label="Salin nomor Virtual Account">
            <i class="fa-regular fa-copy" aria-hidden="true"></i> Salin
          </button>
        </div>
        <h4 class="method-detail__title">Cara membayar</h4>
        <div class="accordion accordion--compact">
          ${Object.entries(bank.steps).map(([title, steps], i) => `
            <div class="accordion__item ${i === 0 ? 'is-open' : ''}">
              <button type="button" class="accordion__trigger" aria-expanded="${i === 0}" aria-controls="${name}-acc-${i}">
                <span>${esc(title)} ${esc(bank.name)}</span>
                <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
              </button>
              <div class="accordion__panel" id="${name}-acc-${i}" role="region">
                <ol>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
              </div>
            </div>`).join('')}
        </div>
        <button type="button" class="btn btn-outline btn-block" data-confirm>
          <i class="fa-solid fa-circle-check" aria-hidden="true"></i> Saya Sudah Transfer
        </button>`;
    }

    function selectBank(bankId) {
      sel.bank = bankId;
      detail.querySelectorAll('.bank-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bank === bankId)));
      renderVaArea();
      emit();
    }

    /* ---------- QRIS ---------- */
    function drawQr() {
      const frame = detail.querySelector('[data-qr-frame]');
      if (!frame) return;
      frame.innerHTML = '';
      if (window.QRCode) {
        // QR dibuat langsung di dalam frame supaya CSS .is-expired > canvas/img bekerja
        new window.QRCode(frame, {
          text: generators.qrisPayload({ amount: getAmount() + fee(), reference: qris.ref }),
          width: 190,
          height: 190,
          colorDark: '#1B2B34',
          colorLight: '#ffffff',
          correctLevel: window.QRCode.CorrectLevel.M,
        });
      } else {
        frame.innerHTML = '<p class="qris-label">QR code gagal dimuat. Periksa koneksi internet lalu buat ulang.</p>';
      }
    }

    function expireQris() {
      stopTimer();
      qris.expired = true;
      const frame = detail.querySelector('[data-qr-frame]');
      const cd = detail.querySelector('.countdown');
      const confirmBtn = detail.querySelector('[data-confirm]');
      if (frame) {
        frame.classList.add('is-expired');
        frame.insertAdjacentHTML('beforeend', '<div class="qris-expired"><i class="fa-solid fa-hourglass-end" aria-hidden="true"></i><span>Kedaluwarsa</span></div>');
      }
      if (cd) {
        cd.classList.remove('is-low');
        cd.classList.add('is-expired');
        cd.querySelector('[data-time]').textContent = 'Kedaluwarsa';
      }
      if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.insertAdjacentHTML('beforebegin', '<button type="button" class="btn btn-primary btn-block" data-regenerate><i class="fa-solid fa-rotate" aria-hidden="true"></i> Buat Ulang QRIS</button>');
      }
      BK.components.toast.warning('Kode QRIS sudah kedaluwarsa. Buat ulang untuk melanjutkan.');
    }

    function tick() {
      const cd = detail.querySelector('.countdown');
      // Hentikan timer bila komponen sudah dilepas atau halaman berganti
      if (destroyed || !root.isConnected || !cd) { stopTimer(); return; }
      const left = qris.expiresAt - Date.now();
      if (left <= 0) { expireQris(); return; }
      const s = Math.ceil(left / 1000);
      cd.querySelector('[data-time]').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      cd.classList.toggle('is-low', s <= 60);
    }

    function startQris() {
      stopTimer();
      qris.ref = generators.randomString(10);
      qris.expiresAt = Date.now() + payments.qrisDurationMs;
      qris.expired = false;
      sel.reference = qris.ref;

      detail.innerHTML = `
        <div class="qris-box">
          <div class="qris-frame" data-qr-frame></div>
          <p class="qris-label">Scan dengan e-wallet atau m-banking apa saja</p>
          <span class="countdown" role="timer" aria-label="Sisa waktu pembayaran QRIS">
            <i class="fa-regular fa-clock" aria-hidden="true"></i><span data-time>05:00</span>
          </span>
          <button type="button" class="btn btn-outline btn-block" data-confirm>
            <i class="fa-solid fa-circle-check" aria-hidden="true"></i> Saya Sudah Bayar
          </button>
        </div>`;
      drawQr();
      tick();
      timer = setInterval(tick, 1000);
      emit();
    }

    /* ---------- Teller / Kasir ---------- */
    function renderTeller() {
      if (!cache.teller) cache.teller = generators.paymentCode();
      sel.reference = cache.teller;
      detail.innerHTML = `
        <h4 class="method-detail__title">Tunjukkan kode ini ke petugas</h4>
        <span class="teller-code" aria-label="Kode pembayaran ${esc(cache.teller.split('').join(' '))}">${esc(cache.teller)}</span>
        <h4 class="method-detail__title">Lokasi kantor layanan</h4>
        <ul class="office-list">
          ${payments.tellerLocations.map((l) => `
            <li>
              <i class="fa-solid fa-location-dot" aria-hidden="true"></i>
              <div><strong>${esc(l.name)}</strong><span>${esc(l.address)}</span><span>${esc(l.hours)}</span></div>
            </li>`).join('')}
        </ul>
        <button type="button" class="btn btn-outline btn-block" data-confirm>
          <i class="fa-solid fa-circle-check" aria-hidden="true"></i> Sudah Bayar di Kasir
        </button>`;
    }

    /* ---------- Pilih metode ---------- */
    function selectMethod(id) {
      stopTimer();
      sel.method = id;
      sel.bank = null;
      sel.reference = null;
      list.classList.remove('is-error');
      detail.hidden = false;

      if (id === 'va') renderVa();
      else if (id === 'qris') startQris();
      else if (id === 'teller') renderTeller();

      emit();
    }

    /** Cek apakah pembayaran siap diproses. Bila belum: toast error + highlight area bermasalah */
    function validate() {
      const toast = BK.components.toast;
      if (!sel.method) {
        flash(list);
        toast.error('Pilih metode pembayaran dulu ya.');
        return false;
      }
      if (sel.method === 'va' && !sel.bank) {
        flash(detail);
        toast.error('Pilih bank untuk Virtual Account dulu.');
        return false;
      }
      if (sel.method === 'qris' && qris.expired) {
        flash(detail);
        toast.error('Kode QRIS sudah kedaluwarsa. Buat ulang dulu.');
        return false;
      }
      return true;
    }

    function reset() {
      stopTimer();
      sel.method = null;
      sel.bank = null;
      sel.reference = null;
      cache.va = {};
      cache.teller = null;
      pmEl.querySelectorAll('input[type="radio"]').forEach((r) => { r.checked = false; });
      detail.hidden = true;
      detail.innerHTML = '';
      emit();
    }

    function destroy() {
      destroyed = true;
      stopTimer();
      root.innerHTML = '';
    }

    /* ---------- Event ---------- */
    delegate(pmEl, 'change', 'input[type="radio"]', (e, input) => selectMethod(input.value));
    delegate(pmEl, 'click', '.bank-btn', (e, btn) => selectBank(btn.dataset.bank));
    delegate(pmEl, 'click', '[data-regenerate]', () => startQris());
    delegate(pmEl, 'click', '[data-confirm]', (e, btn) => { if (!btn.disabled) onConfirm(); });

    delegate(pmEl, 'click', '[data-copy]', async (e, btn) => {
      const ok = await copyText(btn.dataset.copy);
      if (ok) {
        BK.components.toast.success('Nomor Virtual Account disalin.');
        btn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Tersalin';
        setTimeout(() => { if (btn.isConnected) btn.innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i> Salin'; }, 1500);
      } else {
        BK.components.toast.error('Gagal menyalin. Salin nomornya secara manual ya.');
      }
    });

    delegate(pmEl, 'click', '.accordion__trigger', (e, btn) => {
      const item = btn.closest('.accordion__item');
      const open = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
    });

    return { getSelection, validate, reset, destroy };
  }

  /** Buat dan simpan transaksi (simulasi API 800-1500 ms dengan overlay loading).
      selection = hasil pm.getSelection(). details.rows & details.breakdown dipakai struk (lihat receipt.js).
      Mengembalikan objek transaksi yang sudah tersimpan di state/localStorage. */
  async function process({ category, description, amount, selection, details = {}, text = 'Memproses pembayaran...' }) {
    const { state } = BK.core;
    const existingIds = state.get('transactions').map((t) => t.id);

    const trx = await delay.withSpinner(text, () => ({
      id: generators.transactionId(existingIds),
      createdAt: generators.nowISO(),
      category,
      description,
      method: selection.method,
      bank: selection.bank || undefined,
      amount,
      adminFee: selection.adminFee,
      total: amount + selection.adminFee,
      status: 'lunas',
      details: Object.assign({ reference: selection.reference }, details),
    }));

    state.addTransaction(trx);
    return trx;
  }

  BK.components.paymentMethod = { mount, process, label, refLabel };
})(window.BK);