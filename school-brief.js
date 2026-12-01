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
    const route = data.routes[requested];
    return route?.stops?.includes(key) || route?.labs?.includes(key) ? requested : data.units[key];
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
      n = i >= 0 ? r.stops[i + 1] : null;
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
    const compact = graduate || exploring;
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
        ' →</a> · <a href="delivery.html#counter">Build a first delivery agent</a> · <a href="walk.html?lesson=bell">Play the bell hunt</a>';
    } else if (started) {
      document.querySelector('.first-cta').textContent = 'Continue building your first agent →';
    }
  }
  window.SchoolBrief = { door, arrival };
  const workbench = document.getElementById('agent-components');
  if (workbench) {
    const narrow = matchMedia('(max-width: 760px)');
    const dock = document.getElementById('mobile-workbench');
    const intro = document.querySelector('.welcome-copy');
    function placeWorkbench() {
      const previous = workbench.contains(document.activeElement) ? document.activeElement : null;
      if (narrow.matches) dock.append(workbench);
      else intro.after(workbench);
      if (previous) previous.focus({ preventScroll: true });
    }
    placeWorkbench();
    narrow.addEventListener('change', placeWorkbench);
    document.getElementById('find-components').onclick = () => workbench.querySelector('[aria-pressed="true"]').focus();
  }
  const roleText = {
    model:
      'A language model learns patterns from training data and predicts what to generate next. It can suggest looking up Koko’s order. The address comes from the register when the tool runs.',
    harness:
      'The harness is the code around the model. It checks Koko’s order number, calls the address tool, and passes the desk or hold instruction back to the model.',
    tool: 'A tool is a function the program can call. Here the address tool reads Koko’s current delivery instruction. The delivery tool records a receipt at the right desk.',
    runtime:
      'The runtime manages a running job and its state. Save the address before the shift ends. Reopen the same case and the next worker can see the order number and its saved slip.',
  };
  document.querySelector('.role-tabs')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-role-demo]');
    if (!b) return;
    for (const t of b.closest('.role-tabs').querySelectorAll('button'))
      t.setAttribute('aria-pressed', String(t === b));
    document.getElementById('role-demo-text').textContent = roleText[b.dataset.roleDemo];
    const toy = document.getElementById('model-toy');
    if (toy) toy.hidden = b.dataset.roleDemo !== 'model';
    const stall = document.getElementById('harness-stall');
    if (stall) stall.hidden = b.dataset.roleDemo !== 'harness';
    const cavern = document.getElementById('tool-cavern');
    if (cavern) cavern.hidden = b.dataset.roleDemo !== 'tool';
    const house = document.getElementById('runtime-house');
    if (house) house.hidden = b.dataset.roleDemo !== 'runtime';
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
