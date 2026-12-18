/* components/modal.js - modal dengan focus trap, ESC, dan klik backdrop.
   Pakai: modal.open({ title, body, footer, size, dismissible, onClose }) / modal.close() / await modal.confirm({...})
   Elemen dengan atribut data-close di dalam modal otomatis menutupnya. */
(function (BK) {
  'use strict';

  const { $, esc } = BK.utils.dom;
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  let current = null;

  /** Buka modal. body & footer boleh string HTML (pastikan sudah di-escape) atau Node. */
  function open({ title = '', body = '', footer = '', size = 'md', dismissible = true, onClose = null } = {}) {
    if (current) close();

    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `
      <div class="modal modal--${size}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal__header">
          <h2 id="modal-title">${esc(title)}</h2>
          ${dismissible ? '<button type="button" class="icon-btn" data-close aria-label="Tutup"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>' : ''}
        </div>
        <div class="modal__body"></div>
        ${footer ? '<div class="modal__footer"></div>' : ''}
      </div>`;

    const fill = (selector, content) => {
      const target = wrap.querySelector(selector);
      if (!target) return;
      if (content instanceof Node) target.appendChild(content);
      else target.innerHTML = content;
    };
    fill('.modal__body', body);
    if (footer) fill('.modal__footer', footer);

    wrap.addEventListener('click', (e) => {
      if (e.target === wrap && dismissible) close();
      else if (e.target.closest('[data-close]')) close();
    });

    const modalEl = wrap.querySelector('.modal');
    current = { wrap, el: modalEl, dismissible, onClose, lastFocus: document.activeElement };
    $('#modal-root').appendChild(wrap);
    document.body.classList.add('modal-open');

    const first = modalEl.querySelector('.modal__body ' + FOCUSABLE) || modalEl.querySelector('.modal__footer ' + FOCUSABLE) || modalEl.querySelector(FOCUSABLE);
    (first || modalEl).focus();

    return { el: modalEl, close };
  }

  function close() {
    if (!current) return;
    const c = current;
    current = null;
    c.wrap.remove();
    document.body.classList.remove('modal-open');
    if (c.lastFocus && typeof c.lastFocus.focus === 'function') c.lastFocus.focus();
    if (typeof c.onClose === 'function') c.onClose();
  }

  /** Dialog konfirmasi. Mengembalikan Promise<boolean> */
  function confirm({ title = 'Konfirmasi', message = '', confirmText = 'Ya, lanjutkan', cancelText = 'Batal', danger = false } = {}) {
    return new Promise((resolve) => {
      let accepted = false;
      const m = open({
        title,
        size: 'sm',
        body: `<p class="mb-0">${esc(message)}</p>`,
        footer: `<button type="button" class="btn btn-ghost" data-close>${esc(cancelText)}</button>
                 <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm>${esc(confirmText)}</button>`,
        onClose: () => resolve(accepted),
      });
      m.el.querySelector('[data-confirm]').addEventListener('click', () => { accepted = true; close(); });
    });
  }

  // Satu listener global: ESC menutup, Tab dikunci di dalam modal
  document.addEventListener('keydown', (e) => {
    if (!current) return;
    if (e.key === 'Escape' && current.dismissible) {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      const items = Array.from(current.el.querySelectorAll(FOCUSABLE)).filter((n) => n.offsetParent !== null);
      if (!items.length) { e.preventDefault(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  BK.components.modal = { open, close, confirm };
})(window.BK);
