// A five-minute group reading. Use ordinary fragments so each scene can
// be sent separately and the presentation still works without fullscreen.
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const scenes = [...document.querySelectorAll('#screen article')];
  const controls = $('#controls'), next = $('#next'), prev = $('#prev');
  const count = $('#count'), full = $('#full'), notes = $('#notes');
  let at = 0;
  const markers = scenes.map((scene, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = '第 ' + (i+1) + ' 幕 · ' + scene.querySelector('h1,h2').textContent;
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', () => show(i));
    controls.querySelector('.reel').append(b);
    return b;
  });
  function waiting() {
    return scenes[at].querySelector('.pause:not(.open)');
  }
  function show(i, replace = true) {
    if (i < 0 || i >= scenes.length) return;
    at = i;
    scenes.forEach((scene,k) => {
      scene.classList.toggle('show', k === i);
      scene.querySelector('.pause')?.classList.remove('open');
      if (k === i) markers[k].setAttribute('aria-current','step');
      else markers[k].removeAttribute('aria-current');
    });
    count.textContent = (i+1) + ' / ' + scenes.length;
    prev.disabled = i === 0;
    next.textContent = waiting() ? '揭晓 ↓' : i === scenes.length-1 ? '从头看 ↺' : '下一幕 →';
    if (replace) history.replaceState(null, '', '#' + scenes[at].id);
    scrollTo(0, 0);
  }
  function forward() {
    const pause = waiting();
    if (!pause) return show((at+1) % scenes.length);
    const focused = pause.contains(document.activeElement);
    pause.classList.add('open');
    next.textContent = '下一幕 →';
    if (focused) next.focus({preventScroll:true});
    const answer = pause.querySelector('.answer');
    answer.setAttribute('role','status');
    const nav = getComputedStyle(controls).position === 'sticky' ? controls.offsetHeight : 0;
    if (answer.getBoundingClientRect().bottom > innerHeight - nav) answer.scrollIntoView({block:'center'});
  }
  function followHash() {
    const n = scenes.findIndex(scene => '#' + scene.id === location.hash);
    show(n === -1 ? 0 : n, false);
  }
  notes.addEventListener('click', () => {
    const showing = document.body.classList.toggle('hints');
    notes.setAttribute('aria-pressed', String(showing));
    if (showing) scenes[at].querySelector('aside').scrollIntoView({block:'nearest'});
    else scrollTo(0,0);
  });
  if (document.fullscreenEnabled) {
    full.hidden = false;
    full.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { full.hidden = true; }
    });
    document.addEventListener('fullscreenchange', () => {
      full.textContent = document.fullscreenElement ? '退出全屏' : '全屏';
    });
  }
  for (const button of document.querySelectorAll('.turn')) button.addEventListener('click', forward);
  $('#print').addEventListener('click', () => window.print());
  prev.addEventListener('click', () => show(at-1));
  next.addEventListener('click', forward);
  window.addEventListener('hashchange', followHash);
  window.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (event.key === 'ArrowRight' || event.key === 'PageDown' ||
        (event.key === ' ' && !event.target.closest('a,button'))) forward();
    else if (event.key === 'ArrowLeft' || event.key === 'PageUp') show(at-1);
    else if (event.key === 'Home') show(0);
    else if (event.key === 'End') show(scenes.length - 1);
    else return;
    event.preventDefault();
  });
  document.body.classList.add('present');
  followHash();
})();
