const el = (id) => document.getElementById(id);
const k = 'miko-yatai-v1/';
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(k + key));
  } catch {
    return null;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(k + key, JSON.stringify(value));
  } catch {}
}
const part = (id, title, primary = false) =>
  '<button type="button" id="' +
  id +
  '"' +
  (primary ? ' class="primary"' : '') +
  '>' +
  title +
  '</button>';
const words = (values) =>
  '<div class="track" aria-label="Process">' +
  values.map((s) => '<span>' + s + '</span>').join(' → ') +
  '</div>';
const note = (text) => {
  el('message').textContent = text;
};
function select(id, label, options, chosen) {
  return (
    '<label>' +
    label +
    '<select id="' +
    id +
    '">' +
    options
      .map(
        ([v, title]) =>
          '<option value="' +
          v +
          '" ' +
          (String(chosen) === String(v) ? 'selected' : '') +
          '>' +
          title +
          '</option>',
      )
      .join('') +
    '</select></label>'
  );
}
let data;
try {
  const response = await fetch('yatai-runs.json');
  if (!response.ok) throw new Error();
  data = await response.json();
} catch {
  el('room').textContent = 'The kitchen ledger could not open';
  note('Reload to fetch the recorded tool runs.');
  throw new Error('Yatai capture unavailable.');
}
const names = ['Bell window', 'Basket binder', 'Lantern rush'];
const aims = [
  'Learn when a harness can stop a tool. Try both bell positions on three pieces, then serve a two-piece order with the bell at the window.',
  'Learn how callbacks compose. Two pieces fit, one basket of two fits, and two baskets do not. Test the stamp order and find the arrangement that serves both small orders and holds the large one.',
  'Learn why two agents can both see a free place. Let both guests check before either serves. Recreate the overflow, then protect the three-place tray inside the kitchen.',
];
const saved = read('stage');
let unlocked = Number.isInteger(saved) ? Math.max(0, Math.min(2, saved)) : 0,
  stage = unlocked,
  stamped = read('stamp/cart') === true;
let provider = 'pi',
  bell = 'plain',
  pieces = 3,
  capture = null;
const ticketsRun = new Set();
let order = 'check-first',
  batch = null,
  triedEarly = false;
const cooks = ['Michi', 'Koko'];
let rushPolicy = 'gate',
  turns,
  ledger,
  history,
  overlap,
  spilled = false,
  example = null;
function resetRush() {
  turns = ['waiting', 'waiting'];
  ledger = [];
  history = [];
  overlap = false;
}
resetRush();
function nav() {
  el('stations').innerHTML = names
    .map(
      (name, i) =>
        '<button type="button" data-stage="' +
        i +
        '" aria-pressed="' +
        (stage === i) +
        '" ' +
        (i > unlocked ? 'disabled' : '') +
        '>' +
        (i + 1) +
        ' · ' +
        name +
        '</button>',
    )
    .join('');
  el('prize').hidden = !stamped;
}
function unlock(i) {
  unlocked = Math.max(unlocked, i);
  save('stage', unlocked);
  nav();
}
function go(i) {
  stage = i;
  render();
  el('room').focus();
}
function tray(entries, capacity) {
  const count = entries.reduce((total, row) => total + row.count, 0);
  let dots = '';
  for (let i = 0; i < Math.max(count, capacity); i++)
    dots +=
      '<i class="' +
      (i >= count ? 'empty' : i >= capacity ? 'extra' : '') +
      '"></i>';
  return (
    '<div class="tray" aria-hidden="true">' +
    dots +
    '</div><strong>' +
    count +
    ' pieces on a ' +
    capacity +
    '-place tray</strong>'
  );
}
function trace(run, open = false) {
  return (
    '<details class="ledger" ' +
    (open ? 'open' : '') +
    '><summary>' +
    run.name +
    '’s tool trace</summary><ol><li>Model proposes ' +
    run.proposed.quantity +
    ' ' +
    run.proposed.unit +
    '</li>' +
    run.events
      .map(
        (e) =>
          '<li><b>' +
          {
            gate: 'Window check',
            convert: 'Fold ticket',
            kitchen: 'Kitchen tool',
            result: 'Raw result',
            paper: 'Receipt window',
          }[e.where] +
          '</b> · ' +
          e.text +
          '</li>',
      )
      .join('') +
    '<li><b>Next model input</b> · ' +
    run.reply +
    '</li></ol></details>'
  );
}
function inspector(rec) {
  return (
    '<div class="ledger" id="capture"><b>Kitchen ledger</b>' +
    tray(rec.ledger, rec.capacity) +
    rec.runs
      .map((r) => '<p><b>Slip for ' + r.name + '</b> · ' + r.reply + '</p>')
      .join('') +
    '</div>' +
    rec.runs.map((r) => trace(r)).join('')
  );
}
const providerSelect = () =>
  select(
    'provider',
    'Native runner',
    [
      ['pi', 'Pi'],
      ['openai', 'OpenAI Agents SDK'],
    ],
    provider,
  );
function hookExample() {
  if (bell === 'plain') return '';
  const before = bell === 'gate';
  const title =
    provider === 'pi'
      ? before
        ? 'Pi · tool_call'
        : 'Pi · tool_result'
      : before
        ? 'OpenAI Agents SDK · tool_input_guardrail'
        : 'OpenAI Agents SDK · tool_output_guardrail';
  const sample =
    provider === 'pi'
      ? before
        ? "pi.on('tool_call', event => {\n  if (event.input.quantity > 2) return {\n    block: true, reason: 'Hold for a larger tray'\n  };\n});"
        : "pi.on('tool_result', event => {\n  if (event.input.quantity > 2) return {\n    content: [{type: 'text', text: 'Hold for a larger tray'}]\n  };\n});"
      : (before
          ? '@tool_input_guardrail\ndef check(data):'
          : '@tool_output_guardrail\ndef print_slip(data):') +
        '\n    n = json.loads(data.context.tool_arguments)["quantity"]\n    if n > 2:\n        return ToolGuardrailFunctionOutput.reject_content(\n            "Hold for a larger tray")\n    return ToolGuardrailFunctionOutput.allow()';
  return (
    '<details class="snippet"><summary>Build this bell · ' +
    title +
    '</summary><p>Two-place window example. The downloadable lab includes registration, the competing guests and the ledger.</p><pre><code>' +
    sample.replaceAll('>', '&gt;') +
    '</code></pre></details>'
  );
}
function windowDesk() {
  el('board').innerHTML =
    '<p>A hook is a function the harness calls at a named moment. Michi’s toy tool puts pieces on the tray. Koko’s model can read only the slip sent back to it.</p>' +
    words([
      'Model order',
      'Before tool',
      'Kitchen plates food',
      'After tool',
      'Next model input',
    ]) +
    '<div class="switches">' +
    providerSelect() +
    select(
      'bell',
      'Hang the bell',
      [
        ['plain', 'No capacity bell'],
        ['paper', 'At the receipt printer'],
        ['gate', 'At the order window'],
      ],
      bell,
    ) +
    select(
      'pieces',
      'Order size',
      [
        [2, 'Two pieces'],
        [3, 'Three pieces'],
      ],
      pieces,
    ) +
    '</div>' +
    part('send-order', 'Ring in this order', true) +
    (capture ? inspector(capture) + hookExample() : '') +
    '<p>Practice tickets · late warning ' +
    (ticketsRun.has('paper-3') ? '✓' : '○') +
    ' · early hold ' +
    (ticketsRun.has('gate-3') ? '✓' : '○') +
    ' · small order ' +
    (ticketsRun.has('gate-2') ? '✓' : '○') +
    '</p>';
  el('actions').innerHTML =
    unlocked >= 1 ? part('binder', 'Enter the basket binder →', true) : '';
}
function binder() {
  const steps =
    order === 'fold-first'
      ? ['Fold baskets into pieces', 'Check against three places']
      : ['Check against three places', 'Fold baskets into pieces'];
  el('board').innerHTML =
    '<p>At the Pi counter one hook converts the ticket quantity. A second hook checks capacity. Each sees the arguments left by the preceding hook. One basket holds two pieces.</p>' +
    words(['Ticket', ...steps, 'Kitchen']) +
    '<div class="choices">' +
    part('swap', 'Swap the two stamps') +
    part('run-binder', 'Serve three tickets', true) +
    '</div>' +
    (batch
      ? '<div id="binder-slips">' +
        batch
          .map(
            ([label, r]) =>
              '<article class="ledger"><b>' +
              label +
              '</b>' +
              tray(r.ledger, r.capacity) +
              '<p>Returned slip · ' +
              r.runs[0].reply +
              '</p>' +
              trace(r.runs[0]) +
              '</article>',
          )
          .join('') +
        '</div>'
      : '');
  el('actions').innerHTML =
    unlocked >= 2 ? part('rush', 'Ring the night bell →', true) : '';
}
function rush() {
  const total = ledger.reduce((a, b) => a + b.count, 0);
  const worker = (name, i) => {
    const phase = turns[i];
    const label = {
      waiting: 'Check free places',
      ready: 'Plate two pieces',
      served: 'Served',
      held: 'Held',
    }[phase];
    return (
      '<section class="crew"><b>' +
      name +
      ' · two pieces</b><p>' +
      {
        waiting: 'Waiting at the window.',
        ready: 'The window said yes.',
        served: 'Two pieces on the tray.',
        held: 'Waiting for another tray.',
      }[phase] +
      '</p><button type="button" data-cook="' +
      i +
      '" ' +
      (['served', 'held'].includes(phase) ? 'disabled' : '') +
      '>' +
      label +
      '</button></section>'
    );
  };
  el('board').innerHTML =
    '<p>Both guests need two pieces. You choose who reaches the window and the kitchen next. A reservation checks and claims the free places in one operation.</p>' +
    '<div class="switches">' +
    select(
      'policy',
      'Kitchen rule',
      [
        ['gate', 'Use the window check'],
        ['reserve', 'Reserve while plating'],
      ],
      rushPolicy,
    ) +
    '</div>' +
    '<section id="practice">' +
    tray(ledger, 3) +
    '<p>Free places · ' +
    Math.max(0, 3 - total) +
    (total > 3 ? ' · one extra dumpling!' : '') +
    '</p></section>' +
    '<div class="boardpair">' +
    cooks.map(worker).join('') +
    '</div>' +
    '<div class="choices">' +
    part('reset', 'Restart this tray') +
    '</div>' +
    (history.length
      ? '<ol id="turn-log">' +
        history.map((s) => '<li>' + s + '</li>').join('') +
        '</ol>'
      : '') +
    '<details id="native-rush" ' +
    (example ? 'open' : '') +
    '><summary>Compare a recorded two-agent rush</summary><div class="switches">' +
    providerSelect() +
    '</div>' +
    part('compare', 'Open this runner’s ledger') +
    (example
      ? '<p>' +
        data[provider].provider +
        ' · two independent runs reached a barrier before plating. This is the recorded finishing order.</p>' +
        inspector(example)
      : '') +
    '</details>';
  el('actions').innerHTML = '';
}
function render() {
  nav();
  el('step').textContent = 'Market shift ' + (stage + 1) + ' of 3';
  el('room').textContent = names[stage];
  el('objective').textContent = aims[stage];
  note('');
  [windowDesk, binder, rush][stage]();
}
function runCook(i) {
  const used = ledger.reduce((a, row) => a + row.count, 0),
    free = 3 - used,
    name = cooks[i];
  if (turns[i] === 'waiting') {
    turns[i] = free >= 2 ? 'ready' : 'held';
    history.push(
      name +
        ' checked · ' +
        free +
        ' places free · ' +
        (turns[i] === 'ready' ? 'go to kitchen' : 'hold'),
    );
    if (turns.every((p) => p === 'ready')) overlap = true;
  } else if (turns[i] === 'ready') {
    if (rushPolicy === 'reserve' && free < 2) {
      turns[i] = 'held';
      history.push(
        name + ' reserved at the kitchen · only ' + free + ' place left · held',
      );
    } else {
      turns[i] = 'served';
      ledger.push({ guest: name, count: 2 });
      history.push(name + ' plated two · tray now holds ' + (used + 2));
    }
  }
  rush();
  const nextCook =
    turns[i] === 'ready'
      ? i
      : turns.findIndex((p) => p === 'ready' || p === 'waiting');
  const nextButton =
    nextCook >= 0
      ? el('board').querySelector('[data-cook="' + nextCook + '"]')
      : el('reset');
  nextButton?.focus({ preventScroll: true });
  if (turns.every((p) => p === 'held' || p === 'served')) {
    if (!overlap) {
      note(
        'This schedule finished one guest before the other checked. Restart and let both check before either plates.',
      );
      return;
    }
    if (turns.every((p) => p === 'served')) {
      spilled = true;
      note(
        'The flour spirit caught a fourth piece. Both checks saw three free places. Switch to “Reserve while plating” to repair the rush.',
      );
    } else if (!spilled) {
      note(
        'The kitchen held the second batch. Try the same overlap with the window check alone to see the failure it prevents.',
      );
    } else {
      stamped = true;
      save('stamp/cart', true);
      nav();
      note(
        'Two pieces served, one place free, one order held. Koko awards the Lucky Ladle Charm.',
      );
      el('prize').scrollIntoView({ block: 'nearest' });
    }
  } else
    note(
      'Next move is yours. Check both guests before plating to try an overlapping schedule.',
    );
}
el('cart').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.stage !== undefined) {
    const i = Number(b.dataset.stage);
    if (i <= unlocked) go(i);
    return;
  }
  if (b.dataset.cook !== undefined) {
    runCook(Number(b.dataset.cook));
    return;
  }
  switch (b.id) {
    case 'send-order': {
      const code = bell + '-' + pieces;
      capture = data[provider].counter[code];
      ticketsRun.add(code);
      if (['paper-3', 'gate-3', 'gate-2'].every((s) => ticketsRun.has(s)))
        unlock(1);
      windowDesk();
      note(
        bell === 'paper' && pieces === 3
          ? 'The printer changed the words after the kitchen plated three. Look at the tray.'
          : bell === 'gate' && pieces === 3
            ? 'The tool never plated this order. The window returned its hold message first.'
            : pieces === 2
              ? 'The two-piece order fits and its slip records the plate.'
              : 'The kitchen served three. Try hanging the bell at the receipt printer.',
      );
      break;
    }
    case 'binder':
      go(1);
      break;
    case 'swap':
      order = order === 'check-first' ? 'fold-first' : 'check-first';
      batch = null;
      binder();
      note(
        'The stamps have traded places. Serve the same three tickets again.',
      );
      el('swap').focus();
      break;
    case 'run-binder': {
      const labels = [
        ['One basket', '1-baskets'],
        ['Two baskets', '2-baskets'],
        ['Two loose pieces', '2-pieces'],
      ];
      batch = labels.map(([label, suffix]) => [
        label,
        data.pi.fold[order + '-' + suffix],
      ]);
      if (order === 'check-first') triedEarly = true;
      else if (triedEarly) unlock(2);
      binder();
      note(
        order === 'check-first'
          ? 'The early check read two baskets as a count of two. The fold then sent four pieces to a three-place tray.'
          : triedEarly
            ? 'Both small tickets fit. Four pieces were held before they reached the kitchen.'
            : 'Now swap the stamps to see what happens when the check reads basket counts, then restore the working order.',
      );
      break;
    }
    case 'rush':
      go(2);
      break;
    case 'reset':
      resetRush();
      example = null;
      rush();
      note('An empty tray. Choose which guest checks first.');
      break;
    case 'compare':
      example = data[provider].rush[rushPolicy];
      rush();
      note('Opened the native ' + data[provider].provider + ' capture.');
      el('compare').focus();
      break;
  }
});
el('board').addEventListener('change', (e) => {
  const { id, value } = e.target;
  if (id === 'policy') {
    rushPolicy = value;
    resetRush();
    example = null;
    rush();
    note('Kitchen rule changed. Both guests are ready for a fresh tray.');
  } else if (id === 'provider') {
    provider = value;
    if (stage === 2) {
      example = data[provider].rush[rushPolicy];
      rush();
    } else {
      capture = null;
      windowDesk();
    }
    note('Selected ' + data[provider].provider + '.');
  } else if (id === 'bell' || id === 'pieces') {
    if (id === 'bell') bell = value;
    else pieces = Number(value);
    capture = null;
    windowDesk();
    note('The ticket is ready. Ring in the order.');
  }
  if (document.getElementById(id)) el(id).focus();
});
render();
