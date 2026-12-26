/* The same learning objective follows a door into its game, including modal quests. */
(() => {
  const data = window.SchoolGuides;
  if (!data) return;
  const file = location.pathname.split('/').pop() || 'index.html';
  const esc = (v) =>
    String(v ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const entry = new URLSearchParams(location.search);
  const requested = entry.get('study');
  function unitFor(key) {
    const route = data.routes[requested];
    return route?.stops?.includes(key) || route?.labs?.includes(key) ? requested : data.units[key];
  }
  function guideHref(key) {
    const u = unitFor(key);
    return u ? 'school.html#unit/' + u : 'school.html#path';
  }
  function courseStep(key) {
    const route = data.routes[requested];
    const at = route?.stops?.indexOf(key) ?? -1;
    if (at < 0) return null;
    const next = route.stops[at + 1];
    if (!next) return { href: guideHref(key), label: 'Review this unit · ' + route.title, review: true };
    const dest = new URL(next, location.href);
    dest.searchParams.set('study', requested);
    if (entry.has('street')) dest.searchParams.set('street', next);
    for (const ticket of ['course','tram','commission']) {
      if (entry.get(ticket)) dest.searchParams.set(ticket, entry.get(ticket));
    }
    return { href: dest.pathname.split('/').pop() + dest.search + dest.hash,
      label: 'Next lesson · ' + data.lessons[next].name };
  }
  function lessonNav(key) {
    const u = unitFor(key),
      r = data.routes[u];
    if (!r) return '<p><a href="school.html#path">See the full learning path</a></p>';
    const next = courseStep(key);
    return (
      '<div class="brief-nav"><a href="' +
      guideHref(key) +
      '">Study unit · ' +
      esc(r.title) +
      '</a>' +
      (next && !next.review ? ' · <a href="' + esc(next.href) + '">Next practice →</a>' : '') +
      '</div>'
    );
  }
  function intro(goal) {
    return (
      '<div class="learn-goal"><span>Learning goal</span><strong>' + esc(goal) + '</strong></div>'
    );
  }
  function door(el, key) {
    const b = data.lessons[key];
    if (!el || !b || el.dataset.lesson === key) return;
    el.dataset.lesson = key;
    const route = data.routes[unitFor(key)];
    const group = data.pages[key.split('#')[0]];
    el.innerHTML =
      '<p class="door-why"><b>Problem</b> ' +
      esc(b.problem) +
      '</p><p class="door-why"><b>How it helps</b> ' +
      esc(b.mechanism) +
      '</p><details class="door-example"><summary>See an example and its study unit</summary>' +
      '<p><b>In the game</b> ' + esc(b.example) + '</p><p><b>Outside town</b> ' +
      esc(b.transfer || group.transfer) + '</p><p><a href="' + guideHref(key) + '">' +
      esc(route ? 'Study unit · ' + route.title : 'Town study path') + '</a></p><p>' +
      esc(route?.question || '') + '</p></details>';
  }
  function arrival(scene, e) {
    const panel = document.querySelector('.school-arrival');
    if (!panel) return;
    let graduate = false,
      started = false;
    try {
      graduate = JSON.parse(localStorage.getItem('miko-agent-school-v1/graduated')) === true;
      started = JSON.parse(localStorage.getItem('miko-agent-school-v1/moves'))?.length > 0;
    } catch {}
    const deliveryStart = panel.querySelector('#delivery-start');
    try {
      const delivery = JSON.parse(localStorage.getItem('miko-taiyaki-v1'));
      if (deliveryStart && delivery?.run?.step > 0) {
        deliveryStart.textContent = delivery.run.step === 6 ? 'Revisit my delivery agent' : 'Continue my delivery lesson';
      }
    } catch {}
    const exploring = scene.grade > 0 || scene.block > 1 || location.hash.startsWith('#at/');
    const readingParcel = ['parcel-case', 'parcel-desk'].includes(new URLSearchParams(location.search).get('lesson'));
    const compact = exploring || (graduate && !readingParcel && location.hash !== '#first-agent-parts');
    panel.classList.toggle('visiting', compact);
    let next = panel.querySelector('.school-resume');
    if (!next) {
      next = document.createElement('div');
      next.className = 'school-resume';
      panel.append(next);
    }
    if (compact) {
      const target = graduate ? 'school.html#resume' : 'school.html#first-agent';
      next.innerHTML =
        '<strong>' +
        esc(exploring ? 'Now learning · ' + e.topic : 'First-agent badge earned') +
        '</strong><p>' +
        esc(
          graduate
            ? 'Your next unit or stage project is saved in the study path.'
            : 'Build the bakery agent to see how goals, model calls, tools and the runtime fit together.',
        ) +
        '</p><a href="' +
        target +
        '">' +
        (graduate ? 'Continue your study path' : 'Visit first agent school') +
        ' →</a> · <a href="walk.html?lesson=workbench">Build the lunchbox agent</a> · <a href="walk.html?lesson=first-shift">Play the first picnic shift</a> · <a href="delivery.html#counter">Build a first delivery agent</a> · <a href="walk.html?lesson=bell">Play the bell hunt</a>';
    } else if (started) {
      document.querySelector('.first-cta').textContent = 'Continue building your first agent →';
    }
  }
  window.SchoolBrief = { door, arrival, courseStep };
  const workbench = document.getElementById('agent-components');
  if (workbench) {
    const previous = workbench.contains(document.activeElement) ? document.activeElement : null;
    document.getElementById('mobile-workbench').append(workbench);
    if (previous) previous.focus({ preventScroll: true });
  }
  if (file === 'walk.html' || file === 'school.html' || !data.pages[file]) return;
  const first = data.pages[file].first,
    group = data.pages[file];
  const panel = document.createElement('section');
  panel.className = 'lesson-purpose';
  panel.setAttribute('aria-label', 'What you are learning');
  let last = '';
  function render() {
    const hash = location.hash,
      exact = file + hash,
      b = data.lessons[exact];
    if (file === 'index.html' && !b) {
      panel.remove();
      last = '';
      return;
    }
    const dialog = document.querySelector('dialog[open], #game-dialog:not([hidden])');
    const main = document.querySelector('main'),
      head = dialog?.querySelector('.dialog-head');
    if (dialog) {
      if (panel.parentNode !== dialog) {
        if (head) head.after(panel);
        else dialog.prepend(panel);
      }
    } else if (document.querySelector('[data-lesson-guide]')) {
      const guide = document.querySelector('[data-lesson-guide]');
      if (panel.parentNode !== guide) guide.append(panel);
    } else if (main) {
      if (panel.nextElementSibling !== main) main.before(panel);
    } else if (!panel.isConnected) {
      const bar = document.querySelector('header');
      if (bar) bar.after(panel);
      else document.body.prepend(panel);
    }
    const key = b ? exact : first;
    if (last === exact && panel.childElementCount) return;
    last = exact;
    for (const link of document.querySelectorAll('[data-study-return]'))
      link.setAttribute('href', guideHref(key));
    if (b) {
      panel.innerHTML =
        intro(b.goal) +
        '<div class="learn-facts"><p><b>Problem</b> ' +
        esc(b.problem) +
        '</p><p><b>How it helps</b> ' +
        esc(b.mechanism) +
        '</p></div><p><b>Real-world use</b> ' +
        esc(b.transfer || group.transfer) +
        '</p><details><summary>See a worked example</summary><p>' +
        esc(b.example) +
        '</p></details>' +
        lessonNav(key);
    } else {
      panel.innerHTML =
        intro(group.area) +
        '<div class="learn-facts"><p><b>Problem</b> ' +
        esc(group.problem) +
        '</p><p><b>How it helps</b> ' +
        esc(group.transfer) +
        '</p></div><details><summary>Start with a worked example</summary><p>' +
        esc(data.lessons[first].example) +
        '</p><a href="' +
        first +
        '">' +
        esc(data.lessons[first].name) +
        '</a> · <a href="' +
        guideHref(key) +
        '">Study path</a></details>';
    }
  }
  render();
  window.addEventListener('hashchange', () => requestAnimationFrame(render));
  for (const dialog of document.querySelectorAll('dialog, #game-dialog'))
    new MutationObserver(render).observe(dialog, { attributes: true, attributeFilter: ['open', 'hidden'] });
})();
