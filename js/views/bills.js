/* views/bills.js - halaman Bayar Tagihan (PLN, PDAM, Internet, Seminar).
   Alur: input nomor -> Cek Tagihan -> hasil -> pilih metode -> Bayar Sekarang -> struk.
   Bisa dibuka langsung ke tab tertentu: #/tagihan?kategori=pdam */
(function (BK) {
  'use strict';

  const { $, esc, delegate } = BK.utils.dom;
  const { rupiah, tanggal } = BK.utils.format;
  const { validators, delay } = BK.utils;
  const { state } = BK.core;
  const { bills } = BK.data;

  const BTN_CHECK = '<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i> Cek Tagihan';

  // State lokal halaman
  let page = null; // elemen #bills-page
  let category = 'pln'; // tab aktif
  let bill = null; // tagihan yang sedang ditampilkan dan siap dibayar
  let pm = null; // instance komponen metode pembayaran
  let validate = null; // fungsi validasi field nomor (hasil bindField)
  let checking = false;
  let paying = false;
  let checkToken = 0; // penanda agar hasil cek yang sudah basi diabaikan

  const getCat = () => bills.categories.find((c) => c.id === category);
  const isSeminar = () => category === 'seminar';
  const baseLabel = () => (isSeminar() ? 'Harga tiket' : 'Tagihan pokok');
  const labels = () => (isSeminar() ? { place: 'Acara', period: 'Tanggal acara' } : { place: 'Alamat', period: 'Periode' });

  const kvRow = (label, value, cls = '') => `<div class="kv__row ${cls}"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;

  /* ---------- Template HTML ---------- */

  function tabsHtml() {
    return bills.categories.map((c) => `
      <button type="button" class="tab" role="tab" id="tab-${c.id}" data-cat="${c.id}"
        aria-selected="${c.id === category}" aria-controls="bills-panel" tabindex="${c.id === category ? 0 : -1}">
        <i class="fa-solid ${c.icon}" aria-hidden="true"></i> ${esc(c.label)}
      </button>`).join('');
  }

  function panelHtml() {
    const c = getCat();
    return `
      <div class="stack">
        <section class="card" aria-labelledby="bill-form-title">
          <h3 class="section-title" id="bill-form-title"><i class="fa-solid ${c.icon}" aria-hidden="true"></i> Cek Tagihan ${esc(c.label)}</h3>
          <div class="category-hint">
            <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
            <span>Format: ${esc(c.hint)}. Ini data simulasi, pakai nomor contoh di bawah kolom isian.</span>
          </div>
          <form id="bill-form" class="inline-form" novalidate>
            <div class="form-group">
              <label for="bill-number">${esc(c.numberLabel)}</label>
              <div class="input-group">
                <i class="fa-solid fa-hashtag" aria-hidden="true"></i>
                <input class="input" id="bill-number" type="text" inputmode="${isSeminar() ? 'text' : 'numeric'}" maxlength="20"
                  autocomplete="off" placeholder="${esc(c.placeholder)}" aria-describedby="bill-number-error">
              </div>
              <p class="field-error" id="bill-number-error" role="alert"></p>
            </div>
            <button type="submit" class="btn btn-primary" id="bill-check">${BTN_CHECK}</button>
          </form>
          <div class="chip-row" aria-label="Contoh nomor">
            <span class="field-hint">Coba:</span>
            ${c.examples.map((n) => `<button type="button" class="chip" data-example="${esc(n)}">${esc(n)}</button>`).join('')}
          </div>
          <div id="bill-result" aria-live="polite"></div>
        </section>

        <section class="card" id="bill-method-card" hidden aria-labelledby="bill-method-title">
          <h3 class="section-title" id="bill-method-title"><i class="fa-solid fa-wallet" aria-hidden="true"></i> Pilih Metode Pembayaran</h3>
          <div id="bill-pm"></div>
        </section>
      </div>
      <aside class="sticky-side" aria-label="Ringkasan pembayaran">
        <section class="card summary-card" id="bill-summary"></section>
      </aside>`;
  }

  /** Kartu hasil cek tagihan (belum lunas / lunas) */
  function resultHtml(b, paid) {
    const L = labels();
    return `
      <div class="bill-result ${paid ? 'bill-result--paid' : ''}" style="margin-top:18px">
        <div class="bill-result__head">
          <div>
            <p class="bill-result__name">${esc(b.name)}</p>
            <p class="bill-result__id">${esc(b.number)}</p>
          </div>
          ${paid
            ? '<span class="badge badge-success"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> Lunas</span>'
            : b.penalty > 0
              ? '<span class="badge badge-danger"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> Kena denda</span>'
              : '<span class="badge badge-warning">Belum lunas</span>'}
        </div>
        <dl class="kv">
          ${kvRow('Layanan', b.service)}
          ${kvRow(L.place, b.address)}
          ${kvRow(L.period, b.period)}
          ${kvRow(baseLabel(), rupiah(b.amount))}
          ${b.penalty > 0 ? kvRow('Denda keterlambatan', rupiah(b.penalty), 'kv__row--danger') : ''}
          ${kvRow('Jatuh tempo', tanggal(b.dueDate))}
          <div class="kv__row kv__row--total"><dt>Total tagihan</dt><dd>${esc(rupiah(bills.total(b)))}</dd></div>
        </dl>
        ${paid ? '<p class="field-hint" style="margin-top:12px"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> Tagihan ini sudah lunas. Tidak ada yang perlu dibayar.</p>' : ''}
      </div>`;
  }

  function notFoundHtml() {
    return `
      <div class="empty-state" style="margin-top:12px">
        <i class="fa-solid fa-magnifying-glass-minus" aria-hidden="true"></i>
        <h3>${esc(getCat().numberLabel)} tidak ditemukan</h3>
        <p>Periksa lagi nomornya, atau klik salah satu nomor contoh di atas.</p>
      </div>`;
  }

  function summaryHtml() {
    const title = '<h3 class="card__title"><i class="fa-solid fa-receipt" aria-hidden="true"></i> Ringkasan Pembayaran</h3>';
    if (!bill) {
      return `${title}
        <div class="summary-empty">
          <i class="fa-solid fa-file-invoice" aria-hidden="true"></i>
          <p>Cek tagihan dulu untuk melihat ringkasan pembayaran.</p>
        </div>`;
    }
    const sel = pm ? pm.getSelection() : null;
    const fee = sel ? sel.adminFee : 0;
    return `${title}
      <dl class="kv">
        ${kvRow('Layanan', bill.service)}
        ${kvRow('Pelanggan', bill.name)}
        ${kvRow(baseLabel(), rupiah(bill.amount))}
        ${bill.penalty > 0 ? kvRow('Denda', rupiah(bill.penalty), 'kv__row--danger') : ''}
        ${kvRow('Metode', sel ? BK.components.paymentMethod.label(sel) : 'Belum dipilih')}
        ${kvRow('Biaya admin', sel ? (fee ? rupiah(fee) : 'Gratis') : '-')}
        <div class="kv__row kv__row--total"><dt>Total bayar</dt><dd>${esc(rupiah(bills.total(bill) + fee))}</dd></div>
      </dl>
      <button type="button" class="btn btn-primary btn-lg btn-block" id="bill-pay" ${paying ? 'disabled' : ''}>
        <i class="fa-solid fa-lock" aria-hidden="true"></i> Bayar Sekarang
      </button>`;
  }

  /* ---------- Pembaruan tampilan ---------- */

  function renderSummary() {
    const box = page && $('#bill-summary', page);
    if (box) box.innerHTML = summaryHtml();
  }

  /** Kosongkan hasil cek, batalkan pengecekan yang sedang jalan, dan lepas komponen metode */
  function resetResult() {
    checkToken += 1;
    if (checking) {
      checking = false;
      const btn = $('#bill-check', page);
      if (btn) { btn.disabled = false; btn.innerHTML = BTN_CHECK; }
    }
    if (pm) { pm.destroy(); pm = null; }
    bill = null;
    $('#bill-result', page).innerHTML = '';
    $('#bill-method-card', page).hidden = true;
    renderSummary();
  }

  function showMethodCard() {
    $('#bill-method-card', page).hidden = false;
    pm = BK.components.paymentMethod.mount($('#bill-pm', page), {
      getAmount: () => bills.total(bill),
      onChange: renderSummary,
      onConfirm: pay, // tombol simulasi "Saya Sudah Transfer/Bayar" langsung memproses pembayaran
    });
  }

  /* ---------- Data transaksi ---------- */

  const describe = (b) => (isSeminar() ? `${b.service} - ${b.address}` : `${getCat().label} ${b.period} a.n. ${b.name}`);

  function detailsOf(b) {
    const L = labels();
    return {
      billId: b.billId,
      customerNumber: b.number,
      customerName: b.name,
      rows: [
        { label: isSeminar() ? 'Kode pendaftaran' : 'No. pelanggan', value: b.number },
        { label: 'Nama', value: b.name },
        { label: L.place, value: b.address },
        { label: 'Layanan', value: b.service },
        { label: L.period, value: b.period },
        { label: 'Jatuh tempo', value: tanggal(b.dueDate) },
      ],
      breakdown: [{ label: baseLabel(), amount: b.amount }].concat(b.penalty > 0 ? [{ label: 'Denda keterlambatan', amount: b.penalty }] : []),
    };
  }

  /* ---------- Aksi ---------- */

  async function onCheck(e) {
    e.preventDefault();
    if (checking) return;
    const input = $('#bill-number', page);
    const res = validate();
    if (!res.valid) { input.focus(); return; }

    resetResult();
    const token = checkToken;
    checking = true;
    const btn = $('#bill-check', page);
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Memeriksa...';
    const resultBox = $('#bill-result', page);
    resultBox.innerHTML = BK.components.spinner.inline('Mencari tagihan...');

    const found = await delay.simulate(() => bills.find(category, res.value));
    if (token !== checkToken) return; // pengguna sudah ganti tab atau mengubah nomor

    checking = false;
    btn.disabled = false;
    btn.innerHTML = BTN_CHECK;

    if (!found) {
      validators.showResult(input, { valid: false, message: `${getCat().numberLabel} tidak ditemukan.`, value: res.value });
      resultBox.innerHTML = notFoundHtml();
      BK.components.toast.error(`${getCat().numberLabel} tidak ditemukan.`);
      return;
    }

    const paid = bills.isPaid(found, state.get('paidBills'));
    resultBox.innerHTML = resultHtml(found, paid);
    if (paid) {
      BK.components.toast.info('Tagihan ini sudah lunas.');
      return;
    }
    bill = found;
    showMethodCard();
    renderSummary();
  }

  async function pay() {
    if (!bill || paying) return;
    if (bills.isPaid(bill, state.get('paidBills'))) {
      BK.components.toast.info('Tagihan ini sudah lunas.');
      return;
    }
    if (!pm.validate()) return;

    const target = bill;
    const selection = pm.getSelection();
    paying = true;
    renderSummary();
    try {
      const trx = await BK.components.paymentMethod.process({
        category,
        description: describe(target),
        amount: bills.total(target),
        selection,
        details: detailsOf(target),
      });
      state.set('paidBills', Object.assign({}, state.get('paidBills'), { [target.billId]: trx.id }));
      finishPaid(target, trx);
    } catch (err) {
      console.error('[bills] pembayaran gagal', err);
      BK.components.toast.error('Pembayaran gagal diproses. Coba lagi ya.');
    } finally {
      paying = false;
      renderSummary();
    }
  }

  /** Setelah bayar: tagihan berubah jadi lunas, form metode dilepas, struk tampil */
  function finishPaid(target, trx) {
    if (pm) { pm.destroy(); pm = null; }
    bill = null;
    $('#bill-method-card', page).hidden = true;
    $('#bill-result', page).innerHTML = resultHtml(target, true);
    BK.components.receipt.show(trx, { success: true });
  }

  /** Ganti tab kategori */
  function setCategory(id) {
    if (id === category) return;
    resetResult();
    category = id;
    page.querySelectorAll('.tab').forEach((t) => {
      const on = t.dataset.cat === id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    const panel = $('#bills-panel', page);
    panel.setAttribute('aria-labelledby', `tab-${id}`);
    panel.innerHTML = panelHtml();
    bindPanel();
    renderSummary();
  }

  /** Pasang validasi & event pada isi panel (dipanggil setiap panel dirender ulang) */
  function bindPanel() {
    const input = $('#bill-number', page);
    validate = validators.bindField(input, (v) => validators.customerNumber(v, category));

    input.addEventListener('input', () => {
      if (isSeminar()) {
        const pos = input.selectionStart;
        input.value = input.value.toUpperCase();
        input.setSelectionRange(pos, pos);
      }
      // Nomor berubah -> hasil lama tidak berlaku lagi
      if (bill || $('#bill-result', page).innerHTML) resetResult();
    });
    $('#bill-form', page).addEventListener('submit', onCheck);
  }

  /* ---------- Render & init ---------- */

  function render() {
    const m = location.hash.match(/[?&]kategori=([\w-]+)/);
    category = m && bills.categories.some((c) => c.id === m[1]) ? m[1] : 'pln';
    bill = null;
    pm = null;
    checking = false;
    paying = false;

    return `
      <div id="bills-page">
        <div class="tabs" role="tablist" aria-label="Kategori tagihan">${tabsHtml()}</div>
        <div class="layout-2col" id="bills-panel" role="tabpanel" aria-labelledby="tab-${category}">${panelHtml()}</div>
      </div>`;
  }

  function init(root) {
    page = $('#bills-page', root);
    bindPanel();
    renderSummary();

    // Tab kategori (klik + navigasi panah keyboard)
    delegate(page, 'click', '.tab', (e, tab) => setCategory(tab.dataset.cat));
    page.querySelector('.tabs').addEventListener('keydown', (e) => {
      const ids = bills.categories.map((c) => c.id);
      let i = ids.indexOf(category);
      if (e.key === 'ArrowRight') i = (i + 1) % ids.length;
      else if (e.key === 'ArrowLeft') i = (i - 1 + ids.length) % ids.length;
      else if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = ids.length - 1;
      else return;
      e.preventDefault();
      setCategory(ids[i]);
      $(`#tab-${ids[i]}`, page).focus();
    });

    // Chip nomor contoh: isi otomatis lalu langsung cek
    delegate(page, 'click', '[data-example]', (e, chip) => {
      const input = $('#bill-number', page);
      input.value = chip.dataset.example;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      $('#bill-form', page).dispatchEvent(new Event('submit', { cancelable: true }));
    });

    delegate(page, 'click', '#bill-pay', pay);
  }

  /** Dipanggil router saat meninggalkan halaman: hentikan timer QRIS dan batalkan cek yang berjalan */
  function destroy() {
    checkToken += 1;
    if (pm) { pm.destroy(); pm = null; }
    page = null;
  }

  BK.views.bills = { render, init, destroy };
})(window.BK);