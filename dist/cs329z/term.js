// Inline pairs remain ordinary links when JavaScript or <dialog> is unavailable.
(() => {
  'use strict';
  const sheet = document.getElementById('term-sheet');
  // Only a selected glossary entry or an open explanation needs a copy action.
  // Build the note from course text and a canonical URL, never the search box.
  if (window.customElements) {
    customElements.define('miko-term-copy', class extends HTMLElement {
      connectedCallback() {
        const parent = this.parentElement;
        const heading = parent.querySelector('h2, h3');
        const [zh, en] = [...heading.querySelectorAll('span')].map(part => part.textContent);
        const hash = parent === sheet ? sheet.querySelector('a').hash : '#' + parent.id;
        const address = new URL('glossary.html', document.querySelector('link[rel="canonical"]').href);
        address.hash = hash;
        const text = zh + '（' + en.replace(' · ', '，') + '）\n' +
          parent.querySelector('p').textContent + '\n' + address.href;
        const button = document.createElement('button');
        const status = document.createElement('span');
        const manual = document.createElement('textarea');
        button.type = 'button';
        button.textContent = '复制中英释义';
        status.setAttribute('role', 'status');
        manual.hidden = true;
        manual.readOnly = true;
        manual.rows = 4;
        manual.setAttribute('aria-label', '手动复制中英释义和词条链接');
        button.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(text);
            manual.hidden = true;
            status.textContent = '已复制释义和词条链接';
          } catch {
            if (!this.isConnected) return;
            status.textContent = '已选中，请手动复制';
            manual.value = text;
            manual.hidden = false;
            manual.focus();
            manual.select();
          }
        });
        this.replaceChildren(button, status, manual);
      }
    });
  }
  if (!sheet || !sheet.showModal) return;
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
  sheet.addEventListener('close', () => sheet.querySelector('miko-term-copy')?.remove());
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
      if (window.customElements) sheet.append(document.createElement('miko-term-copy'));
      sheet.showModal();
    });
  }
  sheet.addEventListener('click', e => {
    if (e.target !== sheet) return;
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) sheet.close();
  });
})();
