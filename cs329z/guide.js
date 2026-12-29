// Progressive enhancement. Sections and references remain ordinary anchor links.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const guide = $('.guide');
  const defaultTitle = $('#open-guide span').textContent;
  const menu = $('#open-guide');
  const links = [...document.querySelectorAll('#sections a[href^="#"]')];
  const parts = links.map(link => $(link.hash));
  const track = $('.ink-track');
  const mobile = matchMedia('(max-width: 990px)');
  function toggle(open) {
    guide.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => toggle(!guide.classList.contains('expanded')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggle(false);
  });
  guide.addEventListener('focusout', e => {
    if (!guide.contains(e.relatedTarget)) toggle(false);
  });
  guide.addEventListener('keydown', e => {
    if (e.key === 'Escape' && guide.classList.contains('expanded')) {
      toggle(false);
      menu.focus();
    }
  });
  mobile.addEventListener('change', () => toggle(false));
  let frame = 0, current = -2;
  function readPosition() {
    frame = 0;
    const line = guide.offsetHeight + Math.min(185, innerHeight * .19);
    let index = parts.findLastIndex(part => part.getBoundingClientRect().top <= line);
    const max = document.documentElement.scrollHeight - innerHeight;
    if (scrollY >= max - 3) index = links.length - 1;
    track.style.transform = 'scaleX(' + Math.max(0, Math.min(1, scrollY / Math.max(1, max))) + ')';
    if (index === current) return;
    current = index;
    links.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    const label = menu.querySelector('span');
    const chapter = links[index];
    if (chapter?.classList.contains('chapter-jump')) {
      label.textContent = chapter.querySelector('span').textContent + '　' + chapter.querySelector('b').textContent;
      label.append(chapter.querySelector('small').cloneNode(true));
    } else {
      label.textContent = chapter?.textContent || defaultTitle;
    }
  }
  function queueMeasure() {
    if (!frame) frame = requestAnimationFrame(readPosition);
  }
  window.addEventListener('scroll', queueMeasure, {passive:true});
  window.addEventListener('resize', queueMeasure);
  new ResizeObserver(queueMeasure).observe(document.body);
  document.body.classList.add('ready');
  readPosition();
})();
