// Inline pairs remain ordinary links when JavaScript or <dialog> is unavailable.
(() => {
  'use strict';
  const sheet = document.getElementById('term-sheet');
  // Some examples live in optional readings. Restore the surrounding passage
  // on a direct link, refresh, or a later navigation in the same document.
  function locateTerm() {
    if (!location.hash.startsWith('#word-')) return;
    const word = document.getElementById(location.hash.slice(1));
    if (!word) return;
    for (let fold = word.closest('details'); fold; fold = fold.parentElement.closest('details')) {
      fold.open = true;
    }
    word.scrollIntoView({block:'center'});
  }
  window.addEventListener('pageshow', () => requestAnimationFrame(locateTerm));
  window.addEventListener('hashchange', locateTerm);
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
