// The entries, explanations and permalinks work without scripts or storage.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const input = $('#find'), select = $('#subject');
  const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const topics = [...document.querySelectorAll('.topic')];
  const entries = [...document.querySelectorAll('.entry')].map(el => {
    const [zh, en] = [...el.querySelectorAll('h3 span')].map(span => normalize(span.textContent));
    const code = normalize(el.dataset.abbr);
    // Also accept a pasted bilingual heading, with or without its abbreviation.
    const long = code ? en.slice(0, -code.length) : en;
    const names = [zh, en, zh + en, zh + code, en + zh, long + zh, code + zh,
      ...el.dataset.aliases.split(' ').filter(Boolean).map(normalize)];
    return {el, topic:el.closest('.topic').dataset.topic, names, code, id:normalize(el.id)};
  });
  $('.lookup').hidden = $('.directions').hidden = false;
  function filter() {
    const q = normalize(input.value);
    const code = q && entries.some(entry => entry.code === q);
    let found = 0;
    for (const entry of entries) {
      const matches = code ? entry.code === q :
        !q || entry.id === q || entry.names.some(name => name.includes(q));
      entry.el.hidden = !matches || (!!select.value && entry.topic !== select.value);
      if (!entry.el.hidden) found++;
    }
    for (const section of topics) section.hidden = !section.querySelector('li:not([hidden])');
    $('#matches').textContent = found + ' / ' + entries.length + ' 条';
    $('#empty').hidden = !!found;
  }
  function search() {
    // Do not leave a link to a hidden result, or put search text in the URL.
    const pinned = $('.lookup').getBoundingClientRect().top < 1;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    filter();
    if (pinned) {
      const top = $('.front').getBoundingClientRect().bottom + scrollY;
      window.scrollTo({top});
    }
  }
  function reset() {
    input.value = '';
    select.value = '';
  }
  function locate() {
    const match = entries.find(({el}) => el.id === location.hash.slice(1));
    if (!match) return;
    if (match.el.hidden) {
      reset();
      filter();
    }
    match.el.scrollIntoView({block:'start'});
  }
  input.addEventListener('input', search);
  select.addEventListener('change', search);
  $('#clear').addEventListener('click', () => {
    reset();
    search();
    input.focus({preventScroll:true});
  });
  for (const sample of document.querySelectorAll('.samples button')) {
    sample.addEventListener('click', () => {
      reset();
      input.value = sample.textContent;
      search();
    });
  }
  window.addEventListener('hashchange', locate);
  // Wait for the browser's own scroll restoration, including a reload after rotation.
  window.addEventListener('pageshow', () => {
    filter();
    if (location.hash) requestAnimationFrame(locate);
  });
  filter();
  locate();
})();
