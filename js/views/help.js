/* views/help.js - halaman Bantuan: FAQ berbentuk accordion + info kontak simulasi. */
(function (BK) {
  'use strict';

  const { $, esc, delegate } = BK.utils.dom;
  const { items, contact } = BK.data.faq;

  function render() {
    return `
      <div id="help-page" class="layout-2col">
        <section class="card" aria-labelledby="faq-title">
          <h3 class="section-title" id="faq-title"><i class="fa-solid fa-circle-question" aria-hidden="true"></i> Pertanyaan yang sering diajukan</h3>
          <div class="accordion">
            ${items.map((it, i) => `
              <div class="accordion__item ${i === 0 ? 'is-open' : ''}">
                <button type="button" class="accordion__trigger" id="faq-btn-${i}" aria-expanded="${i === 0}" aria-controls="faq-panel-${i}">
                  <span>${esc(it.q)}</span>
                  <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
                </button>
                <div class="accordion__panel" id="faq-panel-${i}" role="region" aria-labelledby="faq-btn-${i}">
                  <p class="mb-0">${esc(it.a)}</p>
                </div>
              </div>`).join('')}
          </div>
        </section>

        <aside class="sticky-side" aria-label="Kontak bantuan">
          <section class="card">
            <h3 class="card__title">Butuh bantuan lain?</h3>
            <ul class="contact-list">
              <li><i class="fa-solid fa-envelope" aria-hidden="true"></i><div><strong>Email</strong><span>${esc(contact.email)}</span></div></li>
              <li><i class="fa-solid fa-phone" aria-hidden="true"></i><div><strong>Telepon</strong><span>${esc(contact.phone)}</span></div></li>
              <li><i class="fa-brands fa-whatsapp" aria-hidden="true"></i><div><strong>WhatsApp</strong><span>${esc(contact.whatsapp)}</span></div></li>
              <li><i class="fa-solid fa-clock" aria-hidden="true"></i><div><strong>Jam layanan</strong><span>${esc(contact.hours)}</span></div></li>
            </ul>
            <p class="field-hint mt-16 mb-0">${esc(contact.note)}</p>
          </section>
        </aside>
      </div>`;
  }

  function init(root) {
    const page = $('#help-page', root);
    delegate(page, 'click', '.accordion__trigger', (e, btn) => {
      const item = btn.closest('.accordion__item');
      const open = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
    });
  }

  BK.views.help = { render, init };
})(window.BK);