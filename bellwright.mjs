import { days, places, readRecord } from './bell-search.mjs';
import {
  orders,
  startRun,
  runShift,
  changeWorker,
  judge,
} from './bellwright-engine.mjs';

const key = 'miko-bellwright-v1';
const labels = {
  notice: 'Window notice',
  rounds: 'Morning rounds',
  search: 'Bell hunt',
  night: 'Night shift',
};
const helpers = {
  writer: [
    'One model response',
    'A language model predicts what text to generate from its input. Here it can write a notice from Koko’s words.',
  ],
  routine: [
    'Fixed workflow',
    'The program chooses the steps in advance. These rounds always visit the Bakery, then Red Bridge.',
  ],
  scout: [
    'Agent loop',
    'The model proposes a read. The harness checks it, runs the shop tool and gives the observation back to the model.',
  ],
};
const captions = {
  gate: 'Koko shows Michi the empty loop where her bell used to hang.',
  bakery: 'The baker has an entry ready for the morning register.',
  bridge: 'Michi and Koko follow a clue across Red Bridge.',
  post: 'The evening clerk opens the post office cubby.',
};
const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
let order = Object.hasOwn(orders, saved.order) ? saved.order : 'notice';
let setup = {
  helper: Object.hasOwn(helpers, saved.setup?.helper)
    ? saved.setup.helper
    : 'writer',
  tool: saved.setup?.tool === true,
  save: saved.setup?.save === true,
};
const stamps = new Set(
  Array.isArray(saved.stamps)
    ? saved.stamps.filter((id) => Object.hasOwn(orders, id))
    : [],
);
// Persist the shop's read counter separately from the optional worker notebook.
// Only an unfinished shift needs to survive a page reload.
function validHandoff(run) {
  return (
    order === 'night' &&
    run?.day === 'lantern' &&
    run.reads?.length === 1 &&
    run.reads[0] === 'bakery' &&
    Array.isArray(run.events) &&
    run.events.every(
      (e) => typeof e?.role === 'string' && typeof e.detail === 'string',
    ) &&
    Number.isInteger(run.calls) &&
    run.outcome === null &&
    (!setup.save
      ? run.checkpoint === null
      : run.checkpoint?.length === 1 &&
        run.checkpoint[0]?.kind === 'lead' &&
        run.checkpoint[0].next === 'post')
  );
}
let pending = validHandoff(saved.pending) ? saved.pending : null;
let results = pending ? [pending] : [];
let message = pending
  ? 'The first worker has signed off. Take the same case into the next shift.'
  : '';

function persist() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ order, setup, stamps: [...stamps], pending }),
    );
    if (stamps.size === Object.keys(orders).length)
      localStorage.setItem(key + '/stamp/bench', 'true');
  } catch {}
}

function receipt(run, job) {
  const pass = judge(run, job);
  let reason;
  if (run === pending)
    reason =
      'First shift finished. The next worker will inherit whatever the runtime saved.';
  else if (pass)
    reason = {
      notice: 'The notice includes the bell’s three identifying details.',
      register: 'The clerk received both entries in the requested order.',
      search:
        run.outcome === 'found'
          ? 'The second shop returned a matching tag.'
          : 'The indicated shop had no match. The handoff includes both checked places.',
    }[job];
  else if (run.outcome === 'no-tool')
    reason =
      'The helper requested an outside fact. Give the harness the shop key and try the same order.';
  else if (run.outcome === 'budget')
    reason =
      'The service counted two reads. Check the route for a repeated stop and give the next worker a saved clue.';
  else if (run.outcome === 'unverified')
    reason =
      'This reply has no observations. Read the order again and choose who should fetch its evidence.';
  else if (job === 'register')
    reason =
      'The clerk always needs the Bakery and Red Bridge in order. Follow the fixed rounds without paying for a model call.';
  else if (job === 'notice')
    reason =
      'Koko supplied the description. A single written reply can finish this job.';
  else
    reason =
      'Compare the baker’s clue with the second shop visited. A handoff is trustworthy only after checking the place the clue names.';
  const route = run.reads.length
    ? run.reads.map((place) => places[place]).join(' → ')
    : 'No shop visited';
  let readIndex = 0;
  const flow = run.events
    .map((e) => {
      const name =
        e.role === 'Tool' ? 'Tool · ' + places[run.reads[readIndex++]] : e.role;
      return '<li>' + esc(name) + '</li>';
    })
    .join('');
  const events = run.events
    .map((e) => '<li><b>' + esc(e.role) + '</b> · ' + esc(e.detail) + '</li>')
    .join('');
  const status =
    run === pending ? 'Shift change' : pass ? 'Order filled' : 'Needs a repair';
  return (
    '<article class="receipt"><h3>' +
    days[run.day].name +
    ' · ' +
    status +
    '</h3><p>' +
    reason +
    '</p><b>' +
    route +
    '</b><p>' +
    run.calls +
    ' model call' +
    (run.calls === 1 ? '' : 's') +
    ' · ' +
    run.reads.length +
    ' / 2 shop reads</p><ol class="flow" aria-label="What actually ran">' +
    flow +
    '</ol><details' +
    (results.length === 1 ? ' open' : '') +
    '><summary>Read the actual messages</summary><ol class="events">' +
    events +
    '</ol></details></article>'
  );
}

function draw() {
  const ticket = orders[order];
  $('orders').innerHTML = Object.entries(labels)
    .map(
      ([id, label]) =>
        '<button data-order="' +
        id +
        '" aria-pressed="' +
        (id === order) +
        '">' +
        (stamps.has(id) ? '✓ ' : '') +
        label +
        '</button>',
    )
    .join('');
  $('scene').dataset.scene = ticket.scene;
  $('scene').setAttribute('aria-label', captions[ticket.scene]);
  for (const field of ['title', 'problem', 'learn', 'target'])
    $(field).textContent = ticket[field];
  $('helpers').innerHTML =
    Object.entries(helpers)
      .map(
        ([id, [name]]) =>
          '<label><input type="radio" name="helper" value="' +
          id +
          '"' +
          (setup.helper === id ? ' checked' : '') +
          (pending ? ' disabled' : '') +
          '> ' +
          name +
          '</label>',
      )
      .join('') +
    '<span id="helper-note">' +
    helpers[setup.helper][1] +
    '</span>';
  $('tool').checked = setup.tool;
  $('save').checked = setup.save;
  $('equipment').disabled = !!pending;
  $('run').textContent = pending ? 'Bring in the next worker' : ticket.button;
  $('cancel').hidden = !pending;
  $('message').textContent = message;
  const next = Object.keys(orders).find((id) => !stamps.has(id));
  $('next-order').hidden = !next || !stamps.has(order) || !!pending;
  $('next-order').textContent = next ? 'Next order · ' + labels[next] : '';
  $('receipts').hidden = !results.length;
  $('receipts').innerHTML = results
    .map((run) => receipt(run, ticket.job))
    .join('');
  $('prize').hidden = stamps.size < Object.keys(orders).length;
}

function clearAttempt() {
  pending = null;
  results = [];
  message = '';
}

$('orders').addEventListener('click', (e) => {
  const id = e.target.closest('[data-order]')?.dataset.order;
  if (!id || id === order) return;
  // A pending handoff stays intact until the player resumes or explicitly repacks.
  if (pending) {
    $('message').textContent =
      'A worker is waiting. Bring in the next worker or choose Repack and start over.';
    return;
  }
  clearAttempt();
  order = id;
  persist();
  draw();
  $('orders')
    .querySelector('[data-order="' + id + '"]')
    .focus({ preventScroll: true });
});
document.querySelector('.desk').addEventListener('change', (e) => {
  if (pending || !e.target.matches('input')) return;
  setup = {
    helper: document.querySelector('[name="helper"]:checked').value,
    tool: $('tool').checked,
    save: $('save').checked,
  };
  clearAttempt();
  persist();
  const regain = e.target.name === 'helper';
  draw();
  if (regain)
    document
      .querySelector('[name="helper"]:checked')
      .focus({ preventScroll: true });
});
$('cancel').addEventListener('click', () => {
  clearAttempt();
  persist();
  draw();
  $('run').focus();
});
$('next-order').addEventListener('click', () => {
  const next = Object.keys(orders).find((id) => !stamps.has(id));
  if (next)
    $('orders')
      .querySelector('[data-order="' + next + '"]')
      .click();
});
$('run').addEventListener('click', () => {
  const ticket = orders[order];
  if (pending) {
    const run = pending;
    pending = null;
    changeWorker(run);
    runShift(run, setup, ticket.job);
    results = [run];
  } else {
    results = ticket.days.map((day) => {
      const run = startRun(day);
      runShift(run, setup, ticket.job, order === 'night');
      if (!run.outcome && order === 'night') {
        // Simulate a worker exiting. Its unsaved observations go away immediately.
        run.observations = [];
        pending = run;
      }
      return run;
    });
  }
  if (pending)
    message =
      'Shift change! You can reload this page before bringing in the next worker.';
  else {
    const count = results.filter((run) => judge(run, ticket.job)).length;
    if (count === results.length) stamps.add(order);
    message =
      count === results.length
        ? 'Stamp earned · ' +
          labels[order] +
          '. ' +
          stamps.size +
          ' of 4 work orders sealed.'
        : count +
          ' of ' +
          results.length +
          ' orders filled. Read the receipts below, then repack and try again.';
  }
  persist();
  draw();
});

$('guest-book').addEventListener('change', () => {
  $('race-result').replaceChildren();
});
$('compare').addEventListener('click', () => {
  const market = {
    lead: $('custom-lead').value,
    found: $('custom-tag').value === 'match',
  };
  const summaries = [];
  for (const [name, helper] of [
    ['Branching workflow', 'branch'],
    ['Scripted agent', 'scout'],
  ]) {
    const run = startRun('festival');
    runShift(
      run,
      { helper, tool: true, save: false },
      'search',
      false,
      (_day, place) => readRecord(market, place),
    );
    const li = document.createElement('li');
    const route = run.reads.map((place) => places[place]).join(' → ');
    li.textContent =
      name +
      ' · ' +
      route +
      ' · ' +
      (run.outcome === 'found' ? 'bell returned' : 'handoff') +
      ' · ' +
      run.calls +
      ' model calls · ' +
      run.reads.length +
      ' reads';
    summaries.push(li);
  }
  const list = document.createElement('ul');
  list.append(...summaries);
  const why = document.createElement('p');
  why.textContent =
    'Both helpers followed your clue. These shop records have a predictable shape and every permitted next step fits a small rule. For a parcel tracker with the same contract, that rule can do the job by itself.';
  $('race-result').replaceChildren(list, why);
});
draw();
