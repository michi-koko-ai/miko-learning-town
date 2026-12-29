// Keep every course addressable. Without JS the five timetables form a plain list.
(() => {
  'use strict';
  const rail = document.querySelector('.stops');
  const links = [...rail.querySelectorAll('a')];
  const panels = links.map(link => document.getElementById(link.hash.slice(1)));
  const schedule = document.getElementById('schedule');
  function select(index) {
    links.forEach((link, i) => {
      if (index === i) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
      panels[i].hidden = i !== index;
    });
    rail.style.setProperty('--stop', index);
  }

  function locate() {
    const id = location.hash.slice(1);
    const target = document.getElementById(id);
    const index = panels.indexOf(target?.closest('.group'));
    if (index >= 0) {
      select(index);
      if (target.matches('li')) target.scrollIntoView({block: 'center'});
      else {
        // The browser may jump to the fragment again after the page loads.
        // Keep the five stops in view, leaving room for the subject on short screens.
        const offset = target.getBoundingClientRect().top - schedule.getBoundingClientRect().top;
        target.style.scrollMarginTop = Math.round(Math.min(offset, innerHeight * .7)) + 'px';
        target.scrollIntoView();
      }
    } else if (!id || id === 'schedule') select(0);
  }

  select(0);
  locate();
  for (const [i, link] of links.entries()) {
    link.addEventListener('click', e => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      select(i);
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      if (schedule.getBoundingClientRect().top > innerHeight * .32 ||
          rail.getBoundingClientRect().top < 0) schedule.scrollIntoView();
    });
  }
  window.addEventListener('hashchange', locate);
  const nav = [...document.querySelectorAll('.bar nav a[href^="#"]')];
  function updateLocation() {
    const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 3;
    const current = atBottom ? nav.at(-1) :
      nav.filter(link => document.querySelector(link.hash).getBoundingClientRect().top <= innerHeight * .35).at(-1);
    nav.forEach(link => {
      if (link === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', updateLocation, {passive: true});
  updateLocation();
})();
