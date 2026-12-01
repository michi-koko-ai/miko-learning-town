(() => {
  const E = MoonVault,
    B = MoonVaultBook,
    $ = (id) => document.getElementById(id),
    key = 'miko-moonvault-v1/';
  const esc = (v) =>
    String(v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const display = (v) =>
    v === null ? 'forgotten (null)' : typeof v === 'string' ? v : JSON.stringify(v);
  const floors = ['gate', 'shelves', 'seal'];
  const titles = { gate: 'Paper Gate', shelves: 'Ghost Shelves', seal: 'Moonseal Dragon' };
  const goals = {
    gate: 'Learn what a smoke test proves. Run two ordinary examples on this patch. A green gate lets the expedition reach tougher cases.',
    shelves:
      'Learn to diagnose a patch using a counterexample. Open a failed case, read its arriving events and compare Koko’s expected memory with what the code returned.',
    seal: 'Learn to verify an exact revision independently. Test fresh examples on the selected patch. The dragon will also ask for its gate and shelf receipts and an earlier failure analysis.',
  };
  const causes = {
    scope: 'The reader mixed two topics on the same guest’s shelf.',
    erase: 'The reader discarded the deletion before choosing the newest page.',
    revision: 'The reader trusted arrival order over the event revision.',
    tie: 'The reader ignored the sequence number on equal revisions.',
  };
  let store = {};
  try {
    store = JSON.parse(localStorage.getItem(key + 'lab')) || {};
  } catch {}
  let id = B.candidates[store.id] ? store.id : 'shelf-skip-arrival',
    floor = floors.includes(store.floor) ? store.floor : 'gate';
  let runs = Array.isArray(store.runs) ? store.runs : [],
    proposals = Array.isArray(store.proposals) ? store.proposals : [],
    publication = store.publication || null;
  let draft = store.draft || {},
    busy = false,
    suggestion = null;
  const cur = () => B.candidates[id],
    recent = (part, patch = id) => runs.findLast((r) => r.id === patch && r.suite === part);
  const pass = (part, patch = id) => E.admissible(B, patch, recent(part, patch), part);
  const failing = () =>
    runs.flatMap((r, ix) =>
      r.results
        .filter((v) => !v.pass)
        .map((v) => ({
          run: r,
          index: ix,
          observed: v,
          example: B.suites[r.suite].find((x) => x.id === v.id),
          key: ix + '/' + v.id,
        })),
    );
  const opened = (part) =>
    part === 'gate' ||
    (part === 'shelves'
      ? runs.some((r) => r.suite === 'gate' && E.full(r))
      : runs.some((r) => r.suite === 'shelves' && E.full(r)) && failing().length > 0);
  function save() {
    try {
      localStorage.setItem(
        key + 'lab',
        JSON.stringify({ id, floor, runs, proposals, publication, draft }),
      );
      if (publication) localStorage.setItem(key + 'stamp/door', 'true');
    } catch {
      $('save-status').textContent =
        'Device storage is unavailable. Download the investigation to keep it.';
    }
  }
  const short = (s) => s.slice(0, 10);
  function choose(patch) {
    if (busy || !B.candidates[patch]) return;
    id = patch;
    suggestion = null;
    $('suggestion').textContent = '';
    $('worker-status').textContent = '';
    $('judgment').textContent = '';
    const [scope, erase, order] = id.split('-');
    for (const [k, v] of Object.entries({ scope, erase, order })) $('patch').elements[k].value = v;
    save();
    paint();
  }
  function room(part) {
    if (busy || !opened(part)) return;
    floor = part;
    $('worker-status').textContent = '';
    save();
    paint();
    $('floor-name').focus({ preventScroll: true });
  }
  function ledger(r) {
    return (
      '<details class="case ' +
      (E.full(r) ? 'good' : 'bad') +
      '"><summary>Receipt identity and native comparison</summary><p class="hash">Git revision ' +
      esc(r.revision) +
      '<br>Source SHA-256 ' +
      esc(r.sourceSha) +
      '<br>Suite SHA-256 ' +
      esc(r.suiteSha) +
      '</p><p>Browser round trip ' +
      r.wallMs.toFixed(2) +
      ' ms. Recorded native Node process ' +
      B.candidates[r.id].receipts[r.suite].wallMs.toFixed(2) +
      ' ms wall, ' +
      B.candidates[r.id].receipts[r.suite].cpuMs.toFixed(2) +
      ' ms evaluation CPU. These runs use different environments.</p></details>'
    );
  }
  function cases(r) {
    return r.results
      .map((v) => {
        const t = B.suites[r.suite].find((x) => x.id === v.id);
        return (
          '<details class="case ' +
          (v.pass ? 'good' : 'bad') +
          '" ' +
          (!v.pass ? 'open' : '') +
          '><summary>' +
          (v.pass ? '✓ ' : '✧ ') +
          esc(t.name) +
          ' · ' +
          (v.pass ? 'passed' : 'failed') +
          '</summary><p>Recall ' +
          esc(t.topic) +
          ' for ' +
          esc(t.guest) +
          '. Pages arrived in this order.</p><ol class="events">' +
          (t.events
            .map(
              (e) =>
                '<li>' +
                esc(e.guest) +
                ' / ' +
                esc(e.topic) +
                '<br>Revision ' +
                e.revision +
                ' · event ' +
                e.seq +
                '<br><b>' +
                esc(display(e.value)) +
                '</b></li>',
            )
            .join('') || '<li>Empty shelf</li>') +
          '</ol><p>Expected <b>' +
          esc(display(t.expected)) +
          '</b> · reader returned <b>' +
          esc(display(v.actual)) +
          '</b></p></details>'
        );
      })
      .join('');
  }
  function defence() {
    const el = $('defence');
    if (!opened('seal')) {
      el.innerHTML =
        '<p>Bring one failed case and one patch that clears all five Ghost Shelves tests. Both records stay in the ledger.</p>';
      return;
    }
    const failures = failing(),
      choices = (f) =>
        runs
          .map((r, n) =>
            r.suite === f && E.full(r)
              ? '<option value="' +
                n +
                '" ' +
                (String(draft[f]) === String(n) ? 'selected' : '') +
                '>Run ' +
                (n + 1) +
                ' · ' +
                short(r.revision) +
                ' · ' +
                esc(r.id) +
                '</option>'
              : '',
          )
          .join('');
    el.innerHTML =
      '<img class="boss" src="assets/foe-dragon.webp" alt="Moonseal Dragon"><p>Offer three passing receipts for revision <b>' +
      short(cur().revision) +
      '</b>. Choose a real failure from an earlier run and explain the repair to the next apprentice.</p><form id="bundle">' +
      floors
        .map(
          (f) =>
            '<label>' +
            titles[f] +
            ' receipt<select name="' +
            f +
            '"><option value="">Choose a receipt</option>' +
            choices(f) +
            '</select></label>',
        )
        .join('') +
      '<label>Failed evidence<select name="failure"><option value="">Choose an observed failure</option>' +
      failures
        .map(
          (x) =>
            '<option value="' +
            x.key +
            '" ' +
            (draft.failure === x.key ? 'selected' : '') +
            '>Run ' +
            (x.index + 1) +
            ' · ' +
            esc(x.example.name) +
            ' · got ' +
            esc(display(x.observed.actual)) +
            '</option>',
        )
        .join('') +
      '</select></label><label>Cause<select name="cause"><option value="">Choose the cause</option>' +
      Object.entries(causes)
        .map(
          ([k, v]) =>
            '<option value="' +
            k +
            '" ' +
            (draft.cause === k ? 'selected' : '') +
            '>' +
            esc(v) +
            '</option>',
        )
        .join('') +
      '</select></label><label>Your field note<textarea name="note" rows="2" maxlength="1200" placeholder="What failed, and which evidence convinced you the new patch fixed it?">' +
      esc(draft.note || '') +
      '</textarea></label><button>Present the repair</button></form>' +
      (publication
        ? '<p class="slip">✦ Moonseal Keeper earned · frozen report for ' +
          short(publication.revision) +
          '.</p>'
        : '');
  }
  function paint() {
    const c = cur(),
      r = recent(floor);
    $('revision').textContent = 'Candidate ' + short(c.revision) + ' · ' + id;
    $('diff').textContent = c.diff;
    $('depth').textContent =
      (publication ? '✦ Moonseal Keeper · ' : '') +
      'Floor ' +
      (floors.indexOf(floor) + 1) +
      ' of 3 · ' +
      titles[floor];
    for (const b of document.querySelectorAll('[data-floor]')) {
      const f = b.dataset.floor;
      b.disabled = busy || !opened(f);
      if (f === floor) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    }
    $('floor-label').textContent =
      'Floor ' + (floors.indexOf(floor) + 1) + ' · ' + B.suites[floor].length + ' test cases';
    $('floor-name').textContent = titles[floor];
    $('lesson').textContent = goals[floor];
    $('test').disabled = busy;
    $('test').textContent = busy ? 'Worker is testing…' : 'Test this revision at ' + titles[floor];
    for (const el of $('patch').elements) el.disabled = busy;
    $('suggest').disabled = busy;
    $('apply').hidden = !suggestion;
    $('apply').disabled = busy;
    $('receipt').innerHTML = r
      ? '<p class="slip">Run ' +
        (runs.indexOf(r) + 1) +
        ' · ' +
        short(r.revision) +
        ' · ' +
        r.results.filter((x) => x.pass).length +
        '/' +
        r.results.length +
        ' passed</p>' +
        cases(r) +
        ledger(r)
      : '<p>No ' + titles[floor] + ' receipt for this revision.</p>';
    const next = floors[floors.indexOf(floor) + 1];
    $('next').innerHTML =
      next && opened(next)
        ? '<button class="quiet" data-next="' +
          next +
          '">Descend to ' +
          titles[next] +
          ' ↓</button>'
        : floor === 'shelves' && E.full(r) && !failing().length
          ? '<p>The dragon needs a counterexample too. Try skipping erased pages, test it here, then return to the repair.</p>'
          : '';
    $('cost').textContent =
      runs.length +
      ' worker launches · ' +
      runs.reduce((n, r) => n + r.results.length, 0) +
      ' executed cases · ' +
      proposals.length +
      ' scripted repair proposals · ' +
      runs.reduce((n, r) => n + r.wallMs, 0).toFixed(2) +
      ' ms cumulative browser verification time · 0 paid model calls.';
    $('history').innerHTML =
      runs
        .map(
          (x, n) =>
            '<li>Run ' +
            (n + 1) +
            ' · ' +
            titles[x.suite] +
            ' · ' +
            short(x.revision) +
            ' · ' +
            x.results.filter((v) => v.pass).length +
            '/' +
            x.results.length +
            ' · ' +
            x.wallMs.toFixed(2) +
            ' ms</li>',
        )
        .join('') || '<li>Run the first gate test to open the ledger.</li>';
    defence();
  }
  async function test() {
    if (busy) return;
    busy = true;
    const target = id,
      suite = floor;
    paint();
    $('worker-status').textContent = 'Checking source, Git objects and test suite…';
    try {
      const r = await E.test(B, target, suite);
      runs.push(r);
      $('worker-status').textContent = E.full(r)
        ? 'All cases on this floor passed.'
        : 'Counterexample found. Open the failed page below.';
      save();
    } catch (e) {
      $('worker-status').textContent = 'The worker could not produce a receipt. ' + e.message;
    } finally {
      busy = false;
      paint();
    }
  }
  $('patch').onchange = () => {
    const p = Object.fromEntries(new FormData($('patch')));
    choose([p.scope, p.erase, p.order].join('-'));
  };
  document.querySelector('.stairs').onclick = (e) => {
    const f = e.target.closest('[data-floor]')?.dataset.floor;
    if (f) room(f);
  };
  $('next').onclick = (e) => {
    const f = e.target.closest('[data-next]')?.dataset.next;
    if (f) room(f);
  };
  $('test').onclick = test;
  $('suggest').onclick = () => {
    const fail = failing().findLast(
      (x) => x.run.id === id && E.permits(id, E.proposal(id, x.example.lesson)),
    );
    if (!fail) {
      $('suggestion').textContent =
        'The helper needs a failed test on the current revision. Run the Ghost Shelves suite or inspect the independent cases.';
      return;
    }
    const next = E.proposal(id, fail.example.lesson);
    suggestion = { from: id, next, case: fail.example.id, run: fail.index + 1 };
    proposals.push({ ...suggestion });
    save();
    paint();
    $('suggestion').textContent =
      'Run ' +
      suggestion.run +
      ' returned ' +
      display(fail.observed.actual) +
      ' for “' +
      fail.example.name +
      '”. ' +
      causes[fail.example.lesson] +
      ' Proposed settings · ' +
      next +
      '. The harness permits this single-setting edit.';
  };
  $('apply').onclick = () => {
    if (!suggestion || suggestion.from !== id || !E.permits(id, suggestion.next)) return;
    const n = suggestion.next;
    choose(n);
    $('suggestion').textContent =
      'Edit applied. Test revision ' + short(cur().revision) + ' to collect its own receipt.';
  };
  $('defence').addEventListener('input', (e) => {
    const form = e.target.closest('#bundle');
    if (form) {
      draft = Object.fromEntries(new FormData(form));
      save();
    }
  });
  $('defence').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    draft = form;
    const bundle = floors.map((f) => (form[f] === '' ? null : runs[Number(form[f])]));
    for (const [n, f] of floors.entries())
      if (!E.admissible(B, id, bundle[n], f)) {
        $('judgment').textContent =
          'The ' +
          titles[f] +
          ' receipt must pass on the exact selected revision ' +
          short(cur().revision) +
          '.';
        save();
        return;
      }
    const fail = failing().find((x) => x.key === form.failure);
    if (!fail || fail.example.lesson !== form.cause) {
      $('judgment').textContent =
        'Match the observed failure to its cause. The failed test lists the arriving pages, expectation and actual reply.';
      return;
    }
    if (form.note.trim().length < 12) {
      $('judgment').textContent =
        'Add a field note explaining what failed and what the repair changed.';
      return;
    }
    publication = {
      revision: cur().revision,
      sourceSha: cur().sourceSha,
      id,
      note: form.note.trim(),
      cause: causes[form.cause],
      counterexample: {
        revision: fail.run.revision,
        case: fail.example,
        actual: fail.observed.actual,
      },
      receipts: structuredClone(bundle),
      metrics: {
        workerLaunches: runs.length,
        testCases: runs.reduce((n, r) => n + r.results.length, 0),
        elapsedMs: runs.reduce((n, r) => n + r.wallMs, 0),
        modelApiCalls: 0,
        scriptedProposals: proposals.length,
      },
    };
    $('judgment').textContent =
      'The Moonseal Dragon accepts the repair. Your failure analysis and three receipts are frozen together.';
    save();
    paint();
  });
  function download(name, data, type) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $('save-report').onclick = () => {
    download(
      'moonseal-investigation.json',
      JSON.stringify({ selected: id, publication, runs, proposals }, null, 2),
      'application/json',
    );
    $('save-status').textContent = 'Investigation saved with its original receipts.';
  };
  $('save-patch').onclick = () => download('reader.js', cur().source, 'text/javascript');
  const flow = document.createElement('town-flow');
  flow.dataset.model = encodeURIComponent(JSON.stringify(B.flow));
  $('flow').append(flow);
  $('floor-name').tabIndex = -1;
  choose(id);
})();
