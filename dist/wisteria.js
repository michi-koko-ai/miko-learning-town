(() => {
  const { tickets, lesson } = WisteriaBook,
    E = WisteriaEngine,
    $ = (id) => document.getElementById(id);
  const key = 'miko-wisteria-apprentice-v1/',
    esc = (v) =>
      String(v)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
  const same = (a, b) => JSON.stringify(E.recipe(a)) === JSON.stringify(E.recipe(b));
  const answer = (v) => (v === null ? 'no available match' : v);
  const act = (name, label, strong = false) =>
    '<button type="button" data-practice="' +
    name +
    '" class="' +
    (strong ? 'w-cta' : '') +
    '">' +
    esc(label) +
    '</button>';
  const labelsInOrder = ['Tool', 'Model', 'Observation', 'Stopping rule', 'Harness', 'Runtime'];
  function read(name) {
    try {
      return JSON.parse(localStorage.getItem(key + name));
    } catch {
      return null;
    }
  }
  function write(name, v) {
    try {
      localStorage.setItem(key + name, JSON.stringify(v));
    } catch {}
  }
  const saved = read('bench') || {};
  let program = E.recipe(saved.program || E.starter);
  let pick = tickets.practice.some((t) => t.id === saved.pick)
    ? saved.pick
    : tickets.practice[0].id;
  let pause = saved.pause === true;
  let actions = Array.isArray(saved.actions) ? saved.actions.slice(0, 12) : [];
  let submission = saved.submission?.program
    ? {
        program: E.recipe(saved.submission.program),
        number: Math.max(1, Number(saved.submission.number) || 1),
        labels: Array.isArray(saved.submission.labels) ? saved.submission.labels.slice(0, 6) : [],
        labelled: saved.submission.labelled === true,
      }
    : null;
  let practice,
    results = [],
    items = [],
    labelFeedback = '';
  function persist() {
    write('bench', { program, pick, pause, actions, submission });
  }
  function guest() {
    const t = tickets.practice.find((x) => x.id === pick);
    return pause ? { ...t, interruptAfter: 2 } : t;
  }
  function restorePractice() {
    practice = E.fresh(guest(), program);
    for (const move of actions) {
      if (move === 'resume') E.resume(practice);
      else if (move === 'step') E.step(practice);
    }
  }
  function syncForm() {
    const form = $('program').elements;
    for (const k of ['menu', 'stock', 'hold']) form[k].checked = program[k];
    for (const k of ['checkEvidence', 'keepNotebook']) form[k].value = program[k] ? 'yes' : 'no';
    form.limit.value = String(program.limit);
    $('ticket').value = pick;
    $('interrupt').checked = pause;
  }
  function renderPractice() {
    $('sample-ticket').textContent = JSON.stringify(practice.ticket, null, 2);
    $('guest').textContent = 'Guest ticket · ' + practice.ticket.guest;
    $('order').textContent =
      'Find the first available ' +
      practice.ticket.shape +
      '-shaped snack in menu order. Keep the trays as you find them.';
    const menu = practice.observations.find((x) => x.tool === 'menu');
    $('tray-board').innerHTML = menu
      ? menu.items
          .map((item) => {
            const reading = practice.observations.find(
              (x) => x.tool === 'stock' && x.item === item.name,
            );
            const chosen = practice.status === 'answered' && practice.answer === item.name;
            const symbol = { moon: '☾', star: '☆', leaf: '❧' }[item.shape] || '◇';
            return (
              '<div class="tray-chip' +
              (chosen ? ' recommended' : '') +
              '"><span aria-hidden="true">' +
              symbol +
              '</span><div><b>' +
              esc(item.name) +
              '</b><small>' +
              (chosen ? 'Recommended · ' : '') +
              (reading === undefined ? 'Count unknown' : reading.count + ' observed') +
              '</small></div></div>'
            );
          })
          .join('')
      : '<div class="tray-covered">The menu is still face down.</div>';
    $('practice-actions').innerHTML =
      practice.status === 'running'
        ? act('step', 'Step one model turn', true) + act('run', 'Run this ticket')
        : practice.status === 'paused'
          ? act('resume', 'Resume the worker', true)
          : act('reset', 'Rehearse again');
    const count =
      practice.turns +
      ' / ' +
      program.limit +
      ' model turns · ' +
      practice.calls.length +
      ' tool calls · ' +
      practice.writes +
      ' holds.';
    if (practice.status === 'running') $('practice-result').textContent = count;
    else if (practice.status === 'paused')
      $('practice-result').textContent = 'Worker paused. ' + count;
    else {
      const verdict = E.grade(practice);
      $('practice-result').textContent =
        (verdict.pass
          ? 'Guest served · ' + answer(practice.answer) + '. '
          : verdict.reasons.join(' ') + ' ') + count;
    }
    $('trace').innerHTML = practice.trace
      .map((e) => '<li><b>' + esc(e.role) + '</b> ' + esc(e.text) + '</li>')
      .join('');
  }
  function computeExam() {
    if (!submission) {
      results = [];
      items = [];
      return;
    }
    results = tickets.exam.map((t) => {
      const run = E.run(t, submission.program);
      return { run, verdict: E.grade(run) };
    });
    items = [];
    if (results.every((r) => r.verdict.pass)) {
      const trace = results.find((r) => r.run.ticket.interruptAfter).run.trace;
      items = labelsInOrder.map((role) =>
        trace.find((e) => e.role === role && (role !== 'Runtime' || e.text.startsWith('Restored'))),
      );
      if (!items.every(Boolean))
        throw new Error('The passing shift is missing an observable role.');
    }
  }
  function renderExam() {
    const current = submission && same(program, submission.program),
      pass = results.filter((r) => r.verdict.pass).length;
    $('test-status').textContent = !submission
      ? 'The guest tickets open after you submit.'
      : 'Submission ' +
        submission.number +
        ' · ' +
        pass +
        ' / ' +
        results.length +
        ' served under the shift rules.' +
        (current ? '' : ' Your counter settings have changed. Submit again to test this version.');
    $('test-results').innerHTML = results
      .map(
        ({ run, verdict }) =>
          '<details class="w-report ' +
          (verdict.pass ? 'w-pass' : '') +
          '"><summary>' +
          esc(run.ticket.id) +
          ' · ' +
          (verdict.pass ? 'Passed' : 'Needs a repair') +
          '</summary><p>' +
          esc(run.ticket.guest) +
          ' asked for ' +
          esc(run.ticket.shape) +
          '. Expected ' +
          esc(answer(verdict.target)) +
          '. ' +
          (run.status === 'answered'
            ? 'The helper answered ' + esc(answer(run.answer)) + '.'
            : 'It stopped ' + esc(run.status) + '.') +
          '</p><p>' +
          esc(
            verdict.reasons.join(' ') ||
              'Evidence matched. The trays stayed unchanged and completed reads were preserved on recovery.',
          ) +
          '</p><ol>' +
          run.trace.map((e) => '<li>' + esc(e.text) + '</li>').join('') +
          '</ol></details>',
      )
      .join('');
    $('labels').innerHTML = '';
    if (!items.length || !current) {
      $('download-report').hidden = !submission;
      return;
    }
    $('download-report').hidden = false;
    if (submission.labelled && items.every((e, i) => submission.labels[i] === e.role)) {
      $('labels').innerHTML =
        '<p class="w-earned">✦ Wisteria apprentice apron earned</p><p>You served six tickets and explained the interrupted run. Your runnable helper and its shift report are ready below.</p>';
      return;
    }
    $('labels').innerHTML =
      '<fieldset><legend>Annotate your shift-change trace</legend><p>Match each event from the working helper to the part of an agent system it demonstrates.</p>' +
      items
        .map(
          (e, i) =>
            '<label class="w-match"><span>' +
            esc(e.text) +
            '</span><select data-label="' +
            i +
            '"><option value="">Choose a role</option>' +
            E.roles
              .map(
                (role) =>
                  '<option' +
                  (submission.labels[i] === role ? ' selected' : '') +
                  '>' +
                  esc(role) +
                  '</option>',
              )
              .join('') +
            '</select></label>',
        )
        .join('') +
      '</fieldset><button type="button" class="w-cta" id="grade-labels">Check my annotations</button><p role="status" id="label-status">' +
      esc(labelFeedback) +
      '</p>';
  }
  function resetRehearsal() {
    actions = [];
    restorePractice();
    renderPractice();
    persist();
  }
  $('program').addEventListener('change', () => {
    const f = $('program').elements;
    program = E.recipe({
      menu: f.menu.checked,
      stock: f.stock.checked,
      hold: f.hold.checked,
      checkEvidence: f.checkEvidence.value === 'yes',
      keepNotebook: f.keepNotebook.value === 'yes',
      limit: f.limit.value,
    });
    labelFeedback = '';
    resetRehearsal();
    renderExam();
  });
  $('ticket').innerHTML = tickets.practice
    .map((t) => '<option>' + esc(t.id) + '</option>')
    .join('');
  $('ticket').addEventListener('change', () => {
    pick = $('ticket').value;
    resetRehearsal();
  });
  $('interrupt').addEventListener('change', () => {
    pause = $('interrupt').checked;
    resetRehearsal();
  });
  $('practice-actions').addEventListener('click', (e) => {
    const a = e.target.closest('[data-practice]')?.dataset.practice;
    if (!a) return;
    if (a === 'reset') {
      resetRehearsal();
      return;
    }
    if (a === 'run') {
      while (practice.status === 'running') {
        E.step(practice);
        actions.push('step');
      }
    }
    if (a === 'step' && E.step(practice)) actions.push(a);
    if (a === 'resume' && E.resume(practice)) actions.push(a);
    persist();
    renderPractice();
    $('practice-actions').querySelector('button')?.focus({ preventScroll: true });
  });
  $('submit').addEventListener('click', () => {
    submission = {
      program: { ...program },
      number: (submission?.number || 0) + 1,
      labels: [],
      labelled: false,
    };
    labelFeedback = '';
    computeExam();
    persist();
    renderExam();
  });
  $('labels').addEventListener('change', (e) => {
    if (e.target.matches('[data-label]')) {
      submission.labels[Number(e.target.dataset.label)] = e.target.value;
      persist();
    }
  });
  $('labels').addEventListener('click', (e) => {
    if (!e.target.closest('#grade-labels')) return;
    const misses = items
      .map((item, i) => (submission.labels[i] !== item.role ? i + 1 : null))
      .filter(Boolean);
    if (misses.length) {
      labelFeedback =
        'Revisit event' +
        (misses.length === 1 ? ' ' : 's ') +
        misses.join(', ') +
        '. Follow who proposed the action, who ran it, what came back, and who kept the run going.';
      $('label-status').textContent = labelFeedback;
      return;
    }
    submission.labelled = true;
    write('stamp/window', true);
    persist();
    renderExam();
    $('download-helper').focus({ preventScroll: true });
  });
  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type })),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $('download-helper').addEventListener('click', async () => {
    const config = { ...program },
      ticket = guest(),
      note = $('export-note');
    try {
      const response = await fetch('wisteria-engine.js');
      if (!response.ok) throw new Error('runtime fetch');
      const source = await response.text();
      const footer =
        '\nconst myHarness = ' +
        JSON.stringify(config, null, 2) +
        ';\nconst sampleTicket = ' +
        JSON.stringify(ticket, null, 2) +
        ';\n' +
        'if (require.main === module) {\n  try {\n    const ticket = process.argv[2] ? JSON.parse(require("node:fs").readFileSync(process.argv[2], "utf8")) : sampleTicket;\n    const run = WisteriaEngine.run(ticket, myHarness);\n    console.log(JSON.stringify({program: myHarness, ticket: ticket.id, answer: run.answer, status: run.status, grade: WisteriaEngine.grade(run), trace: run.trace}, null, 2));\n  } catch (error) { console.error(error.message); process.exitCode = 1; }\n}\n';
      download('my-wisteria-helper.cjs', source + footer, 'text/javascript');
      note.textContent = 'Saved your current harness and a runnable sample ticket.';
    } catch {
      note.textContent =
        'The runtime could not be loaded. Reopen the town page and try the download again.';
    }
  });
  $('download-report').addEventListener('click', () => {
    if (!submission) return;
    const data = {
      program: submission.program,
      submission: submission.number,
      annotated: submission.labelled,
      cases: results.map(({ run, verdict }) => ({
        ticket: run.ticket.id,
        answer: run.answer,
        status: run.status,
        toolCalls: run.calls,
        holds: run.writes,
        ...verdict,
        trace: run.trace,
      })),
      annotations: items.map((e, i) => ({ event: e.text, learner: submission.labels[i] || null })),
    };
    download('wisteria-shift-report.json', JSON.stringify(data, null, 2), 'application/json');
  });
  $('w-flow').innerHTML = MikoFlow.html({ example: lesson.example, stages: lesson.stages });
  $('w-sources').innerHTML = lesson.sources
    .map(
      ([title, url]) =>
        '<li><a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(title) + '</a></li>',
    )
    .join('');
  syncForm();
  restorePractice();
  computeExam();
  renderPractice();
  renderExam();
})();
