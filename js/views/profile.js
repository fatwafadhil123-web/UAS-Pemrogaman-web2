/* views/profile.js - halaman Profil: login pura-pura (nama + NIM), top up saldo simulasi, reset semua data. */
(function (BK) {
  'use strict';

  const { $, esc, delegate } = BK.utils.dom;
  const { rupiah, initials } = BK.utils.format;
  const { validators } = BK.utils;
  const { state } = BK.core;
  const { toast, modal } = BK.components;

  const PRESETS = [50000, 100000, 250000, 500000, 1000000];
  let page = null;

  function heroHtml() {
    const u = state.get('user') || {};
    return `
      <span class="avatar avatar--xl" aria-hidden="true">${esc(initials(u.name))}</span>
      <div><h2>${esc(u.name || 'Pengguna')}</h2><p>NIM ${esc(u.nim || '-')}${u.prodi ? ` - ${esc(u.prodi)}` : ''}</p></div>`;
  }

  function render() {
    const u = state.get('user') || {};
    return `
      <div id="profile-page">
        <div class="profile-grid">
          <div>
            <div class="card profile-hero" id="p-hero">${heroHtml()}</div>
            <section class="card" aria-labelledby="p-form-title">
              <h3 class="section-title" id="p-form-title"><i class="fa-solid fa-user-pen" aria-hidden="true"></i> Data akun</h3>
              <p class="text-muted">Login di aplikasi ini hanya pura-pura. Data disimpan di browser kamu saja.</p>
              <form id="p-form" novalidate>
                <div class="form-group">
                  <label for="p-name">Nama lengkap</label>
                  <input class="input" id="p-name" type="text" maxlength="60" autocomplete="off" value="${esc(u.name || '')}" aria-describedby="p-name-error">
                  <p class="field-error" id="p-name-error" role="alert"></p>
                </div>
                <div class="form-group">
                  <label for="p-nim">NIM</label>
                  <input class="input" id="p-nim" type="text" inputmode="numeric" maxlength="14" autocomplete="off" value="${esc(u.nim || '')}" aria-describedby="p-nim-error">
                  <p class="field-error" id="p-nim-error" role="alert"></p>
                </div>
                <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Simpan data</button>
              </form>
            </section>
          </div>

          <div class="stack">
            <section class="card" aria-labelledby="p-bal-title">
              <h3 class="section-title" id="p-bal-title"><i class="fa-solid fa-wallet" aria-hidden="true"></i> Saldo simulasi</h3>
              <div class="balance-box"><small>Saldo saat ini</small><strong id="p-balance">${esc(rupiah(state.get('balance')))}</strong></div>
              <div class="topup-presets" role="group" aria-label="Nominal cepat">
                ${PRESETS.map((n) => `<button type="button" class="chip" data-preset="${n}">${esc(rupiah(n))}</button>`).join('')}
              </div>
              <form id="p-topup" novalidate>
                <div class="form-group">
                  <label for="p-amount">Nominal top up</label>
                  <input class="input" id="p-amount" type="text" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="Contoh: 200000" aria-describedby="p-amount-error">
                  <p class="field-error" id="p-amount-error" role="alert"></p>
                  <p class="field-hint">Minimal Rp10.000, maksimal Rp10.000.000. Saldo hanya tampilan, tidak terpotong saat bayar.</p>
                </div>
                <button type="submit" class="btn btn-primary btn-block"><i class="fa-solid fa-plus" aria-hidden="true"></i> Top up saldo</button>
              </form>
            </section>

            <section class="card danger-zone" aria-labelledby="p-danger-title">
              <h3 class="card__title" id="p-danger-title">Reset aplikasi</h3>
              <p>Menghapus profil, saldo, riwayat transaksi, status tagihan, dan pilihan tema. Aplikasi kembali seperti baru dibuka.</p>
              <button type="button" class="btn btn-danger" id="p-reset"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Reset semua data</button>
            </section>
          </div>
        </div>
      </div>`;
  }

  function onSaveProfile(e, check) {
    e.preventDefault();
    const name = check.name();
    const nim = check.nim();
    if (!name.valid) { $('#p-name', page).focus(); return; }
    if (!nim.valid) { $('#p-nim', page).focus(); return; }

    // Program studi diambil dari data SPP bila NIM dikenal, kalau tidak pakai yang lama
    const known = BK.data.spp.findStudent(nim.value);
    const old = state.get('user') || {};
    state.set('user', { name: name.value, nim: nim.value, prodi: known ? known.prodi : (old.prodi || '') });
    $('#p-hero', page).innerHTML = heroHtml();
    toast.success('Data akun disimpan.');
  }

  function onTopup(e, check, input) {
    e.preventDefault();
    const res = check();
    if (!res.valid) { input.focus(); return; }
    const next = state.get('balance') + Number(res.value);
    state.set('balance', next);
    $('#p-balance', page).textContent = rupiah(next);
    input.value = '';
    validators.clearResult(input);
    toast.success(`Saldo bertambah ${rupiah(Number(res.value))}.`);
  }

  function init(root) {
    page = $('#profile-page', root);

    const nameInput = $('#p-name', page);
    const nimInput = $('#p-nim', page);
    const check = {
      name: validators.bindField(nameInput, validators.personName),
      nim: validators.bindField(nimInput, validators.nim),
    };
    $('#p-form', page).addEventListener('submit', (e) => onSaveProfile(e, check));

    const amount = $('#p-amount', page);
    const checkAmount = validators.bindField(amount, validators.topupBalance);
    $('#p-topup', page).addEventListener('submit', (e) => onTopup(e, checkAmount, amount));
    delegate(page, 'click', '[data-preset]', (e, btn) => {
      amount.value = btn.dataset.preset;
      amount.dispatchEvent(new Event('input', { bubbles: true }));
      amount.focus();
    });

    $('#p-reset', page).addEventListener('click', async () => {
      const ok = await modal.confirm({
        title: 'Reset semua data?',
        message: 'Profil, saldo, riwayat, dan status tagihan akan kembali ke awal. Tindakan ini tidak bisa dibatalkan.',
        confirmText: 'Ya, reset',
        danger: true,
      });
      if (ok) state.reset(); // main.js otomatis memuat ulang tampilan dan menampilkan notifikasi
    });
  }

  function destroy() { page = null; }

  BK.views.profile = { render, init, destroy };
})(window.BK);