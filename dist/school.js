(() => {
  const root = document.getElementById('school'),
    E = BakerySchool,
    P = window.StudyPath,
    saveKey = 'miko-agent-school-v1/';
  const esc = (x) =>
    String(x ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const entries = TownTrail.collect(
      JSON.parse(document.getElementById('school-quests').textContent),
    ),
    byUrl = new Map(entries.map((e) => [e.url, e]));
  let state,
    flow = 0,
    route = '';
  function get(k) {
    try {
      return JSON.parse(localStorage.getItem(saveKey + k));
    } catch {
      return null;
    }
  }
  function store(k, v) {
    try {
      localStorage.setItem(saveKey + k, JSON.stringify(v));
    } catch {}
  }
  const btn = (a, l, cls = '') =>
    '<button class="' + cls + '" data-action="' + a + '">' + esc(l) + '</button>';
  const steps = [
    [
      'Goal',
      'Koko asks for one sesame bun, only if the shop still has one. The goal gives the run a success condition.',
    ],
    [
      'Model proposes',
      'The model sees the goal and the old menu. It proposes read_stock("sesame"). A proposal by itself changes nothing in the shop.',
    ],
    [
      'Harness checks',
      'The harness checks the allowed tool and its arguments, then sends the request to the bakery. It also controls the turn budget and stopping rule.',
    ],
    [
      'Tool observes',
      'The stock tool reads the actual tray. It returns 1 or 0 as an observation, which goes back into the model’s context.',
    ],
    [
      'Act or stop',
      'With one bun, the model can request a reservation. With zero, it can stop and report sold out. A confirmed booking needs a receipt.',
    ],
    [
      'Runtime resumes',
      'If a worker stops after the bakery commits, the runtime resumes the saved run and reconciles the original order before the model answers.',
    ],
  ];
  function reference(id) {
    const r = P.sources[id];
    return (
      '<a class="ref" href="' +
      esc(r.url) +
      '" target="_blank" rel="noopener">' +
      esc(r.type) +
      ' · ' +
      esc(r.title) +
      ' ↗</a>'
    );
  }
  function navTitle(k) {
    document.querySelectorAll('header nav a').forEach((a) => {
      if (a.getAttribute('href') === '#' + k) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }
  function first() {
    navTitle('first-agent');
    document.title = 'Build your first AI agent · Miko Town';
    root.innerHTML =
      '<section class="hero"><div><p class="eyebrow">Bakery Lane · Beginner</p><h1>Build your first AI agent</h1><p>A language model can write “your bun is reserved.” Koko needs the bakery to actually hold one. Build the system that can tell the difference.</p><a class="cta" href="#workbench">Go to the bakery workbench ↓</a> <a class="cta" href="walk.html?lesson=breakfast">Play Koko’s breakfast order</a></div></section><section class="intro"><div><h2>What is an agent?</h2><p>An <strong>AI agent</strong> is a system that pursues a goal by choosing actions, observing their results and deciding its next step. A language model can propose those actions. The surrounding software turns proposals into checked operations.</p><p><strong>Why use one?</strong> A travel helper may need to ask about allergies, check a live menu, then adapt when a shop sells out. A fixed reminder can use a schedule. Rewriting a sign can take one model response.</p></div><aside><h3>Your first mission</h3><p>' +
      E.goal +
      '</p><p><b>By the end</b> you can name the parts, trace a tool call, and prove what happened after an interruption.</p><small>No programming background needed for the game. The downloadable Python version uses the same bakery case.</small></aside></section><section id="commission" class="panel" aria-label="Playable real-world jobs"></section><section class="panel"><h2>See the whole system</h2><p>Follow one bakery request. Tool observations return to the model for another decision. The runtime supports the whole loop, including recovery if the worker stops. Select a step to see it happen.</p><div class="flowstrip" aria-label="Agent request flow">' +
      steps
        .map(([l], i) => '<button data-flow="' + i + '">' + (i + 1) + ' · ' + l + '</button>')
        .join('<span aria-hidden="true">→</span>') +
      '</div><p id="flow-text" class="feedback" role="status"></p><div class="rolegrid">' +
      [
        [
          'Model',
          'A language model learns patterns from examples during training. When you use it, it reads tokens (pieces of text) and predicts what to write next, including a proposed tool call.',
          'Given a request and yesterday’s menu, propose checking stock.',
        ],
        [
          'Harness',
          'Code around the model that supplies context and tools, validates calls, feeds observations back and decides when to continue.',
          'Accept a read_stock call for sesame. Reject an unknown tool.',
        ],
        [
          'Tool',
          'A callable operation that reads information or changes something in the world.',
          'Read the tray or hold one bun and return a reservation receipt.',
        ],
        [
          'Runtime',
          'The execution environment and services that run the job over time. They can save state, cancel work and recover a stopped run.',
          'After a disconnect, look up receipt BUN-7 using the original order ID.',
        ],
      ]
        .map(
          ([n, d, e]) =>
            '<article><h3>' + n + '</h3><p>' + d + '</p><small>' + e + '</small>' +
            (n === 'Model' ? '<p><a href="teahouse.html#counter">Train a tiny model in the teahouse →</a> · <a href="dojo.html#mat">Teach a model to choose actions at Rain Bell Dojo →</a> · <a href="karuta.html#mat">Play action cards with a trained Transformer →</a></p>' : n === 'Harness' ? '<p><a href="#harness-window">Repair a coding agent’s bakery till and compare three harnesses →</a></p>' : '') + '</article>',
        )
        .join('') +
      '</div><p class="note">These roles can live in the same program. In a larger system the harness can run on workers backed by a queue, durable store and tool services.</p></section><section id="workbench" class="panel bench" aria-label="Playable agent workbench"></section><section class="panel"><h2>Take the agent out of town</h2><p>The bakery game uses a scripted model so you can repeat both branches. The Python example exposes the model as a replaceable function and uses SQLite for the actual stock and receipt. Run it with Python 3.</p><pre>python3 bakery_agent.py --case available\npython3 bakery_agent.py --case empty</pre><a class="subcta" href="examples/bakery_agent.py" download>Download the runnable agent</a> <a href="#path">Open the full study path →</a></section>';
    SchoolCommissions.play(document.getElementById('commission'), route.split('/')[1]);
    flowText();
    bench();
  }
  function flowText() {
    const el = document.getElementById('flow-text');
    if (!el) return;
    el.textContent = steps[flow][1];
    root
      .querySelectorAll('[data-flow]')
      .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.flow === flow)));
  }
  function bench() {
    const s = state,
      r = s.run,
      el = document.getElementById('workbench');
    if (!el) return;
    let content = '';
    if (s.mode === 'fit') {
      const c = E.jobs[s.fit];
      content =
        '<h3>Choose the right kind of helper</h3><p>' +
        esc(c.label) +
        '</p><div class="choices">' +
        btn('model', 'One model response') +
        btn('workflow', 'Fixed workflow') +
        btn('agent', 'Agent with tools') +
        '</div><small>Case ' +
        (s.fit + 1) +
        ' of 3. Match the simplest approach that can complete this job.</small>';
    } else if (s.mode === 'wire') {
      const slot = E.roles[s.wired];
      content =
        '<h3>Wire the bakery agent</h3><p><b>Job ' +
        (s.wired + 1) +
        ' of 4.</b> ' +
        esc(slot.task) +
        '</p><div class="choices">' +
        E.roles.map((r) => btn(r.key, r.name)).join('') +
        '</div><p class="note">Wired so far · ' +
        (E.roles
          .slice(0, s.wired)
          .map((r) => r.name)
          .join(' → ') || 'empty workbench') +
        '</p>';
    } else if (s.mode === 'cases' || s.mode === 'graduate') {
      content =
        s.mode === 'graduate'
          ? '<h3>First-agent badge earned</h3><p>You demonstrated a confirmed reservation and an honest sold-out answer. The runtime recovered the existing reservation after an interruption.</p><a class="cta" href="#path">Continue to the curriculum →</a>'
          : '<h3>Run both live tray cases</h3><p>You wired the four parts. Choose the real stock for this run. Yesterday’s menu always says two buns. Check what tonight’s tool actually reports.</p>';
      content +=
        '<div class="choices">' +
        ['available', 'empty']
          .map((v, i) =>
            btn(v, (s.completed.includes(v) ? '✓ ' : '') + (i ? 'Empty tray' : 'One bun left')),
          )
          .join('') +
        '</div>';
    } else if (r) {
      const prompts = {
        model: [
          'Ask the model for its next step',
          'It gets the goal and the observations collected so far.',
        ],
        tool: [
          'Run the proposed tool',
          'The harness checks the tool name and arguments before granting access.',
        ],
        recover: [
          'Recover the interrupted order',
          'The bakery committed the reservation. Its reply was lost before it entered the conversation.',
        ],
        verify: [
          'Check the answer and stop',
          'Confirm that the final answer agrees with the observations, then stop the loop.',
        ],
      };
      const [head, detail] = prompts[r.phase];
      content =
        '<h3>' +
        head +
        '</h3><p>' +
        detail +
        '</p>' +
        (r.pending ? '<pre>' + esc(JSON.stringify(r.pending, null, 2)) + '</pre>' : '') +
        '<div class="choices">' +
        btn(
          r.phase,
          {
            model: 'Ask model',
            tool: 'Validate and run tool',
            recover: 'Find the original receipt',
            verify: 'Verify answer and finish',
          }[r.phase],
          'primary',
        ) +
        (r.phase === 'recover'
          ? btn('new-order', 'Retry under a new order ID')
          : r.phase === 'model' && !r.observations.length
            ? btn('guess', 'Try answering from yesterday’s menu')
            : '') +
        '</div>';
    }
    const phase = {
      fit: '1 · Task selection',
      wire: '2 · Components',
      cases: '3 · Live runs',
      run: '3 · Live runs',
      graduate: '4 · Checkpoint',
    }[s.mode];
    el.innerHTML =
      '<p class="eyebrow">Bakery workbench · ' +
      phase +
      '</p><h2>Can Koko count on this reservation?</h2><div class="benchgrid"><article>' +
      content +
      (s.feedback ? '<p class="feedback" role="status">' + esc(s.feedback) + '</p>' : '') +
      '</article><aside><h3>Run notebook</h3>' +
      (r
        ? '<p class="chips"><span>Tray ' +
          r.stock +
          '</span><span>Model calls ' +
          r.calls +
          '</span><span>Receipt ' +
          esc(r.receipt?.receipt || 'none') +
          '</span></p><ol class="log">' +
          r.trace.map((t) => '<li><b>' + esc(t.by) + '</b> ' + esc(t.text) + '</li>').join('') +
          '</ol>'
        : '<p>The notebook will record the model’s proposed calls, tool observations and final evidence. Your browser saves your progress.</p>') +
      '</aside></div>';
  }
  const tierNames = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
  function unitProgress(u) {
    return u.stops.filter((s) => byUrl.get(s.url)?.done()).length;
  }
  function path(unitId) {
    navTitle('path');
    document.title = 'AI agent curriculum · Miko Town';
    const introDone = get('graduated') === true;
    const completeUnits = new Set(P.units.filter(u => unitProgress(u) === u.stops.length).map(u => u.id));
    const projects = P.tiers.flatMap(t => t.project ? [t.project] : []);
    const earnedProjects = new Set(projects.filter(p => byUrl.get(p.url)?.done()).map(p => p.url));
    let next = { url: '#library', title: 'Explore the research library' };
    for (const [tier, chapter] of P.tiers.entries()) {
      const unit = P.units.find(u => u.tier === tier && !completeUnits.has(u.id));
      if (unit) {
        next = { url: '#unit/' + unit.id, title: 'Resume ' + unit.title };
        break;
      }
      if (chapter.project && !earnedProjects.has(chapter.project.url)) {
        next = chapter.project;
        break;
      }
    }
    if (!introDone) {
      let built = false;
      try { built = JSON.parse(localStorage.getItem('miko-first-agent-workbench-v1'))?.earned?.length > 0; } catch {}
      let bellPlayed = false, deliveryPlayed = false, deliveryStarted = false, picnicStarted = false, picnicFinished = false;
      try {
        const picnic = JSON.parse(localStorage.getItem('miko-picnic-first-shift-v1'));
        picnicStarted = picnic?.step > 0;
        picnicFinished = Boolean(picnic?.stamps?.length);
      } catch {}
      try {
        const delivery = JSON.parse(localStorage.getItem('miko-taiyaki-v1'));
        deliveryStarted = delivery?.run?.step > 0;
        deliveryPlayed = Boolean(delivery?.stamps?.length);
      } catch {}
      try { bellPlayed = JSON.parse(localStorage.getItem('miko-welcome-bell-v1'))?.stamped?.length > 0; } catch {}
      next = bellPlayed || get('moves')?.length
        ? { url: '#first-agent', title: 'Build the bakery agent' }
        : deliveryPlayed ? { url: 'walk.html?lesson=bell', title: 'Follow the clues in Koko’s bell hunt' }
          : deliveryStarted || picnicFinished ? { url: 'delivery.html#counter', title: deliveryStarted ? 'Continue building your delivery agent' : 'Build your first delivery agent' }
          : picnicStarted ? { url: 'walk.html?lesson=first-shift', title: 'Continue your first picnic shift' }
          : built ? { url: 'walk.html?lesson=first-shift', title: 'Play the three picnic jobs' }
          : { url: 'walk.html?lesson=workbench', title: 'Build your first lunchbox agent' };
    }
    if (route === 'resume') {
      location.replace(next.url);
      return;
    }
    let html =
      '<section class="pathhead"><span class="eyebrow">Michi’s course map</span><h1>Learn to build AI agents</h1><p>Start on Bakery Lane. Build a helper for Koko’s missing lunchbox, then compare it with a single model reply and a fixed packing recipe. Next, build a delivery agent and learn to run it reliably. Each unit includes a worked example, a game and a way to check your understanding.</p><div class="choices"><a class="cta" href="' +
      esc(next.url) +
      '">' +
      esc(next.title) +
      ' →</a><a class="subcta" href="#roadmap">See what each stage teaches</a><a class="subcta" href="#postcards">Preview the four stages</a><a href="#library">Browse sources</a></div><p class="course-count">' +
      completeUnits.size + '/' + P.units.length + ' units with all practice stops stamped · ' +
      earnedProjects.size + '/' + projects.length + ' capstone rewards earned on this device.</p></section><nav class="jump" aria-label="Curriculum tiers">' +
      tierNames.map((n, i) => '<a href="#tier/' + i + '">' + n + '</a>').join('') +
      '</nav>';
    html += '<section class="course-road" id="roadmap"><h2>One town, four problems to solve</h2><p>Start with the lunchbox agent, then follow the units in order. Each stage ends with a project you can test on a fresh case.</p>' +
      P.tiers.map((t, i) => {
        const task = t.apprenticeship;
        const lesson = t.lessonPlan || { prior: t.study.question, assignment: t.study.assignment, course: task.course, reference: task.companion };
        const further = [task.course, task.companion].filter(k => k !== lesson.course && k !== lesson.reference);
        const bridge = byUrl.get(task.bridge);
        const commission = bridge
          ? '<p><a href="' + esc(bridge.url) + '">' + esc(bridge.title) + ' at the Pawprint Bridge Guild →</a> ' +
            (bridge.done() ? '✦ Passport stamped' : 'Judge two fresh job slips to earn a passport stamp.') + '</p>'
          : '';
        const syllabus = P.units.filter(u => u.tier === i).map(u => '<li><a href="#unit/' + esc(u.id) + '">' + esc(u.title) + '</a><small>' + esc(u.question) + '</small></li>').join('');
        return '<details><summary><span>' + esc(t.name) + '</span> ' + esc(task.title) +
          '</summary><div><p>' + esc(task.problem) + '</p><p><b>Before this stage</b> ' + esc(lesson.prior) + '</p><p><b>Course assignment</b> ' + esc(lesson.assignment) + '</p><p>' + reference(lesson.course) + ' · ' + reference(lesson.reference) + '</p>' +
          (further.length ? '<p><b>Further study</b> ' + further.map(reference).join(' · ') + '</p>' : '') +
          (i === 0 ? '<p><a href="walk.html?lesson=tickets">Start with three tickets at Koko’s window</a> · <a href="walk.html?lesson=workbench">Build the missing-box helper →</a> · <a href="walk.html?lesson=workbench&amp;lab=parts">Unplug a part and predict the trace</a> · <a href="walk.html?lesson=first-shift">Compare the three picnic jobs</a></p>' : '') +
          '<ol class="stage-syllabus">' + syllabus + '</ol>' +
          '<p><b>Show you can do it</b> ' + esc(task.check) + '</p>' + commission +
          '<a class="subcta" href="walk.html?lesson=compass&amp;rank=' + i + '">Follow this stage through town →</a> ' +
          '<a href="#tier/' + i + '">Open the ' + esc(t.name.toLowerCase()) + ' units</a> · ' +
          '<a href="' + esc(t.project.url) + '">' + esc(t.project.title) + '</a></div></details>';
      }).join('') + '</section>';
    for (const [tier, t] of P.tiers.entries()) {
      html +=
        '<section class="tier" id="tier-' +
        tier +
        '"><div class="tierhead"><span class="eyebrow">Stage ' +
        (tier + 1) +
        '</span><h2>' +
        tierNames[tier] +
        '</h2><p><b>Capstone</b> ' +
        esc(t.capstone) +
        '</p><div class="tier-study"><h3>' + esc(t.study.question) + '</h3>' +
        reference(t.study.source) + '<p>' + esc(t.study.assignment) +
        '</p><a href="#unit/' + esc(t.study.unit) + '">Practice this in town →</a></div>' +
        '<a class="subcta" href="#postcards/' + esc(P.postcards[tier].key) + '">Try a ' + tierNames[tier].toLowerCase() + ' postcard</a> ' +
        (t.project ? '<a class="subcta" href="' + esc(t.project.url) + '">' + (byUrl.get(t.project.url)?.done() ? '✓ ' : '') + esc(t.project.title) + ' →</a>' : '') +
        '</div>';
      for (const u of P.units.filter((u) => u.tier === tier)) {
        const n = unitProgress(u);
        html +=
          '<details class="unit" id="unit-' +
          u.id +
          '" ' +
          (u.id === unitId ? 'open' : '') +
          '><summary><span><small>Unit ' +
          (P.units.indexOf(u) + 1) +
          '</small><strong>' +
          esc(u.title) +
          '</strong><span class="unit-question">' + esc(u.question) + '</span></span><span>' +
          n +
          ' / ' +
          u.stops.length +
          ' stamps</span></summary><div class="unitbody"><p><b>Problem</b> ' +
          esc(u.problem) +
          '</p><p><b>Learning goal</b> ' +
          esc(u.outcome) +
          '</p><p><b>Example</b> ' +
          esc(u.example) +
          '</p><p><b>Before you start</b> ' +
          esc(u.prerequisite) +
          '</p><section class="unit-reader"><b>Start with one reading</b>' +
          reference(u.reading.source) +
          '<p><strong>Take this question into the game</strong> ' + esc(u.reading.question) +
          '</p></section><ol class="stops">' +
          u.stops
            .map((s) => {
              const e = byUrl.get(s.url);
              return (
                '<li><a href="' +
                esc(s.url.replace('#', '?study=' + u.id + '#')) +
                '">' +
                (e?.done() ? '✓ ' : '') +
                esc(e?.title || s.url) +
                '</a> · ' +
                esc(s.action) +
                '</li>'
              );
            })
            .join('') +
          '</ol><div class="assessment"><b>Prove you understand</b><p>' +
          esc(u.mastery) +
          '</p>' +
          (u.postmark ? '<a class="subcta" href="' + esc(u.postmark.url) + '">Twin Postmarks · ' + esc(u.postmark.title) + ' →</a> ' : '') +
          (u.registerPractice ? '<a class="subcta" href="' + esc(u.registerPractice) + '">Read a case with Shiori and decide when the agent can answer →</a> ' : '') +
          (u.harnessPractice ? '<a class="subcta" href="#harness-window">Repair the clockwork till with three harness lenses →</a> ' : '') +
          (u.streetPractice ? '<a class="subcta" href="' + esc(u.streetPractice.url) + '">' + esc(u.streetPractice.title) + ' →</a> ' : '') +
          (u.labs || []).map(lab => '<a class="subcta" href="' + esc(lab.studyUrl || lab.url) + '">' + esc(lab.title) + ' →</a>').join(' ') +
          '</div>' + (u.electives?.length ?
            '<details class="unit-electives"><summary>Optional town games (' + u.electives.length + ')</summary><p>Choose a game at your level. The six core stops above count toward this unit.</p><ul>' +
            u.electives.map(lesson => {
              return '<li><a href="' + esc(lesson.url.replace('#', '?study=' + u.id + '#')) + '">' +
                esc(lesson.title) + '</a> · <b>' + esc(tierNames[lesson.level]) + ' game</b> · ' + esc(lesson.goal) + '</li>';
            }).join('') + '</ul></details>' : '') +
          '<details class="extra-reading"><summary>More courses and original sources</summary><p class="refs">' +
          u.sources.filter(source => source !== u.reading.source).map(reference).join(' ') +
          '</p></details></div></details>';
      }
      html += '</section>';
    }
    root.innerHTML = html;
    if (unitId)
      requestAnimationFrame(() =>
        document.getElementById('unit-' + unitId)?.scrollIntoView({ block: 'start' }),
      );
  }
  function library() {
    navTitle('library');
    document.title = 'Courses and original sources · Miko Town';
    const kinds = [...new Set(Object.values(P.sources).map((r) => r.type))];
    root.innerHTML =
      '<section class="pathhead"><span class="eyebrow">Koko’s bookshelf</span><h1>Courses and original sources</h1><p>Choose a source by what you want to understand. Each entry links back to the town units where you can practice it.</p><a href="#path">See the curriculum in order →</a></section>' +
      kinds
        .map(
          (kind) =>
            '<section class="tier"><h2>' +
            esc(kind) +
            '</h2><div class="books">' +
            Object.entries(P.sources)
              .filter(([, r]) => r.type === kind)
              .map(
                ([id, r]) =>
                  '<article><h3><a href="' +
                  esc(r.url) +
                  '" target="_blank" rel="noopener">' +
                  esc(r.title) +
                  ' ↗</a></h3><p>' +
                  esc(r.learn) +
                  '</p><small>' +
                  P.units
                    .filter((u) => u.sources.includes(id))
                    .map((u) => '<a href="#unit/' + u.id + '">' + esc(u.title) + '</a>')
                    .join(' · ') +
                  '</small></article>',
              )
              .join('') +
            '</div></section>',
        )
        .join('');
  }
  let closeTill;
  function render() {
    closeTill?.();
    closeTill = undefined;
    route = location.hash.slice(1) || 'first-agent';
    if (route === 'harness-window') {
      navTitle('first-agent');
      document.title = 'Michi’s clockwork till · Miko Learning Town';
      root.innerHTML = '<p role="status">Opening the bakery till…</p>';
      import('./till-window.mjs?v=125').then(({showTill}) => {
        if (route !== 'harness-window') return;
        closeTill?.();
        closeTill = showTill(root);
      }).catch(() => {
        if (route === 'harness-window') root.innerHTML = '<p>The till could not load. <a href="school.html?retry=till#harness-window">Try the repair bench again</a></p>';
      });
      return;
    }
    if (route === 'library' || route === 'sources') {
      library();
      return;
    }
    if (route === 'postcards' || route.startsWith('postcards/')) {
      navTitle('postcards');
      document.title = 'Michi’s lantern postcards · Miko Town';
      SchoolPostcards.show(root, route.split('/')[1]);
      return;
    }
    if (route === 'resume' || route === 'path' || route === 'roadmap' || route.startsWith('unit/') || route.startsWith('tier/')) {
      path(route.startsWith('unit/') ? route.slice(5) : '');
      if (route === 'roadmap') requestAnimationFrame(() => document.getElementById('roadmap')?.scrollIntoView());
      if (route.startsWith('tier/'))
        requestAnimationFrame(() =>
          document.getElementById('tier-' + route.slice(5))?.scrollIntoView(),
        );
      return;
    }
    first();
    if (route === 'commission' || route.startsWith('commission/'))
      requestAnimationFrame(() => document.getElementById('commission')?.scrollIntoView());
    if (route === 'workbench')
      requestAnimationFrame(() =>
        document.getElementById('workbench')?.scrollIntoView({ block: 'start' }),
      );
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.flow !== undefined) {
      flow = Number(b.dataset.flow);
      flowText();
      return;
    }
    if (b.dataset.action && E.op(state, b.dataset.action)) {
      store('moves', state.moves);
      if (state.mode === 'graduate') store('graduated', true);
      bench();
      const next = root.querySelector('#workbench .choices button,#workbench .cta');
      next?.focus({ preventScroll: true });
    }
  });
  state = E.resume(get('moves'));
  window.addEventListener('hashchange', render);
  render();
})();
