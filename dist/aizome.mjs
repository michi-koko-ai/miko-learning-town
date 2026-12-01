const el = (id) => document.getElementById(id);
const key = 'miko-aizome-v1/';
function read(id) {
  try {
    return JSON.parse(localStorage.getItem(key + id));
  } catch {
    return null;
  }
}
function save(id, value) {
  try {
    localStorage.setItem(key + id, JSON.stringify(value));
  } catch {}
}
const button = (id, label, primary = false) =>
  '<button type="button" id="' +
  id +
  '"' +
  (primary ? ' class="primary"' : '') +
  '>' +
  label +
  '</button>';
const choose = (field, id, label, active) =>
  '<button type="button" data-' +
  field +
  '="' +
  id +
  '" aria-pressed="' +
  active +
  '">' +
  label +
  '</button>';
const flow = (items) =>
  '<div class="flow" aria-label="Process">' +
  items.map((s) => '<span>' + s + '</span>').join(' → ') +
  '</div>';
const note = (s) => {
  el('message').textContent = s;
};
const names = {
  crest: 'Michi’s stencil bench',
  dye: 'Koko’s dye rack',
  hang: 'Parade line',
};
const designs = { crest: 'crane crest', dye: 'indigo cloth' };
function swatches(items, empty = 'Empty cloth') {
  return (
    '<div class="slots">' +
    (items.length
      ? items
          .map(
            (s) =>
              '<span class="swatch ' +
              (s === designs.crest ? 'crest' : 'indigo') +
              '">' +
              (s === designs.crest ? '❖ ' : '≈ ') +
              s +
              '</span>',
          )
          .join('')
      : '<span class="swatch blank">' + empty + '</span>') +
    '</div>'
  );
}
function place(id, label, disabled = false, active = false) {
  return (
    '<button type="button" class="place" data-place="' +
    id +
    '" aria-pressed="' +
    active +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    label +
    '</button>'
  );
}
const stages = ['Courtyard', 'Stitch book', 'Rain archive'];
const headings = [
  'Run the two workbenches',
  'Choose how to stitch the writes',
  'Recover the interrupted banner',
];
const goals = [
  'Learn what an agent runtime schedules. Visit both benches in any order, see which board each worker reads, and ring the parade bell when their results can meet.',
  'Learn what a reducer does. Try two concurrent writes on one tag. Then make an intake log that keeps both twin prints and a display banner that keeps one of each design.',
  'Learn what persists across a failed parallel round. Look inside the three records. Predict which worker the runtime will wake when a new process opens the same order.',
];
let data;
try {
  const response = await fetch('aizome-runs.json');
  if (!response.ok) throw new Error();
  data = await response.json();
} catch {
  el('room').textContent = 'The dye ledger could not open';
  note('Reload to fetch the local LangGraph records.');
  throw new Error('Missing Aizome records');
}
const stored = read('stage'),
  prior = read('storms');
let unlocked = Number.isInteger(stored) ? Math.min(2, Math.max(0, stored)) : 0;
let stage = unlocked,
  stamped = read('stamp/house') === true;
let doneStorms = new Set(
  Array.isArray(prior) ? prior.filter((s) => Object.hasOwn(designs, s)) : [],
);
let worked = [],
  hung = false;
let spool = 'tag',
  sample = 'parade',
  seam = null;
const tests = new Set();
let broken =
    doneStorms.has('dye') && !doneStorms.has('crest') ? 'crest' : 'dye',
  drawer = null,
  viewed = new Set(),
  route = null;
function nav() {
  el('stations').innerHTML = stages
    .map(
      (s, i) =>
        '<button type="button" data-stage="' +
        i +
        '" aria-pressed="' +
        (stage === i) +
        '" ' +
        (i > unlocked ? 'disabled' : '') +
        '>' +
        (i + 1) +
        ' · ' +
        s +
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
function story(who, s) {
  el('speaker').textContent = who;
  el('story').textContent = s;
}
function blueprint(id, hint) {
  el('step-code').textContent = data.code[id];
  el('code-help').textContent = hint;
}

function courtyard() {
  blueprint(
    'wire',
    'Follow START to both worker nodes. The join edge lists both names, so the runtime waits for both. This is the graph builder used in the capture.',
  );
  el('places').innerHTML = Object.keys(designs)
    .map((id) =>
      place(
        id,
        names[id] + (worked.includes(id) ? ' ✓' : ''),
        worked.includes(id),
      ),
    )
    .join('');
  const run = data.round[worked[0] || 'crest'];
  const writes = worked.flatMap((id, i) => run.updates[i][id].patches);
  story(
    'Michi',
    !worked.length
      ? '“Choose which workbench finishes first. We both started with the same empty board.”'
      : hung
        ? '“Our banner is hanging. The join received both patches.”'
        : worked.length === 1
          ? '“One patch is ready. Visit the other workbench before ringing the join bell.”'
          : '“Both updates are ready. Ring the parade bell below.”',
  );
  el('board').innerHTML =
    flow([
      'One blank order',
      'Crest + dye in parallel',
      'Merge',
      'Hang banner',
    ]) +
    '<h3>What can the next worker see?</h3><p>A parallel round is called a superstep. Each worker reads the board that existed at the beginning of that round.</p>' +
    '<article class="record"><b>Work returned this round</b>' +
    swatches(writes, 'Waiting for the first patch') +
    (worked.length
      ? '<dl>' +
        worked
          .map(
            (id) =>
              '<dt>' +
              names[id] +
              '</dt><dd>Read ' +
              (run.reads[id].length
                ? run.reads[id].join(', ')
                : 'an empty board') +
              '</dd>',
          )
          .join('') +
        '</dl>'
      : '') +
    '</article>' +
    '<article class="record"><b>Parade line · following step</b>' +
    (hung
      ? swatches(run.reads.hang) + '<p>Hanging · ' + run.banner + '</p>'
      : '<p>The join waits for both branches.</p>') +
    '</article>';
  el('actions').innerHTML =
    (hung
      ? button('stitch-book', 'Open the stitch book →', true)
      : button('ring', 'Ring the parade bell', true)) +
    (worked.length ? button('rerun', 'Start a fresh round') : '');
}
const spoolNames = {
  tag: 'Single tag',
  list: 'List of prints',
  design: 'One per design',
};
function stitch() {
  blueprint(
    spool,
    'This is the field definition from the experiment. Change the spool to compare an ordinary field, a list reducer and a design-name union.',
  );
  el('places').innerHTML =
    place('parade', 'Crane + indigo', false, sample === 'parade') +
    place('twins', 'Twin crane prints', false, sample === 'twins');
  story(
    'Koko',
    sample === 'parade'
      ? '“Our two benches made different patches. Can the stitch book keep both?”'
      : '“Two workers submitted the same crane design. Our intake log needs both submissions. Our display needs just one crane.”',
  );
  const checked = (id) => (tests.has(id) ? '✓' : '○');
  el('board').innerHTML =
    '<h3>Two commissions</h3><p>The intake log counts each submission. The display wants one copy of every design. A reducer is the rule the runtime uses to combine writes to a state field.</p>' +
    flow(['Worker writes', 'Apply merge rule', 'Read the resulting field']) +
    '<p><b>Choose a spool</b></p><div class="choices spools">' +
    Object.entries(spoolNames)
      .map(([id, title]) => choose('spool', id, title, id === spool))
      .join('') +
    '</div>' +
    '<p>Test order · ' +
    (sample === 'parade'
      ? 'one crane and one indigo cloth'
      : 'two separate crane submissions') +
    '</p>' +
    (seam
      ? '<article class="record" id="seam"><b>LangGraph returned</b>' +
        (seam.error
          ? '<p><strong>' +
            seam.error +
            '</strong> · A single-value field received two writes in one round. Choose how to combine them.</p>'
          : swatches(seam.patches) +
            '<p>' +
            seam.patches.length +
            ' stored · ' +
            seam.writes.length +
            ' submitted</p>') +
        '</article>'
      : '') +
    '<p id="stitches">Single-tag conflict ' +
    checked('tag') +
    ' · both twin submissions ' +
    checked('log') +
    ' · both different designs ' +
    checked('parade') +
    ' · one crane on display ' +
    checked('twins') +
    '</p>';
  el('actions').innerHTML =
    button('sew', 'Run this seam', true) +
    (unlocked >= 2 ? button('rain', 'Enter the rain archive →') : '');
}
function drawerText(id, r) {
  const successful = broken === 'dye' ? 'crest' : 'dye';
  if (id === 'channel')
    return (
      '<b>Published channel at the last checkpoint</b>' +
      swatches(r.channel, 'No patches yet') +
      '<p>The failed round has not published a complete merged board.</p>'
    );
  if (id === 'pending')
    return (
      '<b>Pending writes on this checkpoint</b>' +
      swatches(r.pending) +
      '<p>' +
      names[successful] +
      ' finished. SQLite saved this task’s output even though its sibling failed.</p>'
    );
  return (
    '<b>Inspector · get_state()</b>' +
    swatches(r.visible.patches) +
    '<p>Next worker · ' +
    r.next.map((s) => names[s]).join(', ') +
    '. The inspection view includes the saved sibling result. The parade line has not run.</p>'
  );
}
function archive() {
  blueprint(
    'resume',
    'The caller reopens SQLite and supplies a thread ID in config. With phase set to resume, this function asks the runtime to continue that saved order.',
  );
  const storm = data.storms[broken],
    r = storm.rain;
  el('places').innerHTML = Object.keys(designs)
    .map((id) =>
      place(
        id,
        'Wake ' + (id === 'crest' ? 'Michi' : 'Koko'),
        route === 'resume',
      ),
    )
    .join('');
  story(
    'Rain spirit',
    broken === 'dye'
      ? '“I soaked the dye rack. Michi finished her crest. Inspect the records, then tap the bench you think will wake.”'
      : '“This time the stencil jammed. Koko finished the dye. Which bench still has work?”',
  );
  const choices = ['channel', 'pending', 'inspector'];
  const record = route ? storm[route] : null;
  el('board').innerHTML =
    '<p><b>Order · parade</b> · interrupted at ' +
    names[broken] +
    '. A checkpoint is a saved execution state. A thread ID tells the runtime which order to reopen.</p>' +
    flow([
      'Save task writes',
      'Reopen thread',
      'Finish the round',
      'Run join',
    ]) +
    '<div class="drawers">' +
    choices
      .map((id, i) =>
        choose(
          'drawer',
          id,
          ['Published board', 'Pending slip', 'Inspector'][i] +
            (viewed.has(id) ? ' ✓' : ''),
          drawer === id,
        ),
      )
      .join('') +
    '</div>' +
    (drawer
      ? '<article class="record" id="drawer">' +
        drawerText(drawer, r) +
        '</article>'
      : '<p>Open all three drawers. Then predict the worker in the courtyard.</p>') +
    (record
      ? '<article class="record" id="recovery"><b>' +
        (route === 'resume'
          ? 'Same order · new process'
          : 'New order · fresh input') +
        '</b><dl>' +
        Object.entries(names)
          .map(([id, name]) => {
            const n = record.visits.filter((v) => v.worker === id).length;
            return (
              '<dt>' +
              name +
              '</dt><dd>' +
              n +
              (n === 1 ? ' total visit for ' : ' total visits for ') +
              record.thread +
              '</dd>'
            );
          })
          .join('') +
        '</dl>' +
        '<p>' +
        (route === 'resume'
          ? 'Recovered worker read ' +
            JSON.stringify(
              record.visits.filter((v) => v.worker === broken).at(-1).saw,
            ) +
            ' on its retry. Its input still comes from the start of the interrupted round.'
          : 'Both workers started from scratch for a different thread. The original order’s pending patch belongs to parade.') +
        '</p>' +
        swatches(record.visible.patches) +
        '<p>Parade line received both patches.</p></article>'
      : '') +
    '<p>Recovered orders · wet dye rack ' +
    (doneStorms.has('dye') ? '✓' : '○') +
    ' · jammed stencil ' +
    (doneStorms.has('crest') ? '✓' : '○') +
    '</p>';
  el('actions').innerHTML =
    button('fresh', 'Compare a fresh order') +
    (doneStorms.has(broken)
      ? button(
          'swap-weather',
          doneStorms.size === 2
            ? 'Replay the other storm'
            : 'Try the other storm →',
          true,
        )
      : '');
}
function render() {
  nav();
  el('room').textContent = headings[stage];
  el('objective').textContent = goals[stage];
  note('');
  [courtyard, stitch, archive][stage]();
}
function wake(id) {
  if (viewed.size < 3) {
    note(
      'Open the published board, pending slip and inspector before choosing who should wake.',
    );
    return;
  }
  const actual = data.storms[broken].rain.next;
  if (!actual.includes(id)) {
    note(
      names[id] +
        ' already returned a saved patch. Check the inspector for the unfinished worker.',
    );
    return;
  }
  route = 'resume';
  doneStorms.add(broken);
  save('storms', [...doneStorms]);
  if (doneStorms.size === 2) {
    stamped = true;
    save('stamp/house', true);
  }
  archive();
  nav();
  note(
    'Correct. A second Python process reopened parade. Only ' +
      names[id] +
      ' retried before the join ran.',
  );
  if (stamped) el('prize').scrollIntoView({ block: 'nearest' });
  else el('recovery').scrollIntoView({ block: 'nearest' });
}
el('house').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.stage !== undefined) {
    const i = Number(b.dataset.stage);
    if (i <= unlocked) go(i);
    return;
  }
  if (b.dataset.place) {
    const id = b.dataset.place;
    if (stage === 0 && !worked.includes(id)) {
      worked.push(id);
      courtyard();
      note(
        names[id] + ' read the opening board and returned ' + designs[id] + '.',
      );
      const next =
        el('places').querySelector('button:not(:disabled)') || el('ring');
      next.focus({ preventScroll: true });
    } else if (stage === 1) {
      sample = id;
      seam = null;
      stitch();
      note('Switched the test order. Try a seam.');
      el('sew').focus({ preventScroll: true });
    } else if (stage === 2) wake(id);
    return;
  }
  if (b.dataset.spool) {
    spool = b.dataset.spool;
    seam = null;
    stitch();
    el('board')
      .querySelector('[data-spool="' + spool + '"]')
      .focus();
    note('Selected ' + spoolNames[spool] + '.');
    return;
  }
  if (b.dataset.drawer) {
    drawer = b.dataset.drawer;
    viewed.add(drawer);
    archive();
    el('board')
      .querySelector('[data-drawer="' + drawer + '"]')
      .focus();
    note(
      viewed.size === 3
        ? 'All three drawers are open. Tap the bench you expect the runtime to wake.'
        : 'Another part of the checkpoint is visible.',
    );
    return;
  }
  switch (b.id) {
    case 'ring':
      if (worked.length < 2) {
        note(
          'The join cannot run yet. Visit ' +
            (worked.includes('crest') ? names.dye : names.crest) +
            ' in the courtyard.',
        );
        return;
      }
      hung = true;
      unlock(1);
      courtyard();
      note(
        'The runtime merged both writes. The parade line now reads both patches.',
      );
      el('stitch-book').focus({ preventScroll: true });
      break;
    case 'rerun':
      worked = [];
      hung = false;
      courtyard();
      note('A clean order. Try the other completion order.');
      break;
    case 'stitch-book':
      go(1);
      break;
    case 'sew':
      seam = data.seams[spool][sample];
      if (seam.error) tests.add('tag');
      if (spool === 'list' && sample === 'twins' && seam.patches.length === 2)
        tests.add('log');
      if (spool === 'design') tests.add(sample);
      if (tests.size === 4) unlock(2);
      stitch();
      note(
        seam.error
          ? 'The spool needs a merge rule for concurrent writes.'
          : spool === 'list'
            ? 'The list retains every submission, including repeated designs.'
            : 'The design reducer stores each design once. Try it with both kinds of order.',
      );
      el('sew').focus({ preventScroll: true });
      break;
    case 'rain':
      go(2);
      break;
    case 'fresh':
      route = 'fresh';
      archive();
      note(
        'This comparison uses a new thread and a new input. Predict a bench to recover the original order.',
      );
      el('recovery').scrollIntoView({ block: 'nearest' });
      break;
    case 'swap-weather':
      broken = broken === 'dye' ? 'crest' : 'dye';
      drawer = null;
      viewed = new Set();
      route = null;
      archive();
      note('A different bench failed on this order. Read its checkpoint.');
      el('room').focus();
      break;
  }
});
render();
