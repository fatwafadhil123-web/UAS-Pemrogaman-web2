/* utils/dom.js - helper DOM kecil: seleksi, escape HTML, buat elemen, event delegation */
(function (BK) {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /** Escape teks agar aman disisipkan ke innerHTML */
  const esc = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Buat elemen: el('div', { class: 'card', onclick: fn }, ['teks', childNode]) */
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([key, val]) => {
      if (val === false || val == null) return;
      if (key.startsWith('on') && typeof val === 'function') node.addEventListener(key.slice(2), val);
      else if (key === 'class') node.className = val;
      else node.setAttribute(key, val === true ? '' : val);
    });
    [].concat(children).forEach((child) => {
      if (child == null) return;
      node.append(child instanceof Node ? child : document.createTextNode(child));
    });
    return node;
  }

  /** Event delegation: pasang satu listener di root untuk banyak elemen anak */
  function delegate(root, eventName, selector, handler) {
    root.addEventListener(eventName, (e) => {
      const target = e.target.closest(selector);
      if (target && root.contains(target)) handler(e, target);
    });
  }

  BK.utils.dom = { $, $$, esc, el, delegate };
})(window.BK);
