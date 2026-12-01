(() => {
  const $ = (id) => document.getElementById(id);
  const { cases, recipes, flow } = WishWorkshop;
  const saveKey = 'miko-tanabata-v1/play';
  const stampKey = 'miko-tanabata-v1/stamp/tree';
  const counters = [
    {
      title: 'The ink imp’s stamp',
      maker: 'LangGraph · Interrupt and re-entry',
      charm: 'Ink Imp Charm',
      art: 'An ink imp stamps a paper star as Michi raises her stop paddle.',
      problem:
        'Koko wants to decline her wish. The ink imp insists the ink will disappear if you say no. Can you spot his trick and fix the counter?',
      goal: 'Place a human decision before an external write. On resume, a graph node starts again from its beginning.',
      jobs: ['graph-early-decline', 'graph-guarded-decline'],
      tasks: ['Catch the imp stamping a declined wish', 'Repair the counter and decline again'],
      kits: [
        ['early', 'Stamp → ask'],
        ['guarded', 'Ask → stamp on yes'],
      ],
    },
    {
      title: 'The purple wish window',
      maker: 'OpenAI Agents SDK · Pending tool approvals',
      charm: 'Violet Wish Ribbon',
      art: 'Koko brings a folded wish to a lamplit festival window.',
      problem:
        'The clerk prepared a stamp_star call. Koko can put her wish on the tree or keep it private. Does opening the request already mark the paper?',
      goal: 'Read a pending tool call, approve or decline that call, and check the physical result in the shop ledger.',
      jobs: ['sdk-plain-approve', 'sdk-plain-decline'],
      tasks: ['Send one approved wish to the tree', 'Keep one declined wish private'],
      kits: [['plain', 'Pause the proposed tool call']],
    },
    {
      title: 'The origami echo fox',
      maker: 'Recovery · Replaying stale approval state',
      charm: 'Twin Star Knot',
      art: 'An origami fox offers two identically stamped stars beneath the bamboo tree.',
      problem:
        'The fox has a copy of the original pending envelope. It will reopen and approve that same copy twice. Koko only ordered one paper star.',
      goal: 'Give one logical wish a stable key. Inspect whether the second invocation created a new row or returned the existing receipt.',
      jobs: ['sdk-plain-approve', 'sdk-keyed-approve'],
      tasks: [
        'Find the duplicate in the plain ledger',
        'Keep one star when the same envelope reopens',
      ],
      kits: [
        ['plain', 'Use a fresh receipt every time'],
        ['keyed', 'Reuse the key for wish-7'],
      ],
    },
  ];
  const phases = ['rig', 'pause', 'forecast', 'echo', 'audit', 'ribbon'];
  let old;
  try {
    old = JSON.parse(localStorage.getItem(saveKey));
  } catch {}
  const marks = new Set();
  for (const [i, counter] of counters.entries()) {
    if (i && !counters[i - 1].jobs.every((id) => marks.has(i - 1 + '/' + id))) break;
    for (const id of counter.jobs) {
      if (Array.isArray(old?.marks) && old.marks.includes(i + '/' + id)) marks.add(i + '/' + id);
    }
  }
  const finished = (i) => counters[i].jobs.every((id) => marks.has(i + '/' + id));
  const unlocked = (i) => i === 0 || finished(i - 1);
  let floor =
    Number.isInteger(old?.floor) && counters[old.floor] && unlocked(old.floor) ? old.floor : 0;
  let policy = counters[floor].kits.some(([id]) => id === old?.policy)
    ? old.policy
    : counters[floor].kits[0][0];
  let approve = old?.approve === true;
  let phase = phases.includes(old?.phase) ? old.phase : 'rig';
  let guess = [0, 1, 2].includes(old?.guess) ? old.guess : null;
  let message = '';
  if (floor === 2) approve = true;
  if (phase === 'echo' && floor !== 2) phase = 'rig';
  const caseKey = () =>
    [floor ? 'sdk' : 'graph', policy, approve ? 'approve' : 'decline'].join('-');
  function save() {
    try {
      localStorage.setItem(
        saveKey,
        JSON.stringify({ floor, policy, approve, phase, guess, marks: [...marks] }),
      );
      if (finished(2)) localStorage.setItem(stampKey, 'true');
    } catch {}
  }
  const button = (action, label, primary = false) =>
    '<button data-do="' +
    action +
    '"' +
    (primary ? ' class="primary"' : '') +
    '>' +
    label +
    '</button>';
  const outcomeNames = ['0 stars', '1 star', '2 stars'];
  const snapshotIndex = () =>
    ['audit', 'ribbon'].includes(phase)
      ? floor === 2
        ? 2
        : 1
      : phase === 'echo' || (phase === 'forecast' && floor === 2)
        ? 1
        : 0;
  function prompt(title, text, buttons) {
    return (
      '<h3 tabindex="-1">' +
      title +
      '</h3><p>' +
      text +
      '</p><div class="actions">' +
      buttons +
      '</div>'
    );
  }
  function audit(series) {
    if (floor === 0)
      return {
        title: 'Which entry proves the node ran again?',
        answer: 'entry',
        options: [
          ['receipt', 'The last paper receipt'],
          ['entry', 'The second “enter window”'],
          ['wish', 'The original wish ID'],
        ],
        hint: 'A shop receipt counts a stamp. Look for the event the graph records each time it enters the window.',
      };
    if (floor === 1)
      return {
        title: 'Which evidence establishes what happened to the paper?',
        answer: 'ledger',
        options: [
          ['request', 'Pending call-7'],
          ['ledger', approve ? 'Shop row S-1 for this wish' : 'Shop query · zero receipt rows'],
          ['reply', 'The approval decision'],
        ],
        hint: 'A pending call or decision describes intent. Find the direct read of the paper shop.',
      };
    const last = series[2].events.at(-1);
    return {
      title: 'What did the shop do on the second invocation?',
      answer: last,
      options: [
        ['stamp paper', 'Printed another paper star'],
        ['cancel', 'Cancelled the second invocation'],
        ['return prior receipt', 'Returned the earlier receipt'],
      ],
      hint: 'Read the last event in the trace. Both runs reached the stamp tool.',
    };
  }
  function renderDesk(counter, series) {
    const task = counter.tasks.find((_, i) => !marks.has(floor + '/' + counter.jobs[i]));
    const mission =
      '<p class="cue">' +
      (task ? 'Wish to earn · ' + task : 'Both wishes tied to the tree') +
      '</p>';
    const go = button('start', 'Ring the workshop bell', true);
    if (phase === 'rig')
      return (
        mission +
        '<h3 tabindex="-1">Set up the counter</h3><div class="kits">' +
        counter.kits
          .map(
            ([id, name]) =>
              '<button data-kit="' +
              id +
              '" aria-pressed="' +
              (id === policy) +
              '">' +
              name +
              '</button>',
          )
          .join('') +
        '</div><p class="cue">Replay the measured Python run for this arrangement.</p>' +
        go
      );
    if (phase === 'pause') {
      const request = series[0].request;
      const ticket = floor
        ? request.tool + '(' + request.arguments.guest + ') · ' + request.call
        : request.wish + ' · ' + request.guest;
      const buttons =
        (floor === 2 ? '' : button('decline', 'Keep my wish private')) +
        button('approve', 'Approve my wish', true);
      return (
        mission +
        '<div class="ticket"><b>Pending request</b>' +
        ticket +
        '</div>' +
        prompt(
          'Koko holds up her paddle',
          floor === 2
            ? 'Approve once. The fox is keeping an untouched copy of this pending envelope.'
            : 'Choose for this run. You can leave and reopen the workshop while the request is paused.',
          buttons,
        )
      );
    }
    if (phase === 'echo')
      return (
        mission +
        prompt(
          'The first star has dried',
          'The shop now holds ' +
            series[1].receipts.join(', ') +
            '. The fox offers the old pending envelope to a fresh worker. Open it and grant the same approval again.',
          button('replay', 'Open the fox’s copied envelope', true),
        )
      );
    if (phase === 'forecast')
      return (
        mission +
        prompt(
          'Hang your prediction',
          'How many paper stars will the shop contain after this ' +
            (floor === 2 ? 'second approval' : approve ? 'approval' : 'decline') +
            '? Tying a ribbon reveals the next recorded snapshot.',
          outcomeNames.map((s, i) => button('guess-' + i, '✧ ' + s)).join(''),
        )
      );
    if (phase === 'audit') {
      const question = audit(series);
      return prompt(
        question.title,
        'Your prediction was ' +
          outcomeNames[guess] +
          '. The ledger returned ' +
          outcomeNames[series.at(floor === 2 ? 2 : 1).receipts.length] +
          '. Inspect the record below and tie the evidence ribbon.',
        question.options.map(([id, name]) => button('audit-' + id, name)).join(''),
      );
    }
    const next =
      finished(floor) && floor < 2 ? button('next', 'Walk to the next counter →', true) : '';
    return (
      prompt(
        finished(floor) ? counter.charm + ' earned' : 'A ribbon for your casebook',
        task
          ? 'Koko still needs this wish: ' + task + '.'
          : 'Your two recorded cases hang together on the bamboo.',
        next +
          button(
            'reset',
            finished(floor) ? 'Try another arrangement' : 'Set up the next wish',
            !next,
          ),
      ) +
      (finished(2)
        ? '<p><button data-do="ferry" class="primary">Take the midnight ferry challenge →</button></p><a href="journey.html">See your Twin Star Knot on the game trail</a>'
        : '')
    );
  }
  function ledger(series) {
    const table = $('ledger');
    table.hidden = phase === 'rig';
    if (table.hidden) return;
    const index = snapshotIndex();
    const latest = series[index];
    const labels = ['Paused in process 1', 'Resumed in process 2', 'Old envelope in process 3'];
    table.innerHTML =
      '<h2>Paper shop ledger</h2><p>Each line is a separate SQLite read after the worker exited.</p>' +
      series
        .slice(0, index + 1)
        .map(
          (snap, i) =>
            '<div class="ledger-row"><b>' +
            labels[i] +
            '</b><span class="stars">' +
            (snap.receipts.length
              ? snap.receipts.map((id) => '<span class="paper">★ ' + id + '</span>').join('')
              : '0 stars · empty ledger') +
            '</span></div>',
        )
        .join('') +
      '<p><b>Events so far</b> · ' +
      (latest.events.join(' → ') || 'No tool or shop events yet') +
      '</p>' +
      (latest.answer ? '<p><b>SDK final output</b> · ' + latest.answer + '</p>' : '') +
      '<small>Recorded with ' +
      (floor ? 'openai-agents ' : 'langgraph ') +
      latest.version +
      (floor ? ' · openai ' + latest.client : ' · SQLite checkpointer ' + latest.saver) +
      '</small>';
  }
  function draw(focus = false) {
    const counter = counters[floor],
      series = cases[caseKey()];
    $('hangers').innerHTML = counters
      .map(
        (c, i) =>
          '<button data-floor="' +
          i +
          '"' +
          (floor === i ? ' aria-current="step"' : '') +
          (unlocked(i) ? '' : ' disabled') +
          '>' +
          (finished(i) ? '★ ' : '') +
          ['Ink imp', 'Wish window', 'Echo fox'][i] +
          '</button>',
      )
      .join('');
    $('maker').textContent = counter.maker;
    $('station').textContent = counter.title;
    $('problem').textContent = counter.problem;
    $('goal').textContent = counter.goal;
    $('painting').dataset.floor = floor;
    $('painting').setAttribute('aria-label', counter.art);
    const n = counter.jobs.filter((id) => marks.has(floor + '/' + id)).length;
    $('charm').textContent = finished(floor)
      ? '★ ' + counter.charm
      : n + ' / 2 wishes · ' + counter.charm;
    $('desk').innerHTML = renderDesk(counter, series) + '<p class="seal-note" role="status"></p>';
    $('desk').querySelector('[role=status]').textContent = message;
    $('recipe').textContent = recipes[floor === 0 ? 'graph' : floor === 1 ? 'sdk' : 'shop'];
    $('ferry').hidden = floor !== 2 || !finished(2);
    ledger(series);
    if (focus) $('desk').querySelector('h3')?.focus({ preventScroll: true });
  }
  function arrange(i) {
    floor = i;
    phase = 'rig';
    guess = null;
    approve = floor === 2;
    const unmet = counters[i].jobs.find((id) => !marks.has(i + '/' + id));
    policy = unmet?.split('-')[1] || counters[i].kits[0][0];
  }
  $('tree').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !b.closest('#desk,#hangers')) return;
    message = '';
    if (b.hasAttribute('data-floor')) {
      const n = Number(b.dataset.floor);
      if (!unlocked(n)) return;
      if (n !== floor) arrange(n);
    } else if (b.dataset.kit && phase === 'rig') policy = b.dataset.kit;
    else {
      const act = b.dataset.do || '';
      if (act === 'ferry' && finished(2)) {
        $('ferry').scrollIntoView({ block: 'start' });
        $('ferry').querySelector('h3').focus({ preventScroll: true });
        return;
      }
      if (act === 'start' && phase === 'rig') phase = 'pause';
      else if (['decline', 'approve'].includes(act) && phase === 'pause') {
        approve = act === 'approve';
        phase = floor === 2 ? 'echo' : 'forecast';
      } else if (act === 'replay' && phase === 'echo') phase = 'forecast';
      else if (act.startsWith('guess-') && phase === 'forecast') {
        guess = Number(act.slice(6));
        phase = 'audit';
      } else if (act.startsWith('audit-') && phase === 'audit') {
        const question = audit(cases[caseKey()]);
        if (act.slice(6) !== question.answer) {
          $('desk').querySelector('[role=status]').textContent = question.hint;
          return;
        }
        if (counters[floor].jobs.includes(caseKey())) marks.add(floor + '/' + caseKey());
        else
          message =
            'This comparison is in your casebook for the current run. Try the posted wish to earn the charm.';
        phase = 'ribbon';
      } else if (act === 'reset') arrange(floor);
      else if (act === 'next' && floor < 2 && finished(floor)) arrange(floor + 1);
      else return;
    }
    save();
    draw(!b.hasAttribute('data-kit'));
    if (b.hasAttribute('data-kit'))
      $('desk')
        .querySelector('[data-kit="' + policy + '"]')
        .focus({ preventScroll: true });
  });
  const diagram = document.createElement('town-flow');
  diagram.model = flow;
  $('flow').replaceWith(diagram);
  draw();
})();
