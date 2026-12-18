/* views/spp.js - halaman Biaya Kuliah / SPP.
   Alur: input NIM -> Lihat Tagihan Semester -> pilih cicilan (checkbox) -> pilih metode -> Bayar Sekarang -> struk.
   Bagian kedua: cek detail Kode Tagihan (15 digit). */
(function (BK) {
  'use strict';

  const { $, esc, delegate } = BK.utils.dom;
  const { rupiah, initials } = BK.utils.format;
  const { validators, delay } = BK.utils;
  const { state } = BK.core;
  const { spp } = BK.data;

  const BTN_NIM = '<i class="fa-solid fa-list-check" aria-hidden="true"></i> Lihat Tagihan Semester';
  const BTN_CODE = '<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i> Cek Kode Tagihan';

  // State lokal halaman
  let page = null; // elemen #spp-page
  let student = null; // mahasiswa yang sedang ditampilkan
  let selected = new Set(); // id cicilan yang dicentang
  let pm = null; // instance komponen metode pembayaran
  let validateNim = null;
  let validateCode = null;
  let loadingNim = false;
  let loadingCode = false;
  let paying = false;
  let nimToken = 0; // penanda agar hasil cek yang sudah basi diabaikan
  let codeToken = 0;

  const kvRow = (label, value, cls = '') => `<div class="kv__row ${cls}"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;

  /* ---------- Helper data ---------- */

  const isPaid = (item) => spp.isPaid(item, state.get('sppPaid'));
  const unpaidItems = () => (student ? student.installments.filter((it) => !isPaid(it)) : []);
  const selectedItems = () => (student ? student.installments.filter((it) => selected.has(it.id) && !isPaid(it)) : []);
  const sum = (items) => items.reduce((t, it) => t + it.amount, 0);
  const noList = (items) => items.map((it) => `ke-${it.no}`).join(', ');
  const statusBadge = (paid) => (paid
    ? '<span class="badge badge-success"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> Lunas</span>'
    : '<span class="badge badge-warning">Belum Lunas</span>');

  /* ---------- Template HTML ---------- */

  function pageHtml() {
    const nims = Object.keys(spp.students);
    return `
      <div id="spp-page" class="layout-2col">
        <div class="stack">
          <section class="card" aria-labelledby="nim-title">
            <h3 class="section-title" id="nim-title"><i class="fa-solid fa-id-card" aria-hidden="true"></i> Cek Tagihan Semester</h3>
            <div class="category-hint">
              <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
              <span>Masukkan NIM 12 digit. Ini data simulasi, pakai NIM contoh di bawah kolom isian.</span>
            </div>
            <form id="nim-form" class="inline-form" novalidate>
              <div class="form-group">
                <label for="spp-nim">NIM (Nomor Induk Mahasiswa)</label>
                <div class="input-group">
                  <i class="fa-solid fa-hashtag" aria-hidden="true"></i>
                  <input class="input" id="spp-nim" type="text" inputmode="numeric" maxlength="14" autocomplete="off"
                    placeholder="Contoh: 231011401061" aria-describedby="spp-nim-error">
                </div>
                <p class="field-error" id="spp-nim-error" role="alert"></p>
              </div>
              <button type="submit" class="btn btn-primary" id="nim-check">${BTN_NIM}</button>
            </form>
            <div class="chip-row" aria-label="Contoh NIM">
              <span class="field-hint">Coba:</span>
              ${nims.map((n) => `<button type="button" class="chip" data-example="${esc(n)}">${esc(n)}</button>`).join('')}
            </div>
            <div id="spp-result" aria-live="polite"></div>
          </section>

          <section class="card" id="spp-method-card" hidden aria-labelledby="spp-method-title">
            <h3 class="section-title" id="spp-method-title"><i class="fa-solid fa-wallet" aria-hidden="true"></i> Pilih Metode Pembayaran</h3>
            <div id="spp-pm"></div>
          </section>

          <section class="card" aria-labelledby="code-title">
            <h3 class="section-title" id="code-title"><i class="fa-solid fa-barcode" aria-hidden="true"></i> Cek Kode Tagihan</h3>
            <form id="code-form" class="inline-form" novalidate>
              <div class="form-group">
                <label for="spp-code">Kode tagihan (15 digit)</label>
                <div class="input-group">
                  <i class="fa-solid fa-hashtag" aria-hidden="true"></i>
                  <input class="input" id="spp-code" type="text" inputmode="numeric" maxlength="18" autocomplete="off"
                    placeholder="Contoh: 986248962486438" aria-describedby="spp-code-error">
                </div>
                <p class="field-error" id="spp-code-error" role="alert"></p>
              </div>
              <button type="submit" class="btn btn-outline" id="code-check">${BTN_CODE}</button>
            </form>
            <div class="chip-row" aria-label="Contoh kode tagihan">
              <span class="field-hint">Coba:</span>
              ${nims.map((n) => `<button type="button" class="chip" data-code-example="${esc(spp.students[n].bills[0].code)}">${esc(spp.students[n].bills[0].code)}</button>`).join('')}
            </div>
            <div id="spp-code-result" aria-live="polite"></div>
          </section>
        </div>
        <aside class="sticky-side" aria-label="Ringkasan pembayaran">
          <section class="card summary-card" id="spp-summary"></section>
        </aside>
      </div>`;
  }

  /** Kartu mahasiswa + tabel cicilan */
  function studentHtml() {
    const s = student;
    const unpaid = unpaidItems();
    const rows = s.installments.map((it) => {
      const paid = isPaid(it);
      const on = selected.has(it.id);
      return `
        <tr data-id="${esc(it.id)}" class="${paid ? 'is-paid' : ''} ${on ? 'is-selected' : ''}">
          <td data-label="No">${it.no}</td>
          <td data-label="Deskripsi">${esc(it.description)}</td>
          <td class="col-amount" data-label="Jumlah">${esc(rupiah(it.amount))}</td>
          <td data-label="Status">${statusBadge(paid)}</td>
          <td class="col-check" data-label="Pilih">
            <input type="checkbox" class="check" data-check="${esc(it.id)}" aria-label="Pilih cicilan ke-${it.no}" ${paid ? 'disabled' : ''} ${on ? 'checked' : ''}>
          </td>
        </tr>`;
    }).join('');

    return `
      <div style="margin-top:18px">
        <div class="student-card">
          <span class="avatar" aria-hidden="true">${esc(initials(s.name))}</span>
          <div><strong>${esc(s.name)}</strong><span>${esc(s.nim)} - ${esc(s.prodi)}</span></div>
          <span class="badge badge-info" style="margin-left:auto">Semester ${esc(s.semester)}</span>
        </div>
        ${unpaid.length ? '' : `
          <div class="bill-result bill-result--paid" style="margin-bottom:16px">
            <p class="mb-0"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> Semua cicilan semester ini sudah lunas. Tidak ada yang perlu dibayar.</p>
          </div>`}
        <label class="select-all">
          <input type="checkbox" class="check" id="spp-all" ${unpaid.length ? '' : 'disabled'}>
          Pilih semua yang belum lunas
        </label>
        <div class="table-wrap">
          <table class="table table--installment">
            <caption class="sr-only">Daftar cicilan SPP ${esc(s.name)}</caption>
            <thead><tr><th scope="col">No</th><th scope="col">Deskripsi</th><th scope="col">Jumlah</th><th scope="col">Status</th><th scope="col" class="col-check">Pilih</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <div class="pay-bar">
          <div class="pay-bar__total"><small>Total dipilih</small><strong id="spp-bar-total">Rp0</strong></div>
          <span class="text-muted" id="spp-bar-count"></span>
        </div>
      </div>`;
  }

  function notFoundHtml(nim) {
    return `
      <div class="empty-state" style="margin-top:12px">
        <i class="fa-solid fa-user-slash" aria-hidden="true"></i>
        <h3>NIM ${esc(nim)} tidak terdaftar</h3>
        <p>Periksa lagi NIM-nya, atau klik salah satu NIM contoh di atas.</p>
      </div>`;
  }

  function summaryHtml() {
    const title = '<h3 class="card__title"><i class="fa-solid fa-receipt" aria-hidden="true"></i> Ringkasan Pembayaran</h3>';
    if (!student) {
      return `${title}
        <div class="summary-empty">
          <i class="fa-solid fa-graduation-cap" aria-hidden="true"></i>
          <p>Cek NIM dulu untuk melihat tagihan semester.</p>
        </div>`;
    }
    if (!unpaidItems().length) {
      return `${title}
        <div class="summary-empty">
          <i class="fa-solid fa-circle-check" aria-hidden="true"></i>
          <p>Semua cicilan ${esc(student.name)} sudah lunas.</p>
        </div>`;
    }
    const items = selectedItems();
    const subtotal = sum(items);
    const sel = pm ? pm.getSelection() : null;
    const fee = sel && items.length ? sel.adminFee : 0;
    return `${title}
      <dl class="kv">
        ${kvRow('Mahasiswa', student.name)}
        ${kvRow('NIM', student.nim)}
        ${kvRow('Cicilan dipilih', items.length ? noList(items) : 'Belum dipilih')}
        ${kvRow('Subtotal', rupiah(subtotal))}
        ${kvRow('Metode', sel ? BK.components.paymentMethod.label(sel) : 'Belum dipilih')}
        ${kvRow('Biaya admin', sel ? (fee ? rupiah(fee) : 'Gratis') : '-')}
        <div class="kv__row kv__row--total"><dt>Total bayar</dt><dd>${esc(rupiah(subtotal + fee))}</dd></div>
      </dl>
      <button type="button" class="btn btn-primary btn-lg btn-block" id="spp-pay" ${paying ? 'disabled' : ''}>
        <i class="fa-solid fa-lock" aria-hidden="true"></i> Bayar Sekarang
      </button>`;
  }

  function codeResultHtml(b) {
    return `
      <dl class="code-result" style="margin-top:18px">
        <div><dt>Kode tagihan</dt><dd class="mono">${esc(b.code)}</dd></div>
        <div><dt>Tagihan</dt><dd>${esc(b.name)}</dd></div>
        <div><dt>Semester</dt><dd>${esc(b.semester)}</dd></div>
        <div><dt>Status</dt><dd>${statusBadge(b.status === 'lunas')}</dd></div>
      </dl>
      <p class="field-hint">Atas nama ${esc(b.studentName)} (${esc(b.nim)}).</p>`;
  }

  function codeNotFoundHtml() {
    return `
      <div class="empty-state" style="margin-top:12px">
        <i class="fa-solid fa-magnifying-glass-minus" aria-hidden="true"></i>
        <h3>Kode tagihan tidak ditemukan</h3>
        <p>Periksa lagi kodenya, atau klik salah satu kode contoh di atas.</p>
      </div>`;
  }

  /* ---------- Pembaruan tampilan ---------- */

  function renderSummary() {
    const box = page && $('#spp-summary', page);
    if (box) box.innerHTML = summaryHtml();
  }

  /** Samakan tampilan tabel dengan isi `selected` tanpa membangun ulang tabel (fokus keyboard tidak hilang) */
  function syncSelection() {
    if (!page || !student) return;
    page.querySelectorAll('tr[data-id]').forEach((tr) => {
      const on = selected.has(tr.dataset.id);
      tr.classList.toggle('is-selected', on);
      const box = tr.querySelector('input[type="checkbox"]');
      if (box) box.checked = on;
    });
    const unpaid = unpaidItems();
    const chosen = selectedItems();
    const all = $('#spp-all', page);
    if (all) {
      all.checked = unpaid.length > 0 && chosen.length === unpaid.length;
      all.indeterminate = chosen.length > 0 && chosen.length < unpaid.length;
    }
    const totalEl = $('#spp-bar-total', page);
    if (totalEl) totalEl.textContent = rupiah(sum(chosen));
    const countEl = $('#spp-bar-count', page);
    if (countEl) countEl.textContent = chosen.length ? `${chosen.length} cicilan dipilih` : 'Belum ada cicilan dipilih';

    // Nominal berubah -> QR lama tidak berlaku lagi
    const sel = pm && pm.getSelection();
    if (sel && sel.method === 'qris') pm.reset();
    renderSummary();
  }

  function toggle(id, on) {
    const item = student && student.installments.find((it) => it.id === id);
    if (!item || isPaid(item)) return;
    if (on) selected.add(id); else selected.delete(id);
    syncSelection();
  }

  /** Kosongkan hasil NIM, batalkan pengecekan yang berjalan, lepas komponen metode */
  function resetStudent() {
    nimToken += 1;
    if (loadingNim) {
      loadingNim = false;
      const btn = $('#nim-check', page);
      if (btn) { btn.disabled = false; btn.innerHTML = BTN_NIM; }
    }
    if (pm) { pm.destroy(); pm = null; }
    student = null;
    selected = new Set();
    $('#spp-result', page).innerHTML = '';
    $('#spp-method-card', page).hidden = true;
    renderSummary();
  }

  function showStudent(found) {
    student = found;
    selected = new Set();
    $('#spp-result', page).innerHTML = studentHtml();
    if (unpaidItems().length) {
      $('#spp-method-card', page).hidden = false;
      pm = BK.components.paymentMethod.mount($('#spp-pm', page), {
        getAmount: () => sum(selectedItems()),
        onChange: renderSummary,
        onConfirm: pay, // tombol simulasi "Saya Sudah Transfer/Bayar" langsung memproses pembayaran
      });
    } else {
      BK.components.toast.info('Semua cicilan semester ini sudah lunas.');
    }
    syncSelection();
  }

  /* ---------- Aksi ---------- */

  async function onNimCheck(e) {
    e.preventDefault();
    if (loadingNim) return;
    const input = $('#spp-nim', page);
    const res = validateNim();
    if (!res.valid) { input.focus(); return; }

    resetStudent();
    const token = nimToken;
    loadingNim = true;
    const btn = $('#nim-check', page);
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Memeriksa...';
    const box = $('#spp-result', page);
    box.innerHTML = BK.components.spinner.inline('Mencari tagihan...');

    const found = await delay.simulate(() => spp.findStudent(res.value));
    if (token !== nimToken) return; // pengguna sudah mengubah NIM atau meninggalkan halaman

    loadingNim = false;
    btn.disabled = false;
    btn.innerHTML = BTN_NIM;

    if (!found) {
      validators.showResult(input, { valid: false, message: 'NIM tidak terdaftar.', value: res.value });
      box.innerHTML = notFoundHtml(res.value);
      BK.components.toast.error('NIM tidak terdaftar.');
      return;
    }
    showStudent(found);
  }

  async function onCodeCheck(e) {
    e.preventDefault();
    if (loadingCode) return;
    const input = $('#spp-code', page);
    const res = validateCode();
    if (!res.valid) { input.focus(); return; }

    codeToken += 1;
    const token = codeToken;
    loadingCode = true;
    const btn = $('#code-check', page);
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Memeriksa...';
    const box = $('#spp-code-result', page);
    box.innerHTML = BK.components.spinner.inline('Mencari kode tagihan...');

    const found = await delay.simulate(() => spp.findBill(res.value));
    if (token !== codeToken) return;

    loadingCode = false;
    btn.disabled = false;
    btn.innerHTML = BTN_CODE;

    if (!found) {
      validators.showResult(input, { valid: false, message: 'Kode tagihan tidak ditemukan.', value: res.value });
      box.innerHTML = codeNotFoundHtml();
      BK.components.toast.error('Kode tagihan tidak ditemukan.');
      return;
    }
    box.innerHTML = codeResultHtml(found);
  }

  async function pay() {
    if (!student || paying) return;
    const items = selectedItems();
    if (!items.length) {
      BK.components.toast.error('Pilih minimal satu cicilan yang mau dibayar.');
      const first = page.querySelector('input[data-check]:not(:disabled)');
      if (first) first.focus();
      return;
    }
    if (!pm || !pm.validate()) return;

    const selection = pm.getSelection();
    const s = student;
    paying = true;
    renderSummary();
    try {
      const trx = await BK.components.paymentMethod.process({
        category: 'spp',
        description: `SPP Semester ${s.semester} - Cicilan ${noList(items)} a.n. ${s.name}`,
        amount: sum(items),
        selection,
        details: {
          nim: s.nim,
          installmentIds: items.map((it) => it.id),
          rows: [
            { label: 'NIM', value: s.nim },
            { label: 'Nama', value: s.name },
            { label: 'Program studi', value: s.prodi },
            { label: 'Semester', value: s.semester },
            { label: 'Cicilan dibayar', value: noList(items) },
          ],
          breakdown: items.map((it) => ({ label: `Cicilan ke-${it.no}`, amount: it.amount })),
        },
      });

      // Tandai cicilan lunas (persisten di localStorage)
      const paidMap = Object.assign({}, state.get('sppPaid'));
      items.forEach((it) => { paidMap[it.id] = trx.id; });
      state.set('sppPaid', paidMap);

      selected = new Set();
      if (pm) pm.reset();
      $('#spp-result', page).innerHTML = studentHtml();
      if (!unpaidItems().length) {
        if (pm) { pm.destroy(); pm = null; }
        $('#spp-method-card', page).hidden = true;
      }
      syncSelection();
      BK.components.receipt.show(trx, { success: true });
    } catch (err) {
      console.error('[spp] pembayaran gagal', err);
      BK.components.toast.error('Pembayaran gagal diproses. Coba lagi ya.');
    } finally {
      paying = false;
      renderSummary();
    }
  }

  /* ---------- Render & init ---------- */

  function render() {
    student = null;
    selected = new Set();
    pm = null;
    loadingNim = false;
    loadingCode = false;
    paying = false;
    return pageHtml();
  }

  function init(root) {
    page = $('#spp-page', root);

    const nimInput = $('#spp-nim', page);
    validateNim = validators.bindField(nimInput, validators.nim);
    nimInput.addEventListener('input', () => {
      // NIM berubah -> hasil lama tidak berlaku lagi
      if (student || $('#spp-result', page).innerHTML) resetStudent();
    });

    const codeInput = $('#spp-code', page);
    validateCode = validators.bindField(codeInput, validators.billCode);
    codeInput.addEventListener('input', () => {
      codeToken += 1;
      $('#spp-code-result', page).innerHTML = '';
    });

    $('#nim-form', page).addEventListener('submit', onNimCheck);
    $('#code-form', page).addEventListener('submit', onCodeCheck);

    // Chip contoh: isi otomatis lalu langsung cek
    delegate(page, 'click', '[data-example]', (e, chip) => {
      nimInput.value = chip.dataset.example;
      nimInput.dispatchEvent(new Event('input', { bubbles: true }));
      $('#nim-form', page).dispatchEvent(new Event('submit', { cancelable: true }));
    });
    delegate(page, 'click', '[data-code-example]', (e, chip) => {
      codeInput.value = chip.dataset.codeExample;
      codeInput.dispatchEvent(new Event('input', { bubbles: true }));
      $('#code-form', page).dispatchEvent(new Event('submit', { cancelable: true }));
    });

    // Pilih cicilan: centang, klik baris, dan "pilih semua"
    delegate(page, 'change', 'input[data-check]', (e, box) => toggle(box.dataset.check, box.checked));
    delegate(page, 'click', 'tr[data-id]', (e, tr) => {
      if (e.target.closest('input')) return; // klik pada checkbox sudah ditangani event change
      toggle(tr.dataset.id, !selected.has(tr.dataset.id));
    });
    delegate(page, 'change', '#spp-all', (e, box) => {
      selected = new Set(box.checked ? unpaidItems().map((it) => it.id) : []);
      syncSelection();
    });

    delegate(page, 'click', '#spp-pay', pay);
    renderSummary();
  }

  /** Dipanggil router saat meninggalkan halaman: hentikan timer QRIS dan batalkan cek yang berjalan */
  function destroy() {
    nimToken += 1;
    codeToken += 1;
    if (pm) { pm.destroy(); pm = null; }
    page = null;
  }

  BK.views.spp = { render, init, destroy };
})(window.BK);