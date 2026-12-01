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
  const grades = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
  const requested = new URLSearchParams(location.search).get('study');
  function unitFor(key) {
    return data.routes[requested]?.stops.includes(key) ? requested : data.units[key];
  }
  function guideHref(key) {
    const u = unitFor(key);
    return u ? 'school.html#unit/' + u : 'school.html#path';
  }
  function lessonNav(key) {
    const u = unitFor(key),
      r = data.routes[u];
    if (!r) return '<p><a href="school.html#path">See the full learning path</a></p>';
    const i = r.stops.indexOf(key),
      n = r.stops[i + 1];
    const next = n ? n.replace('#', '?study=' + u + '#') : null;
    return (
      '<div class="brief-nav"><a href="' +
      guideHref(key) +
      '">Study unit · ' +
      esc(r.title) +
      '</a>' +
      (requested === u && next ? ' · <a href="' + next + '">Next practice →</a>' : '') +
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
    if (!el || !b) return;
    el.innerHTML =
      '<p class="door-why"><b>Problem</b> ' +
      esc(b.problem) +
      '</p><p class="door-why"><b>How it helps</b> ' +
      esc(b.mechanism) +
      '</p>';
  }
  function arrival(scene, e, entries) {
    const panel = document.querySelector('.school-arrival');
    if (!panel) return;
    let graduate = false,
      started = false;
    try {
      graduate = JSON.parse(localStorage.getItem('miko-agent-school-v1/graduated')) === true;
      started = JSON.parse(localStorage.getItem('miko-agent-school-v1/moves'))?.length > 0;
    } catch {}
    const exploring = scene.grade > 0 || scene.block > 1 || location.hash.startsWith('#at/');
    const compact = graduate || exploring;
    panel.classList.toggle('visiting', compact);
    let next = panel.querySelector('.school-resume');
    if (!next) {
      next = document.createElement('div');
      next.className = 'school-resume';
      panel.append(next);
    }
    if (compact) {
      const done = new Map(entries.map((x) => [x.url, x]));
      const nextUnit = Object.entries(data.routes).find(([, u]) =>
        u.stops.some((k) => !done.get(k)?.done()),
      );
      const target =
        graduate && nextUnit ? 'school.html#unit/' + nextUnit[0] : 'school.html#first-agent';
      next.innerHTML =
        '<strong>' +
        esc(exploring ? 'Now learning · ' + e.topic : 'First-agent badge earned') +
        '</strong><p>' +
        esc(
          graduate && nextUnit
            ? 'Next study unit · ' + nextUnit[1].title
            : 'Build the bakery agent to see how goals, model calls, tools and the runtime fit together.',
        ) +
        '</p><a href="' +
        target +
        '">' +
        (graduate ? 'Continue your study path' : 'Visit first agent school') +
        ' →</a>';
    } else if (started) {
      panel.querySelector('.first-cta').textContent = 'Continue building your first agent →';
    }
  }
  window.SchoolBrief = { door, arrival };
  const roleText = {
    model:
      'The model is trained to predict outputs. Given Koko’s request, it can propose “check stock.” The bakery has not been contacted yet.',
    harness:
      'The harness is the code around the model. It checks the proposed tool and arguments, runs the stock lookup and returns the result to the model.',
    tool: 'The stock tool reads the real tray and returns a number. The reservation tool changes the bakery ledger and returns a receipt.',
    runtime:
      'The runtime manages the executing job. If the baker disconnects after holding a bun, it resumes the same order and recovers the receipt.',
  };
  document.querySelector('.role-tabs')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-role-demo]');
    if (!b) return;
    for (const t of b.parentNode.querySelectorAll('button'))
      t.setAttribute('aria-pressed', String(t === b));
    document.getElementById('role-demo-text').textContent = roleText[b.dataset.roleDemo];
  });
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
    const dialog = document.querySelector('dialog[open]');
    const main = document.querySelector('main'),
      head = dialog?.querySelector('.dialog-head');
    if (dialog) {
      if (panel.parentNode !== dialog) {
        if (head) head.after(panel);
        else dialog.prepend(panel);
      }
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
    if (b) {
      panel.innerHTML =
        intro(b.goal) +
        '<div class="learn-facts"><p><b>Problem</b> ' +
        esc(b.problem) +
        '</p><p><b>How it helps</b> ' +
        esc(b.mechanism) +
        '</p></div><p><b>Real-world use</b> ' +
        esc(group.transfer) +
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
  for (const dialog of document.querySelectorAll('dialog'))
    new MutationObserver(render).observe(dialog, { attributes: true, attributeFilter: ['open'] });
})();
