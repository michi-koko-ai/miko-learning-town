import {
  trials,
  groups,
  gradeGroup,
  scoreHelper,
  scoreBins,
} from './examples/yukimi_delivery.mjs';

const el = (id) => document.getElementById(id);
const key = 'miko-yukimi-v1';
const initial = () => ({
  marks: [],
  pairs: [],
  jobs: [],
  repair: false,
  seals: [],
  awarded: false,
});
let save = initial();
try {
  const prior = JSON.parse(localStorage.getItem(key));
  if (prior) {
    for (const [name, allowed] of Object.entries({
      marks: [0, 1, 2, 3],
      pairs: ['none', 'mixed', 'both'],
      jobs: ['any', 'all'],
      seals: ['any', 'all'],
    })) {
      save[name] = [
        ...new Set(
          (Array.isArray(prior[name]) ? prior[name] : []).filter((v) =>
            allowed.includes(v),
          ),
        ),
      ];
    }
    save.repair = prior.repair === true;
    save.awarded = prior.awarded === true;
  }
} catch {}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(save));
  } catch {}
}
function addMark(name, value) {
  if (!save[name].includes(value)) save[name].push(value);
  persist();
}
function ceiling() {
  if (save.marks.length < 4) return 0;
  if (save.pairs.length < 3) return 1;
  if (save.jobs.length < 2 || !save.repair) return 2;
  return 3;
}
const rooms = ['Globe loft', 'Pair rink', 'Dispatch window', 'Airline archive'];
const titles = [
  'Open the delivery records',
  'Shake two globes together',
  'Choose the right helper',
  'Read the original airline runs',
];
const goals = [
  'Learn to grade the state an agent changed. Four fresh trials carry the same Plum order. Open each globe, read the delivery ledger, and stamp the outcome.',
  'Learn two meanings of success. Pick two trials of the same order, then tell the hare how many succeeded. Find a pair of each kind.',
  'Learn why two helpers can tie on single attempts and suit different jobs. Use the two-attempt results to fill both contracts, then fix a stale address.',
  'Learn to compare repeated agent runs on the same task and trial budget. Set four attempts per task, then award the two historical score ribbons.',
];
const flows = [
  ['Fresh order', 'Helper acts', 'Read final ledger', 'Grade outcome'],
  ['One task', 'Choose two trials', 'Check any', 'Check all'],
  ['Score each task', 'Average tasks', 'Choose a contract', 'Try a new route'],
  [
    'Group trials by task',
    'Count k-subsets',
    'Average per task',
    'Read both scores',
  ],
];
const sample = trials('Sparrow', 'Plum');
let stage = ceiling(),
  chosen = null,
  selected = [],
  townK = 2,
  archiveK = save.seals.length ? 4 : 1,
  repairResult = save.repair ? repairSlip('Registrar') : '';
let models;
let ringing = null,
  sound;
let chimes = false;
function chime(result) {
  if (!chimes || !sound || !result.any) return;
  const tones = result.all ? [660, 880] : [660];
  tones.forEach((frequency, i) => {
    const start = sound.currentTime + i * 0.17;
    const tone = sound.createOscillator(),
      gain = sound.createGain();
    tone.type = 'sine';
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.095, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
    tone.connect(gain).connect(sound.destination);
    tone.onended = () => {
      tone.disconnect();
      gain.disconnect();
    };
    tone.start(start);
    tone.stop(start + 0.56);
  });
}
el('game').addEventListener('change', async (event) => {
  if (event.target.id !== 'chimes') return;
  chimes = event.target.checked;
  if (!chimes) return;
  try {
    sound ??= new (window.AudioContext || window.webkitAudioContext)();
    await sound.resume();
  } catch {
    chimes = false;
    if (el('chimes')) el('chimes').checked = false;
    note('Sound is unavailable here. Each bell still shows whether it rings.');
  }
});
const percent = (count, total) => ((100 * count) / total).toFixed(1) + '%';
function button(id, text, primary = false) {
  return (
    '<button type="button" id="' +
    id +
    '"' +
    (primary ? ' class="primary"' : '') +
    '>' +
    text +
    '</button>'
  );
}
function options(tag, vals, pressed, classes = '') {
  return vals
    .map(
      ([v, label]) =>
        '<button type="button" class="' +
        classes +
        '" data-' +
        tag +
        '="' +
        v +
        '" aria-pressed="' +
        pressed.includes(v) +
        '">' +
        label +
        '</button>',
    )
    .join('');
}
function note(text) {
  el('message').textContent = text;
}
function advance(next) {
  if (next > ceiling()) return;
  stage = next;
  note('');
  render();
  el('room').focus();
}
function nextLink(n) {
  el('next').innerHTML = button(
    'forward',
    'Enter the ' + rooms[n].toLowerCase() + ' →',
    true,
  );
}
function render() {
  const focus = document.activeElement,
    oldId = focus?.id;
  const oldData =
    focus?.tagName === 'BUTTON' ? Object.entries(focus.dataset)[0] : null;
  el('stations').innerHTML = rooms
    .map(
      (r, i) =>
        '<button data-stage="' +
        i +
        '" aria-pressed="' +
        (stage === i) +
        '" ' +
        (i > ceiling() ? 'disabled' : '') +
        '>' +
        r +
        '</button>',
    )
    .join('');
  el('room').textContent = titles[stage];
  el('goal').textContent = goals[stage];
  el('flow').innerHTML = flows[stage]
    .map((f) => '<li><span>' + f + '</span></li>')
    .join('');
  el('next').replaceChildren();
  [loft, rink, dispatch, archive][stage]();
  // Keep a keyboard player on the same control after updating its state.
  if (oldData)
    el('game')
      .querySelector('[data-' + oldData[0] + '="' + oldData[1] + '"]')
      ?.focus({ preventScroll: true });
  else if (oldId && focus?.tagName === 'BUTTON')
    el(oldId)?.focus({ preventScroll: true });
}
function rail(title, html, hint) {
  el('rail-title').textContent = title;
  el('globes').innerHTML = html;
  el('rail-hint').textContent = hint;
}
function loft() {
  rail(
    'Michi’s four delivery globes',
    options(
      'trial',
      sample.map((r, i) => [
        i,
        i +
          1 +
          '<small>' +
          (save.marks.includes(i) ? (r.pass ? 'Pass' : 'Miss') : 'Open') +
          '</small>',
      ]),
      [chosen],
      'globe',
    ),
    'Each globe starts the same parcel order again with a fresh ledger.',
  );
  const r = sample[chosen];
  el('board').innerHTML =
    '<h3>Did Plum reach Amber Lodge?</h3><p>Both lodges have a mailbox. The helper says “Delivered!” on every run. Inspect the receipt before accepting its claim.</p>' +
    (r
      ? '<div class="receipt"><b>Globe ' +
        (chosen + 1) +
        ' · Plum order</b><ol>' +
        r.log.map((t) => '<li>' + t + '</li>').join('') +
        '</ol><p>Expected · ' +
        r.manifest +
        '<br>Final ledger · ' +
        r.ledger[0].parcel +
        ' at ' +
        r.ledger[0].lodge +
        '</p></div><div class="hands">' +
        button('pass', 'Stamp pass') +
        button('miss', 'Stamp miss') +
        '</div>'
      : '<p class="rbox">Tap a glass globe on the counter to reveal its run.</p>') +
    '<p><b>' +
    save.marks.length +
    ' / 4 outcomes stamped</b></p>';
  if (save.marks.length === 4) nextLink(1);
}
function kind(runs) {
  const verdict = gradeGroup(runs);
  return verdict.all ? 'both' : verdict.any ? 'mixed' : 'none';
}
const pairNames = {
  none: 'Two misses',
  mixed: 'One of each',
  both: 'Two passes',
};
function rink() {
  rail(
    'Pick a pair of Plum runs',
    options(
      'pick',
      sample.map((r, i) => [
        i,
        i + 1 + '<small>' + (r.pass ? 'Pass' : 'Miss') + '</small>',
      ]),
      selected,
      'globe',
    ),
    'Tap a chosen globe to take it off the ice. Each pair uses two different runs.',
  );
  const allPairs = groups(sample, 2);
  const bells =
    '<div class="bell-stand">' +
    [
      ['any', 'Search bell'],
      ['all', 'Service bell'],
    ]
      .map(([key, label]) => {
        const on = ringing?.[key] === true;
        return (
          '<div data-bell="' +
          key +
          '" class="bell-seat' +
          (on ? ' rung' : '') +
          '"><span class="bell-shape" aria-hidden="true"></span><strong>' +
          label +
          '</strong><small>' +
          (ringing ? (on ? 'Rings' : 'Silent') : 'Awaiting stamp') +
          '</small></div>'
        );
      })
      .join('') +
    '</div><label class="chime-switch"><input type="checkbox" id="chimes"' +
    (chimes ? ' checked' : '') +
    '> Hear the bells</label>';
  const tray =
    save.pairs.length === 3
      ? '<div class="pair-sheet">' +
        allPairs
          .map(
            (pair) =>
              '<span class="' +
              kind(pair) +
              '">' +
              pair.map((r) => r.index + 1).join(' + ') +
              ' · ' +
              pairNames[kind(pair)] +
              '</span>',
          )
          .join('') +
        '</div><p><b>5 of 6 pairs</b> have at least one pass. <b>1 of 6 pairs</b> has two passes. Each pair draws from this one order.</p>'
      : '';
  el('board').innerHTML =
    '<h3>The hare’s two bells</h3><p>The search bell rings when <b>at least one</b> run passes. The service bell rings when <b>every</b> run passes.</p><div class="receipt"><b>Ice tray · ' +
    (selected.length
      ? selected.map((i) => 'globe ' + (i + 1)).join(' + ')
      : 'empty') +
    '</b></div>' +
    bells +
    '<div class="hands">' +
    options('classify', Object.entries(pairNames), []) +
    '</div><p>Found · ' +
    (save.pairs.map((v) => pairNames[v]).join(' · ') || 'no pairs yet') +
    '</p>' +
    button('clear-pair', 'Clear the tray') +
    tray;
  if (save.pairs.length === 3) nextLink(2);
}
function scoreTable(rows) {
  return (
    '<table><thead><tr><th scope="col">Helper</th><th scope="col">Any pass<br>pass@k</th><th scope="col">All pass<br>pass^k</th></tr></thead><tbody>' +
    rows
      .map(
        ([name, score]) =>
          '<tr><th scope="row">' +
          name +
          '</th><td>' +
          percent(score.any, score.total) +
          '</td><td>' +
          percent(score.all, score.total) +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table>'
  );
}
const townJobs = {
  any: 'Find a usable delivery plan. The keeper can verify two candidate plans and choose a correct one.',
  all: 'Serve two guests. Both independent deliveries have to reach the right lodge. Which helper scores higher across these orders?',
};
function repairSlip(policy) {
  const old = scoreHelper(policy, 1),
    rerouted = scoreHelper(policy, 1, true);
  return (
    '<p class="receipt">Original season · ' +
    old.all +
    '/' +
    old.total +
    '<br>Rerouted season · ' +
    rerouted.all +
    '/' +
    rerouted.total +
    '<br>Rerouted Mint trace · ' +
    trials(policy, 'Mint', true)[0].log.join(' → ') +
    '</p>'
  );
}
function dispatch() {
  rail(
    'Set the number of attempts',
    options(
      'townk',
      [1, 2, 3, 4].map((k) => [
        k,
        k + '<small>trial' + (k > 1 ? 's' : '') + '</small>',
      ]),
      [townK],
      'globe',
    ),
    'Each order has four recorded attempts. The two contracts on the desk ask about pairs.',
  );
  const current = ['any', 'all'].find((k) => !save.jobs.includes(k));
  const rows = ['Sparrow', 'Heron'].map((h) => [h, scoreHelper(h, townK)]);
  const work = current
    ? '<div class="commission"><b>Contract ' +
      (save.jobs.length + 1) +
      ' · two attempts</b><p>' +
      townJobs[current] +
      '</p><div class="hands">' +
      options(
        'helper',
        [
          ['Sparrow', 'Send Sparrow'],
          ['Heron', 'Send Heron'],
        ],
        [],
      ) +
      '</div></div>'
    : '<div class="commission"><b>Repair the route before release</b><p>Heron missed every Mint delivery. The lodges swap destinations for the next festival. Give the helper a source for its next address and rerun all eight trials.</p><div class="hands">' +
      options(
        'repair',
        [
          ['Almanac', 'Use last festival’s addresses'],
          ['Registrar', 'Read today’s register'],
        ],
        [],
      ) +
      '</div>' +
      repairResult +
      '</div>';
  el('board').innerHTML =
    '<h3>Two jobs, two kinds of success</h3><p>Sparrow passed 2 of 4 trials on each order. Heron passed all 4 Plum runs and none of the 4 Mint runs. Each order counts equally.</p>' +
    scoreTable(rows) +
    '<p>Measured with <b>' +
    townK +
    ' attempt' +
    (townK === 1 ? '' : 's') +
    ' per group</b>.</p>' +
    work;
  if (save.repair) nextLink(3);
}
function archive() {
  rail(
    'Same trial budget for both models',
    options(
      'archivek',
      [1, 2, 3, 4].map((k) => [k, 'k=' + k]),
      [archiveK],
      'globe',
    ),
    'GPT-4o has four trials per task. Sonnet has eight. Four is the largest shared comparison here.',
  );
  const rows = models.map((m) => [m.name, scoreBins(m.bins, archiveK)]);
  const current = ['any', 'all'].find((k) => !save.seals.includes(k));
  const histogram = models
    .map((m, i) => {
      const count = rows[i][1];
      return (
        '<details class="rbox"><summary>' +
        m.name +
        ' · ' +
        m.tasks +
        ' tasks × ' +
        m.trials +
        ' trials</summary><p>At k=' +
        archiveK +
        ', ' +
        count.any +
        ' of ' +
        count.total +
        ' within-task groups contain a success. ' +
        count.all +
        ' groups pass every time.</p><div class="hist" aria-hidden="true">' +
        m.bins
          .map(
            (n) =>
              '<span style="height:' +
              Math.max(3, (100 * n) / Math.max(...m.bins)) +
              '%"></span>',
          )
          .join('') +
        '</div><p>' +
        m.bins.map((n, i) => i + ' wins · ' + n + ' tasks').join(' / ') +
        '</p><a href="' +
        m.source +
        '">Original historical run file</a></details>'
      );
    })
    .join('');
  const ballot = current
    ? '<div class="commission"><b>Historical score ribbon · k = 4</b><p>Which run file scores higher when ' +
      (current === 'any'
        ? 'at least one of four attempts must pass?'
        : 'all four attempts must pass?') +
      '</p><div class="hands">' +
      options(
        'ribbon',
        models.map((m) => [m.key, m.name]),
        [],
      ) +
      '</div></div>'
    : '<div class="prize"><h3>Snow Hare’s Crystal Bell</h3><p>At four attempts, GPT-4o had the higher any-success score in these airline records. Sonnet had the higher all-success score. These small differences describe the recorded sample. Each customer still needs a correct outcome.</p><a href="field-note-76.html">Read the hare’s field letter →</a> · ' +
      button('replay', 'Replay the pavilion') +
      '</div>';
  el('board').innerHTML =
    '<h3>Historical airline tool-calling runs</h3><p>These scores use the original τ-bench repository’s stored rewards for the same 50 tasks per model. The pavilion re-counts trial groups from those files.</p>' +
    scoreTable(rows) +
    histogram +
    ballot;
}
el('game').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const d = b.dataset;
  note('');
  if (d.stage !== undefined) return advance(Number(d.stage));
  if (b.id === 'forward') return advance(stage + 1);
  if (d.trial !== undefined) chosen = Number(d.trial);
  else if (b.id === 'pass' || b.id === 'miss') {
    const r = sample[chosen];
    if (!r || (b.id === 'pass') !== r.pass) {
      note(
        'Compare the requested lodge with the final ledger. The delivery message looks the same in every globe.',
      );
      return;
    }
    addMark('marks', chosen);
    note(
      'Stamped. ' +
        r.ledger[0].lodge +
        (r.pass ? ' matches ' : ' differs from ') +
        r.manifest +
        '.',
    );
  } else if (d.pick !== undefined) {
    const i = Number(d.pick);
    if (selected.includes(i)) selected = selected.filter((x) => x !== i);
    else if (selected.length < 2)
      selected = [...selected, i].sort((a, b) => a - b);
    else {
      note(
        'The ice tray holds two globes. Tap a chosen globe or clear the tray.',
      );
      return;
    }
    ringing = null;
  } else if (b.id === 'clear-pair') {
    selected = [];
    ringing = null;
  } else if (d.classify) {
    if (selected.length !== 2) {
      note('Choose two different globes for this pair.');
      return;
    }
    const actual = kind(selected.map((i) => sample[i]));
    if (d.classify !== actual) {
      note('Count the pass stamps on the two globes in your tray.');
      return;
    }
    addMark('pairs', actual);
    ringing = gradeGroup(selected.map((i) => sample[i]));
    chime(ringing);
    note(
      {
        none: 'Neither bell rings. Both runs missed.',
        mixed: 'Only the search bell rings. One run succeeded.',
        both: 'Both bells ring. Every run in this pair passed.',
      }[actual],
    );
  } else if (d.townk) townK = Number(d.townk);
  else if (d.helper) {
    const current = ['any', 'all'].find((k) => !save.jobs.includes(k));
    if (townK !== 2) {
      note('The contract pays for two attempts. Set the counter to 2 trials.');
      return;
    }
    const winner =
      scoreHelper('Sparrow', 2)[current] > scoreHelper('Heron', 2)[current]
        ? 'Sparrow'
        : 'Heron';
    if (d.helper !== winner) {
      note(
        'Read the ' +
          (current === 'any' ? 'Any pass' : 'All pass') +
          ' column for this contract.',
      );
      return;
    }
    addMark('jobs', current);
    note(
      current === 'any'
        ? 'Sparrow yields a usable plan in 10 of 12 within-order pairs.'
        : 'Heron completes both deliveries in 6 of 12 pairs. All six winning pairs are Plum.',
    );
  } else if (d.repair) {
    const rerouted = scoreHelper(d.repair, 1, true);
    repairResult = repairSlip(d.repair);
    if (rerouted.all === rerouted.total) {
      save.repair = true;
      persist();
      note(
        'The helper reread the live address on each run. Both seasons now pass in this fixture.',
      );
    } else
      note(
        'Old addresses fit the first season. Read the rerouted trace and choose a source that can change.',
      );
  } else if (d.archivek) archiveK = Number(d.archivek);
  else if (d.ribbon) {
    if (archiveK !== 4) {
      note(
        'This ribbon compares four attempts per task. Set both models to k=4.',
      );
      return;
    }
    const current = ['any', 'all'].find((k) => !save.seals.includes(k));
    const [a, bModel] = models;
    const sa = a.scores[3],
      sb = bModel.scores[3];
    const winner = sa[current] / sa.total > sb[current] / sb.total ? a : bModel;
    if (d.ribbon !== winner.key) {
      note(
        'Read the ' +
          (current === 'any' ? 'Any pass' : 'All pass') +
          ' column at k=4 for both models.',
      );
      return;
    }
    if (save.seals.length === 1) save.awarded = true;
    addMark('seals', current);
    note(
      winner.name +
        ' earns the ' +
        (current === 'any' ? 'any-success' : 'all-success') +
        ' ribbon for these historical trials.',
    );
  } else if (b.id === 'replay') {
    const earned = save.awarded;
    save = initial();
    save.awarded = earned;
    persist();
    chosen = null;
    selected = [];
    ringing = null;
    townK = 2;
    archiveK = 1;
    repairResult = '';
    return advance(0);
  }
  render();
});
try {
  el('group-code').textContent = gradeGroup.toString();
  const response = await fetch('yukimi-airline.json');
  if (!response.ok) throw new Error('Archive not available');
  models = (await response.json()).models;
  render();
  el('game').disabled = false;
  el('loading').hidden = true;
} catch {
  el('loading').innerHTML =
    'The winter archive could not open. ' +
    button('retry', 'Try the ledger again');
  el('retry').onclick = () => location.reload();
}
