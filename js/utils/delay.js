/* utils/delay.js - simulasi latensi API (setTimeout 800-1500 ms) berbasis Promise */
(function (BK) {
  'use strict';

  const MIN_MS = 800;
  const MAX_MS = 1500;

  /** Tunggu sekian milidetik. Pakai: await delay.wait(500) */
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /** Angka acak bulat antara min dan max (inklusif) */
  const randomMs = (min = MIN_MS, max = MAX_MS) => Math.floor(Math.random() * (max - min + 1)) + min;

  /** Simulasi panggilan API: tunggu 800-1500 ms lalu kembalikan nilai.
      Contoh: const bill = await delay.simulate(() => cariTagihan(no)); */
  async function simulate(result, min = MIN_MS, max = MAX_MS) {
    await wait(randomMs(min, max));
    return typeof result === 'function' ? result() : result;
  }

  /** Jalankan fungsi async dengan overlay loading layar penuh, pasti di-hide walau error.
      Contoh: await delay.withSpinner('Memproses pembayaran...', () => bayar()); */
  async function withSpinner(text, task) {
    const { spinner } = BK.components;
    spinner.show(text);
    try {
      return await simulate(task);
    } finally {
      spinner.hide();
    }
  }

  BK.utils.delay = { wait, randomMs, simulate, withSpinner, MIN_MS, MAX_MS };
})(window.BK);