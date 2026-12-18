/* components/toast.js - notifikasi singkat. Pakai: toast.success('...'), toast.error('...'), toast.show('...', 'info', 4000) */
(function (BK) {
  'use strict';

  const { $, esc } = BK.utils.dom;
  const ICONS = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
  const MAX_VISIBLE = 4;

  function remove(node) {
    if (!node || node.dataset.leaving) return;
    node.dataset.leaving = '1';
    node.classList.add('toast--out');
    setTimeout(() => node.remove(), 200);
  }

  function show(message, type = 'info', duration = 3500) {
    const root = $('#toast-root');
    while (root.children.length >= MAX_VISIBLE) root.firstElementChild.remove();

    const node = document.createElement('div');
    node.className = `toast toast--${type}`;
    node.setAttribute('role', type === 'error' ? 'alert' : 'status');
    node.innerHTML = `
      <i class="fa-solid ${ICONS[type] || ICONS.info}" aria-hidden="true"></i>
      <p>${esc(message)}</p>
      <button type="button" class="toast__close" aria-label="Tutup notifikasi"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>`;
    node.querySelector('.toast__close').addEventListener('click', () => remove(node));
    root.appendChild(node);

    if (duration > 0) setTimeout(() => remove(node), duration);
    return node;
  }

  BK.components.toast = {
    show,
    success: (msg, ms) => show(msg, 'success', ms),
    error: (msg, ms) => show(msg, 'error', ms ?? 5000),
    info: (msg, ms) => show(msg, 'info', ms),
    warning: (msg, ms) => show(msg, 'warning', ms),
  };
})(window.BK);
