const $ = (id) => document.getElementById(id);
const key = 'miko-kagura-stage-v1';
const sdkName = { openai: 'OpenAI Agents SDK', adk: 'Google ADK' };
const acts = [
  {
    title: 'A note behind the curtain',
    sdk: 'openai',
    order:
      'Michi promised to introduce the guest. Koko must read the mask, then send her finding back for Michi to announce.',
    goal: 'Call a specialist as a tool while the host keeps the conversation.',
    mode: 'card',
    example:
      'A travel assistant asks a baggage specialist for the weight allowance, then includes it in its own itinerary.',
    question: 'Which part of the guest’s message reached Koko?',
    options: [
      ['brief', 'The short mask-reading request'],
      ['seat', 'The whole opening, including Pine 8'],
    ],
    miss: 'Inspect Koko’s beat. Her input lists the exact cue her model received.',
  },
  {
    title: 'Give the fitter the floor',
    sdk: 'adk',
    order:
      'This guest wants Koko to explain the mask and handle their fitting question afterward. Michi should introduce the specialist and step aside.',
    goal: 'Hand the conversation to a specialist and follow the next guest turn.',
    mode: 'mic',
    example:
      'A support host transfers an ongoing billing conversation to a specialist who can discuss the next invoice with the customer.',
    question: 'The guest returns with a fitting question. Who answered it?',
    options: [
      ['Michi', 'Michi, the host'],
      ['Koko', 'Koko, the fitter'],
    ],
    miss: 'Look at the actor who spoke after the guest’s second question.',
  },
  {
    title: 'The echo moth steals a cue',
    sdk: 'openai',
    order:
      'Koko took the microphone, but after intermission Michi answered in her place. The stage crew kept the transcript. Replay the broken cue, then repair the next run.',
    goal: 'Track the active agent separately from conversation history.',
    mode: 'mic',
    example:
      'A claims specialist can own the next customer reply even when another worker has a copy of the whole ticket.',
    question: 'On the broken run, which part did Michi still have?',
    options: [
      ['neither', 'Only the new fitting question'],
      ['seat', 'The guest’s earlier seat and the new question'],
    ],
    miss: 'Open the broken-run evidence below. Look for Pine 8 in the next model input.',
  },
  {
    title: 'Find the right rehearsal book',
    sdk: 'adk',
    order:
      'The echo moth swapped Koko’s session book for a blank one. Play the missing-session run. Give the guest back to the fitter with the opening still in view.',
    goal: 'Use the same ADK session so its recorded transfer can guide the next turn.',
    mode: 'mic',
    example:
      'On a support desk, giving a returning customer a fresh session can send them back to reception and hide their earlier request.',
    question: 'What happened in the fresh ADK session?',
    options: [
      ['seat', 'Michi spoke and saw Pine 8'],
      ['blank', 'Michi spoke and received only the new question'],
    ],
    miss: 'Inspect the broken-run evidence. A fresh ADK session has no earlier guest message in this experiment.',
  },
];
const btn = (action, label) =>
  '<button type="button" data-act="' + action + '">' + label + '</button>';
const escapeText = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const contracts = {
  advice: {
    title: 'A baggage allowance',
    task: 'The host must give both replies and keep the seat out of the specialist’s brief. On the follow-up, the host still needs the seat.',
    owners: ['Michi', 'Michi'],
    specialistSeat: false,
  },
  fitting: {
    title: 'An ongoing fitting',
    task: 'The fitter must own both replies and see the guest’s original seat on both turns.',
    owners: ['Koko', 'Koko'],
    specialistSeat: true,
  },
  return: {
    title: 'Return to reception',
    task: 'The fitter must answer first. Then the host must take the follow-up with the original seat in view. Find a recorded arrangement that meets all three requirements.',
    owners: ['Koko', 'Michi'],
    specialistSeat: true,
  },
};
const seals = new Set();
const phases = ['choose', 'playing', 'retry', 'test', 'curtain'];
let book,
  state,
  message = '',
  storageOK = true;
function start(act = 0, earned = []) {
  return {
    act,
    earned,
    phase: 'choose',
    mode: null,
    continuation: null,
    beat: 0,
    broken: false,
  };
}
function showFor(sdk, mode, continuation) {
  const show = book.plays.find(
    (p) => p.sdk === sdk && p.mode === mode && p.continuation === continuation,
  );
  if (!show) throw new Error('Missing rehearsal');
  return show;
}
function active() {
  return showFor(acts[state.act].sdk, state.mode, state.continuation);
}
function beats(show, index) {
  const turns = show.turns;
  if (index === 0) return turns[0].calls.map((call) => ({ call, turn: 1 }));
  if (index >= 2)
    return [
      { call: turns[0].calls.at(-1), turn: 1 },
      ...turns[1].calls.map((call) => ({ call, turn: 2 })),
    ];
  return turns.flatMap((t, i) =>
    t.calls.map((call) => ({ call, turn: i + 1 })),
  );
}
function loadState() {
  let s;
  try {
    s = JSON.parse(localStorage.getItem(key));
  } catch {}
  const earned = [];
  for (let i = 0; i < acts.length && s?.earned?.[i] === i; i++) earned.push(i);
  if (
    !Number.isInteger(s?.act) ||
    s.act < 0 ||
    s.act > Math.min(earned.length, 3)
  )
    return start(0, earned);
  if (earned.length === acts.length && Array.isArray(s.contracts)) {
    for (const id of s.contracts)
      if (Object.hasOwn(contracts, id)) seals.add(id);
  }
  const fresh = start(s.act, earned);
  fresh.broken = s.broken === true && s.act >= 2;
  if (!phases.includes(s.phase) || s.phase === 'choose') return fresh;
  if (
    !['card', 'mic'].includes(s.mode) ||
    !['keep', 'restart'].includes(s.continuation)
  )
    return fresh;
  if (s.act >= 2 && s.mode !== 'mic') return fresh;
  const show = showFor(acts[s.act].sdk, s.mode, s.continuation);
  const max = beats(show, s.act).length - 1;
  if (!Number.isInteger(s.beat) || s.beat < 0 || s.beat > max) return fresh;
  if (s.phase === 'curtain' && !earned.includes(s.act)) return fresh;
  return {
    ...fresh,
    phase: s.phase,
    mode: s.mode,
    continuation: s.continuation,
    beat: s.beat,
  };
}
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ ...state, contracts: [...seals] }),
    );
  } catch {
    storageOK = false;
  }
}
function run(mode, continuation) {
  Object.assign(state, { mode, continuation, beat: 0, phase: 'playing' });
}
function restaging() {
  const a = acts[state.act];
  if (state.act < 2)
    return (
      btn('card', 'Send a question card') + btn('mic', 'Pass the microphone')
    );
  if (!state.broken) return btn('restart', 'Ring the broken cue');
  return a.sdk === 'openai'
    ? btn('restart', 'Start Michi with the saved transcript') +
        btn('keep', 'Start last_agent with the saved transcript')
    : btn('keep', 'Reuse the original session ID') +
        btn('restart', 'Open a fresh session ID');
}
function castInput(call) {
  return call.cues_seen.length
    ? call.cues_seen.map((c) => '“' + escapeText(c) + '”').join(' · ')
    : 'No matching guest or script cue.';
}
function evidence(show) {
  const turn = show.turns[1];
  return (
    '<details class="evidence"><summary>Inspect the broken-run evidence</summary><p><b>Second-turn speaker</b> ' +
    escapeText(turn.speaker) +
    '</p><p><b>Matching cues in the model input</b> ' +
    castInput(turn.calls[0]) +
    '</p></details>'
  );
}
function speak(name, words, prop = '') {
  $('speaker').textContent = name;
  $('spoken').textContent = words;
  $('scenery').dataset.actor = name;
  $('prop').hidden = !prop;
  $('prop').textContent = prop;
}
function scriptLine(c) {
  if (!c.tool) return c.line;
  const args = Object.entries(c.arguments)
    .map(([k, v]) => k + '=' + v)
    .join(', ');
  return 'Calls ' + c.tool + '(' + args + ')';
}
function playFlow(nodes, at) {
  $('flow').innerHTML = nodes
    .map(
      (name, i) =>
        '<li' +
        (i === at ? ' aria-current="step"' : '') +
        '>' +
        escapeText(name) +
        '</li>',
    )
    .join('');
}
function questionAnswer() {
  const s = active(),
    second = showFor(s.sdk, 'mic', 'restart').turns[1];
  switch (state.act) {
    case 0:
      return s.turns[0].calls.find((c) => c.actor === 'Koko').saw_seat
        ? 'seat'
        : 'brief';
    case 1:
      return s.turns[1].speaker;
    case 2:
      return second.calls[0].saw_seat ? 'seat' : 'neither';
    default:
      return second.calls[0].saw_seat ? 'seat' : 'blank';
  }
}
function draw(focus = false) {
  const a = acts[state.act],
    repair = state.act >= 2;
  let text = '',
    controls = '',
    extra = '';
  let title = a.title;
  const current = state.phase === 'choose' ? null : active();
  const notes = current ? beats(current, state.act) : [];
  const beat = notes[state.beat];
  const stamp = state.earned.length === 4;
  const predict = state.phase === 'playing' && state.beat < notes.length - 1;
  $('lights').hidden = !predict;
  if (state.phase === 'choose') {
    text = a.order;
    controls = restaging();
    speak('Guest', repair ? book.followup : book.opening);
    playFlow(
      repair
        ? ['First fitting', 'Intermission', 'Resume', 'Next speaker']
        : ['Guest asks', 'Michi chooses', 'Koko helps', 'Guest hears'],
      -1,
    );
  } else if (state.phase === 'playing') {
    title = 'Cue ' + (state.beat + 1) + ' of ' + notes.length;
    const c = beat.call;
    text =
      beat.turn === 2
        ? 'The guest asks, “' +
          book.followup +
          '” The runner gave this next model call to ' +
          c.actor +
          '.'
        : c.tool
          ? 'Michi asks the runner to route this cue. Aim a footlight at the cat you expect the runner to call next.'
          : c.actor === 'Koko'
            ? 'Koko reads the label. Watch whether her line goes back to Michi or reaches the guest as the final reply.'
            : 'Michi received the finding and composed the guest-facing introduction.';
    if (repair && beat.turn === 1)
      text =
        'The guest heard Koko finish the first fitting. Aim a footlight at the cat you expect the runner to call after intermission.';
    controls = predict
      ? btn('aim', 'Aim a footlight on stage')
      : btn('advance', 'Check the curtain call');
    extra =
      '<details class="evidence"><summary>Inspect this actor’s input</summary><p>' +
      castInput(c) +
      '</p></details>';
    speak(
      c.actor,
      scriptLine(c),
      c.tool ? (state.mode === 'card' ? '✉' : '♪') : '♪',
    );
    playFlow(
      notes.map(
        (n, i) =>
          'Turn ' + n.turn + ' · ' + (i > state.beat ? '?' : n.call.actor),
      ),
      state.beat,
    );
  } else {
    const owner = current.turns[state.act === 0 ? 0 : 1];
    speak(owner.speaker, owner.reply, '♪');
    playFlow(
      notes.map((n) => 'Turn ' + n.turn + ' · ' + n.call.actor),
      notes.length - 1,
    );
    if (state.phase === 'retry') {
      title = repair
        ? 'The echo moth changed the speaker'
        : 'That cue changed the ending';
      text = repair
        ? a.sdk === 'openai'
          ? 'The transcript reached Michi, but the app supplied Michi as the starting agent. Repair the run so Koko answers.'
          : 'The new session opened with Michi. Its model input contains just the fitting question. Restore Koko’s original session.'
        : 'The guest heard ' + owner.speaker + '. ' + a.order;
      controls = restaging();
    } else if (state.phase === 'test') {
      title = a.question;
      text = 'Read the call sheet, then pick the answer the run supports.';
      controls = a.options
        .map(([id, label]) => btn('answer-' + id, label))
        .join('');
      if (state.act === 0)
        extra =
          '<details class="evidence"><summary>Read Koko’s card</summary><p>' +
          castInput(current.turns[0].calls.find((c) => c.actor === 'Koko')) +
          '</p></details>';
    } else {
      title =
        state.act === 3
          ? 'The Silver Rabbit Mask is yours'
          : 'Curtain call for ' + owner.speaker;
      text = a.example;
      controls =
        state.act === 3
          ? btn('desk', 'Inspect all eight shows')
          : btn('next', 'Open act ' + (state.act + 2));
      controls += btn('replay', 'Rehearse this act again');
    }
    if (repair) extra = evidence(showFor(a.sdk, 'mic', 'restart'));
  }
  $('flow-note').textContent = !current
    ? repair
      ? 'A returning guest needs a next speaker and the right conversation state.'
      : 'A question card returns a finding to the host. A microphone transfers the speaking role.'
    : current.mode === 'card'
      ? 'Agent as a tool · The specialist returns a finding. Michi owns the reply.'
      : 'Handoff · Koko finishes the first guest turn. The next run must resume with the intended agent.';
  $('prompt').innerHTML =
    '<div class="act">Act ' +
    (state.act + 1) +
    ' of 4 · ' +
    sdkName[a.sdk] +
    '</div><h2 tabindex="-1" id="cue-title">' +
    escapeText(title) +
    '</h2><p class="goal"><b>Learning goal</b> ' +
    a.goal +
    '</p><p>' +
    escapeText(text) +
    '</p>' +
    extra +
    '<div class="actions">' +
    controls +
    '</div><p id="feedback" role="status"></p><small>' +
    state.earned.length +
    '/4 acts stamped' +
    (storageOK ? ' on this device' : ' · browser storage unavailable') +
    '</small>';
  $('feedback').textContent = message;
  $('encore').hidden = !stamp;
  if (stamp && !$('selectors').childElementCount) desk();
  if (focus) $('cue-title').focus({ preventScroll: true });
}
function handle(action) {
  message = '';
  if (action === 'aim') {
    $('lights').querySelector('button').focus();
    return;
  }
  if (
    ['card', 'mic', 'keep', 'restart'].includes(action) &&
    ['choose', 'retry'].includes(state.phase)
  ) {
    const repair = state.act >= 2;
    run(repair ? 'mic' : action, repair ? action : 'keep');
  } else if (action.startsWith('light-') && state.phase === 'playing') {
    const notes = beats(active(), state.act);
    if (state.beat >= notes.length - 1) return;
    const expected = action.slice(6);
    const actor = notes[++state.beat].call.actor;
    message =
      expected === actor
        ? 'Your spotlight found ' + actor + '.'
        : 'You aimed at ' +
          expected +
          '. The recorded runner called ' +
          actor +
          '.';
  } else if (action === 'advance' && state.phase === 'playing') {
    if (state.beat < beats(active(), state.act).length - 1) return;
    const ok =
      state.mode === acts[state.act].mode && state.continuation === 'keep';
    state.phase = ok ? 'test' : 'retry';
    if (state.act >= 2 && !ok) state.broken = true;
  } else if (state.phase === 'test' && action.startsWith('answer-')) {
    if (action.slice(7) !== questionAnswer()) {
      $('feedback').textContent = acts[state.act].miss;
      return;
    }
    if (!state.earned.includes(state.act)) state.earned.push(state.act);
    state.phase = 'curtain';
  } else if (state.phase === 'curtain' && action === 'next' && state.act < 3)
    state = start(state.act + 1, state.earned);
  else if (state.phase === 'curtain' && action === 'replay')
    state = start(state.act, state.earned);
  else if (action === 'desk') {
    $('desk-title').focus();
    return;
  } else return;
  save();
  draw(true);
}
function desk() {
  $('contract').innerHTML = Object.entries(contracts)
    .map(([id, c]) => '<option value="' + id + '">' + c.title + '</option>')
    .join('');
  $('contract').value =
    Object.keys(contracts).find((id) => !seals.has(id)) || 'advice';
  $('rehearse').innerHTML = acts
    .map(
      (a, i) =>
        '<button type="button" data-rehearse="' +
        i +
        '">Rehearse act ' +
        (i + 1) +
        '</button>',
    )
    .join('');
  const selectors = [
    [
      'runner',
      'Runner',
      [
        ['openai', 'OpenAI Agents SDK'],
        ['adk', 'Google ADK'],
      ],
    ],
    [
      'prop-mode',
      'Prop',
      [
        ['card', 'Question card'],
        ['mic', 'Microphone'],
      ],
    ],
    [
      'resume-mode',
      'Next turn',
      [
        ['keep', 'Continue'],
        ['restart', 'Restart with Michi'],
      ],
    ],
  ];
  $('selectors').innerHTML = selectors
    .map(
      ([id, label, opts]) =>
        '<label>' +
        label +
        '<select id="' +
        id +
        '">' +
        opts
          .map(([v, l]) => '<option value="' + v + '">' + l + '</option>')
          .join('') +
        '</select></label>',
    )
    .join('');
  showDesk();
}
function selectedShow() {
  return showFor(
    $('runner').value,
    $('prop-mode').value,
    $('resume-mode').value,
  );
}
function showDesk() {
  const s = selectedShow();
  $('contract-goal').textContent = contracts[$('contract').value].task;
  $('grade-report').textContent = '';
  showSeals();
  $('record').innerHTML = s.turns
    .map(
      (t, i) =>
        '<section><h3>Guest turn ' +
        (i + 1) +
        ' · ' +
        escapeText(t.speaker) +
        ' answers</h3>' +
        t.calls
          .map(
            (c) =>
              '<details><summary>' +
              escapeText(c.actor) +
              ' · ' +
              escapeText(scriptLine(c)) +
              '</summary><p><b>Cues in the model input</b> ' +
              castInput(c) +
              '</p></details>',
          )
          .join('') +
        '</section>',
    )
    .join('');
}
function showSeals() {
  $('seals').textContent =
    seals.size +
    '/3 directing seals' +
    (seals.size
      ? ' · ' + [...seals].map((id) => contracts[id].title).join(' · ')
      : '');
}
function gradeArrangement() {
  const id = $('contract').value,
    contract = contracts[id];
  const [first, second] = selectedShow().turns;
  const consulted = first.calls.find((call) => call.actor === 'Koko');
  const seesSeat = second.calls.at(-1).saw_seat;
  const checks = [
    first.speaker === contract.owners[0],
    second.speaker === contract.owners[1],
    consulted.saw_seat === contract.specialistSeat,
    seesSeat,
  ];
  const pass = checks.every(Boolean);
  if (pass) {
    seals.add(id);
    save();
    showSeals();
  }
  $('grade-report').textContent =
    (pass ? 'Seal earned. ' : 'Try another arrangement. ') +
    first.speaker +
    ' answered first and ' +
    second.speaker +
    ' answered next. Koko ' +
    (consulted.saw_seat ? 'saw' : 'did not see') +
    ' Pine 8 on the first turn. The follow-up speaker ' +
    (seesSeat ? 'kept the seat.' : 'received no seat information.');
}
async function open() {
  try {
    const response = await fetch('examples/kagura-runs.json');
    if (!response.ok) throw new Error('Call sheets unavailable');
    book = await response.json();
    if (book.plays.length !== 8) throw new Error('Incomplete call sheets');
    state = loadState();
    draw();
  } catch {
    $('prompt').innerHTML =
      '<h2>The call sheets have not arrived</h2><p>Reconnect to load the recorded rehearsals. Your stamps stay here.</p>' +
      btn('reload', 'Fetch the call sheets again');
  }
}
$('prompt').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-act]');
  if (b) {
    if (b.dataset.act === 'reload') open();
    else handle(b.dataset.act);
  }
});
$('lights').addEventListener('click', (e) => {
  const b = e.target.closest('[data-light]');
  if (b) handle('light-' + b.dataset.light);
});
$('rehearse').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rehearse]');
  if (!b || !state.earned.includes(Number(b.dataset.rehearse))) return;
  state = start(Number(b.dataset.rehearse), state.earned);
  message = '';
  save();
  draw(true);
  $('prompt').scrollIntoView({ block: 'center' });
});
$('selectors').addEventListener('change', showDesk);
$('contract').addEventListener('change', showDesk);
$('grade').addEventListener('click', gradeArrangement);
open();
