/* components/theme.js - toggle tema terang/gelap, pilihan disimpan di localStorage */
(function (BK) {
  'use strict';

  const { $ } = BK.utils.dom;
  const { state } = BK.core;

  function apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = $('#theme-toggle');
    if (!btn) return;
    const dark = theme === 'dark';
    btn.querySelector('i').className = 'fa-solid ' + (dark ? 'fa-sun' : 'fa-moon');
    btn.setAttribute('aria-pressed', String(dark));
    btn.setAttribute('aria-label', dark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap');
  }

  const current = () => document.documentElement.getAttribute('data-theme') || 'light';

  function toggle() {
    const next = current() === 'dark' ? 'light' : 'dark';
    state.set('theme', next);
    apply(next);
  }

  function init() {
    const saved = state.get('theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    apply(saved || (prefersDark ? 'dark' : 'light'));
    $('#theme-toggle').addEventListener('click', toggle);
  }

  BK.components.theme = { init, toggle, apply, current };
})(window.BK);
