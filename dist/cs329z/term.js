// Inline pairs remain ordinary links when JavaScript or <dialog> is unavailable.
(() => {
  'use strict';
  const sheet = document.getElementById('term-sheet');
  if (!sheet || !sheet.showModal) return;
  const title = sheet.querySelector('h2');
  const more = sheet.querySelector('a');
  for (const link of document.querySelectorAll('a.term[data-definition]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      title.replaceChildren(...[...link.childNodes].map(node => node.cloneNode(true)));
      sheet.querySelector('p').textContent = link.dataset.definition;
      more.href = link.href;
      sheet.showModal();
    });
  }
  sheet.addEventListener('click', e => {
    if (e.target !== sheet) return;
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) sheet.close();
  });
})();
