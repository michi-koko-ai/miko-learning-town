(() => {
  const E = Tsukimi;
  const prefix = 'miko-tsukimi-v1/';
  const $ = (id) => document.getElementById(id);
  const esc = (value) =>
    String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const read = (key) => {
    try {
      return JSON.parse(localStorage.getItem(prefix + key));
    } catch {
      return null;
    }
  };
  const write = (key, v) => {
    try {
      localStorage.setItem(prefix + key, JSON.stringify(v));
    } catch {}
  };
  const allConfigs = [];
  for (const ticket of ['copy', 'request'])
    for (const cubby of ['copy', 'reply'])
      for (const scope of ['willow', 'desk'])
        for (const missing of ['borrow', 'refer'])
          allConfigs.push({ ticket, cubby, scope, missing });
  const moves = {},
    findings = new Set();
  let shift = E.examples.find((x) => x.id === read('guest')) || E.examples[0];
  let config = E.settings(read('settings')),
    latest = null,
    customRun = null;
  let feedback = '',
    badge = read('stamp/counter') === true;
  let spriteFix = read('sprite');
  if (!['original', 'sora', 'willow', 'reply'].includes(spriteFix)) spriteFix = null;
  let selectedCubby = read('cubby/' + shift.id);
  const cubbies = ['Iris', 'Maple', 'Plum', 'Wren'];
  function experiment(c) {
    if (c.ticket === 'copy' && c.cubby === 'copy') return 0;
    if (c.ticket === 'request' && c.cubby === 'reply') {
      if (c.scope === 'willow') return 1;
      if (c.scope === 'desk' && c.missing === 'refer') return 2;
    }
    return -1;
  }
  function nextExperiment() {
    const tried = new Set(allConfigs.filter((c) => findings.has(E.key(c))).map(experiment));
    return [0, 1, 2].findIndex((i) => !tried.has(i));
  }
  for (const s of E.examples) moves[s.id] = [];
  function refresh() {
    for (const s of E.examples) {
      const saved = read('episode/' + s.id);
      if (!Array.isArray(saved)) continue;
      const valid = E.play(s, saved.slice(0, 16))
        .trace.filter((e) => e.ok)
        .map((e) => e.tool);
      if (valid.length > moves[s.id].length) moves[s.id] = valid;
    }
    for (const c of allConfigs) if (read('run/' + E.key(c)) === true) findings.add(E.key(c));
    badge = badge || read('stamp/counter') === true;
  }
  function episodes() {
    return Object.fromEntries(E.examples.map((s) => [s.id, E.play(s, moves[s.id])]));
  }
  const ready = (runs) => E.examples.every((s) => runs[s.id].returned);
  const terms = { find: 'Look up', seal: 'Seal', return: 'Return' };
  function trace(rows) {
    return rows.length
      ? '<ol class="recordlist">' +
          rows
            .map(
              (e) =>
                '<li><b>' +
                terms[e.tool] +
                '</b> <code>' +
                esc(e.arg ?? 'no cubby yet') +
                '</code> → ' +
                esc(e.output) +
                (e.ok ? '' : ' · stopped') +
                '</li>',
            )
            .join('') +
          '</ol>'
      : '<p>No tool calls.</p>';
  }
  function currentStory(runs) {
    const n = E.examples.filter((s) => runs[s.id].returned).length;
    $('satchel').textContent = (badge ? '☾ Umbrella Keeper · ' : '') + n + '/4 shift receipts';
    document
      .querySelectorAll('[data-desk]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.desk === shift.desk)));
    $('guests').innerHTML = E.examples
      .filter((s) => s.desk === shift.desk)
      .map(
        (s) =>
          '<button class="quiet" data-guest="' +
          s.id +
          '" aria-pressed="' +
          (s.id === shift.id) +
          '">' +
          (runs[s.id].returned ? '✓ ' : '') +
          esc(s.ticket) +
          '</button>',
      )
      .join('');
    const state = runs[shift.id];
    $('claim').innerHTML =
      '<b>' +
      esc(shift.item) +
      '</b> · Claim ' +
      esc(shift.ticket) +
      '<br>' +
      (state.returned
        ? 'Returned from ' + esc(state.found) + ' · receipt ' + esc(shift.ticket)
        : state.found
          ? 'The lookup returned cubby ' +
            esc(state.found) +
            '. ' +
            (state.sealed ? 'The tag carries a Moon seal.' : '')
          : 'The guest has a ticket. The cubby is still unknown.');
    $('actions')
      .querySelectorAll('button')
      .forEach((b) => (b.disabled = state.returned));
    $('rack').hidden = state.found === null || state.returned;
    $('cubbies').innerHTML = cubbies
      .map(
        (c) =>
          '<button class="door" data-cubby="' +
          c +
          '" aria-pressed="' +
          (selectedCubby === c) +
          '"><span aria-hidden="true">☂</span>' +
          c +
          '</button>',
      )
      .join('');
    $('feedback').textContent = feedback;
    $('record').innerHTML =
      '<b>' + E.windows[shift.desk] + ' · ' + esc(shift.ticket) + '</b>' + trace(state.trace);
    const next = E.examples.find((s) => !runs[s.id].returned);
    $('next-guest').hidden = !state.returned;
    $('next-guest').textContent = next
      ? 'Meet the next guest · ' + next.ticket + ' →'
      : 'Go to the handbook →';
  }
  function recipes(book) {
    $('recipes').innerHTML =
      '<div class="recipes">' +
      ['willow', 'moon']
        .map((d) => {
          const r = book[d];
          if (!r)
            return (
              '<div class="recipe"><h3>' +
              E.windows[d] +
              '</h3>Serve two different guests here to learn the shared steps.</div>'
            );
          return (
            '<div class="recipe"><h3>' +
            E.windows[d] +
            '</h3><small>Learned from ' +
            r.examples.map((id) => E.examples.find((s) => s.id === id).ticket).join(' + ') +
            '</small><ol>' +
            r.steps
              .map(
                (x) =>
                  '<li>' +
                  terms[x.tool] +
                  ' <code>' +
                  esc(
                    x.from === 'literal'
                      ? x.arg
                      : x.from === 'ticket'
                        ? 'guest.ticket'
                        : 'lookup.reply',
                  ) +
                  '</code></li>',
              )
              .join('') +
            '</ol></div>'
          );
        })
        .join('') +
      '</div>';
  }
  function receipt(run) {
    return (
      '<details data-run="' +
      esc(run.id) +
      '"><summary>' +
      esc(E.windows[run.desk]) +
      ' · ' +
      esc(run.ticket) +
      ' · ' +
      esc(run.status) +
      '</summary><p>' +
      (run.routine
        ? 'Used ' + esc(E.windows[run.routine]) + '’s routine.'
        : 'No demonstrated routine here. Ask this window’s clerk.') +
      '</p>' +
      trace(run.trace) +
      '</details>'
    );
  }
  function shortName(c) {
    if (experiment(c) === 0)
      return 'Literal replay · ' + (c.scope === 'desk' ? 'match window' : 'Willow route');
    if (experiment(c) === 1) return 'One bound Willow routine';
    if (experiment(c) === 2) return 'Bound routines by window, refer unknown';
    return [
      c.ticket === 'request' ? 'guest ticket' : 'old ticket',
      c.cubby === 'reply' ? 'lookup reply' : 'old cubby',
      c.scope === 'desk' ? 'match window' : 'Willow routine',
      c.missing === 'refer' ? 'refer unknown' : 'borrow for unknown',
    ].join(' · ');
  }
  function draw() {
    refresh();
    const runs = episodes(),
      book = E.learn(runs, config);
    currentStory(runs);
    recipes(book);
    for (const [k, v] of Object.entries(config)) $('settings').elements[k].value = v;
    const complete = ready(runs);
    $('dispatch').disabled = !complete;
    $('custom').querySelector('button').disabled = !complete;
    $('export').disabled = !complete || !findings.size;
    const cues = [
      'First, test the ordinary memory of one visit. Copy the old ticket and cubby. See whether they work for new guests.',
      'Now bind the ticket to the new request and the cubby to the lookup reply. Use the Willow routine for every window and inspect a Moon visitor’s record.',
      'Match a routine to its own window and refer an unknown window to its clerk. Keep both arguments bound to the new shift.',
    ];
    const stage = nextExperiment();
    $('guidance').textContent = !complete
      ? 'Serve two guests at each window to open the festival shift.'
      : stage < 0
        ? 'All three experiments are in your shift ledger. Visit the Moon Mimic below to earn the Umbrella Keeper badge.'
        : cues[stage];
    $('result').innerHTML = !latest
      ? ''
      : '<div class="receipt"><b>' +
        esc(shortName(latest.config)) +
        '</b><br>' +
        latest.returned +
        '/4 known umbrellas returned · ' +
        latest.calls +
        ' known tool calls · Mist ' +
        latest.mist.status +
        ' (' +
        latest.mist.trace.length +
        ' calls)</div>' +
        [...latest.known, latest.mist].map(receipt).join('');
    if (complete && findings.size) {
      $('ledger').innerHTML =
        '<h3>Your shift ledger</h3>' +
        allConfigs
          .filter((c) => findings.has(E.key(c)))
          .map((c) => {
            const r = E.evaluate(E.learn(runs, c), c);
            return (
              '<div class="ledger-row"><b>' +
              esc(shortName(c)) +
              '</b> · ' +
              r.returned +
              '/4 returned · ' +
              r.calls +
              ' calls · Mist ' +
              r.mist.status +
              '</div>'
            );
          })
          .join('');
    } else $('ledger').innerHTML = '';
    const challengeOpen = complete && stage < 0;
    $('inspect').disabled = !challengeOpen;
    $('fixes').hidden = !(challengeOpen && spriteFix);
    const trial = challengeOpen && spriteFix ? E.spriteTrial(runs, spriteFix) : null;
    $('sprite-trace').innerHTML = trial
      ? '<div class="receipt"><b>' +
        trial.returned +
        '/2 sprite guests helped.</b> ' +
        {
          original:
            'Open M-104. Which value did the lookup return, and which cubby did the seal actually receive?',
          sora: 'Sora fits the first guest. Open M-105 to find out what the second guest needed.',
          willow:
            'Both lookups found a new cubby. Read the last reply to see what the Moon counter still requires.',
          reply: 'Both receipts name the current ticket and its own lookup result.',
        }[spriteFix] +
        '</div>' +
        trial.receipts.map(receipt).join('')
      : '<p>' +
        (challengeOpen
          ? 'The sprite is waiting at the Moon counter.'
          : 'Complete the three handbook comparisons to meet the sprite.') +
        '</p>';
    if (!badge && trial?.returned === 2) {
      badge = true;
      write('stamp/counter', true);
      currentStory(runs);
    }
    $('reward').textContent = badge
      ? '☾ Umbrella Keeper earned. The moon sprite carries your two window routines and knows when to ask the Mist clerk.'
      : '';
    $('custom-result').innerHTML = customRun
      ? '<p><b>Your guest · ' + esc(customRun.shift.item) + '</b></p>' + receipt(customRun.run)
      : '';
  }
  function switchGuest(id) {
    const next = E.examples.find((x) => x.id === id);
    if (!next) return;
    shift = next;
    write('guest', shift.id);
    selectedCubby = read('cubby/' + shift.id);
    feedback = '';
    draw();
  }
  document.querySelector('.counterroom').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-desk')) {
      refresh();
      const choices = E.examples.filter((s) => s.desk === b.dataset.desk);
      switchGuest((choices.find((s) => !E.play(s, moves[s.id]).returned) || choices[0]).id);
    } else if (b.dataset.guest) switchGuest(b.dataset.guest);
    else if (b.dataset.cubby) {
      selectedCubby = b.dataset.cubby;
      write('cubby/' + shift.id, selectedCubby);
      feedback =
        'The sprite is holding the tag for ' +
        selectedCubby +
        '. Choose what to do with this umbrella.';
      draw();
      $('cubbies')
        .querySelector('[data-cubby="' + selectedCubby + '"]')
        .focus({ preventScroll: true });
    } else if (b.dataset.tool) {
      refresh();
      const prior = moves[shift.id];
      if (E.play(shift, prior).returned) {
        draw();
        return;
      }
      const step = {
        tool: b.dataset.tool,
        arg: b.dataset.tool === 'find' ? shift.ticket : selectedCubby,
      };
      const after = E.play(shift, [...prior, step]),
        event = after.trace.at(-1);
      feedback = event.ok
        ? event.tool === 'find'
          ? 'The lookup replied ' + event.output + '. Pick the cubby with that name.'
          : event.output
        : event.output;
      if (event.ok) {
        moves[shift.id] = [...prior, b.dataset.tool];
        write('episode/' + shift.id, moves[shift.id]);
      }
      draw();
      if (after.returned) $('next-guest').focus({ preventScroll: true });
    } else if (b.id === 'next-guest') {
      const runs = episodes(),
        next = E.examples.find((s) => !runs[s.id].returned);
      if (next) switchGuest(next.id);
      else {
        $('settings').elements.ticket.focus();
      }
    }
  });
  $('settings').addEventListener('change', () => {
    config = E.settings(Object.fromEntries(new FormData($('settings'))));
    write('settings', config);
    latest = null;
    customRun = null;
    draw();
  });
  $('dispatch').onclick = () => {
    refresh();
    const runs = episodes();
    if (!ready(runs)) return;
    latest = E.evaluate(E.learn(runs, config), config);
    const k = E.key(config);
    findings.add(k);
    write('run/' + k, true);
    write('last-run', k);
    draw();
  };
  $('custom').onsubmit = (e) => {
    e.preventDefault();
    const f = $('custom').elements,
      runs = episodes();
    if (!ready(runs)) return;
    const ticket = f.ticket.value.trim(),
      cubby = f.cubby.value.trim();
    if (!ticket || !cubby) {
      $('custom-result').textContent = 'Enter a ticket and a cubby for this visitor.';
      return;
    }
    const s = { id: 'custom', desk: f.desk.value, ticket, cubby, item: 'Umbrella in ' + cubby };
    customRun = {
      shift: s,
      config: { ...config },
      run: E.dispatch(E.learn(runs, config), config, s),
    };
    draw();
    $('custom-result').querySelector('details').open = true;
  };
  $('sprite').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || nextExperiment() >= 0) return;
    const fix = b.id === 'inspect' ? 'original' : b.dataset.fix;
    if (!['original', 'sora', 'willow', 'reply'].includes(fix)) return;
    spriteFix = fix;
    write('sprite', fix);
    draw();
    const target = $('sprite-trace').querySelector(
      fix === 'sora' ? '[data-run="mimic2"]' : 'details',
    );
    if (target) target.open = true;
  });
  $('export').onclick = () => {
    const runs = episodes();
    if (!ready(runs)) return;
    const doc = {
      lab: 'Tsukimi Lost-and-Found',
      episodes: runs,
      settings: config,
      routines: E.learn(runs, config),
      comparisons: allConfigs
        .filter((c) => findings.has(E.key(c)))
        .map((c) => E.evaluate(E.learn(runs, c), c)),
      sprite: spriteFix ? E.spriteTrial(runs, spriteFix) : null,
      ownGuest: customRun,
    };
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }),
      ),
      a = document.createElement('a');
    a.href = url;
    a.download = 'tsukimi-handbook.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  const flow = document.createElement('town-flow');
  flow.model = TsukimiFlow;
  $('diagram').append(flow);
  refresh();
  const old = read('last-run'),
    runs = episodes();
  if (ready(runs) && old === E.key(config) && findings.has(old))
    latest = E.evaluate(E.learn(runs, config), config);
  window.addEventListener('pageshow', draw);
  draw();
})();
