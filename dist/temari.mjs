import { palette, draw, tickets, runCounter } from './temari-engine.mjs';

const el = (id) => document.getElementById(id);
const key = 'miko-temari-v1/';
function read(k) {
  try {
    return JSON.parse(localStorage.getItem(key + k));
  } catch {
    return null;
  }
}
function save(k, v) {
  try {
    localStorage.setItem(key + k, JSON.stringify(v));
  } catch {}
}
const btn = (id, text, primary = false) =>
  '<button type="button" id="' +
  id +
  '"' +
  (primary ? ' class="primary"' : '') +
  '>' +
  text +
  '</button>';
const flow = (parts) =>
  '<div class="track" aria-label="Process">' +
  parts.map((s) => '<span>' + s + '</span>').join(' → ') +
  '</div>';
const chip = (c) => '<span class="chip ' + c + '">' + c + '</span>';
const paint = {
  red: '#b94e46',
  blue: '#567eb1',
  green: '#4e8a6b',
  gold: '#d4a33c',
};
const pct = (n) => (100 * n).toFixed(1) + '%';
const note = (s) => {
  el('message').textContent = s;
};
let model;
try {
  const response = await fetch('temari-logits.json');
  if (!response.ok) throw new Error();
  model = await response.json();
} catch {
  el('room').textContent = 'The score ledger could not open';
  note('Reload the shop to fetch the measurements.');
  throw new Error('Temari model data failed to load.');
}
const stages = ['Sealed twins', 'Sampling wheel', 'Keeper’s shift'];
const titles = [
  'Guess what comes next',
  'Tune the capsule wheel',
  'Build the label counter',
];
const aims = [
  'Learn what a language model predicts. Pick a word that could finish the sentence, then open two capsules and check each stamp.',
  'Learn how a decoder chooses among possible tokens. Adjust one wheel so it offers three common colors on a sealed capsule and only green when the keeper sees green.',
  'Learn where a model ends and an agent harness begins. Wire the inspection tool, receipt check and printer. Give each guest a grounded label or ask the keeper for help.',
];
const progress = read('stage');
let unlocked = Number.isInteger(progress)
    ? Math.max(0, Math.min(2, progress))
    : 0,
  stage = unlocked;
let stamped = read('stamp/counter') === true,
  seen = [],
  guess = null,
  opened = false;
let temperature = 1,
  mass = 1,
  clue = 'sealed',
  ticketRoll = tickets(73),
  tape = [],
  spins = 0,
  verified = new Set();
let recipe = {
  inspection: 'skip',
  check: 'any',
  print: 'generate',
  fallback: 'guess',
};
const stored = read('recipe');
if (
  stored &&
  ['skip', 'inspect'].includes(stored.inspection) &&
  ['any', 'match'].includes(stored.check) &&
  ['generate', 'copy'].includes(stored.print) &&
  ['guess', 'ask'].includes(stored.fallback)
)
  recipe = stored;
let dayOkay = false,
  results = null,
  shift = '';
function mark(i) {
  unlocked = Math.max(i, unlocked);
  save('stage', unlocked);
  nav();
}
function go(i) {
  stage = i;
  render();
  el('room').focus();
}
function nav() {
  el('stations').innerHTML = stages
    .map(
      (name, i) =>
        '<button type="button" data-stage="' +
        i +
        '" aria-pressed="' +
        (i === stage) +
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
function choices(id, label, pairs, selected) {
  return (
    '<label>' +
    label +
    '<select id="' +
    id +
    '">' +
    pairs
      .map(
        ([v, name]) =>
          '<option value="' +
          v +
          '" ' +
          (String(selected) === String(v) ? 'selected' : '') +
          '>' +
          name +
          '</option>',
      )
      .join('') +
    '</select></label>'
  );
}
function wheel(ranked, showDraw, ticket) {
  let edge = 0;
  const sectors = ranked
    .filter((t) => t.inWheel)
    .map((t) => {
      const left = edge;
      edge += t.draw * 100;
      return (
        paint[t.color] + ' ' + left.toFixed(4) + '% ' + edge.toFixed(4) + '%'
      );
    });
  return (
    '<div class="wheelbox"><div class="wheel" aria-hidden="true" style="background:conic-gradient(' +
    sectors
      .concat(sectors.length === 1 ? [paint[ranked[0].color] + ' 100%'] : [])
      .join(',') +
    ')">' +
    (ticket === undefined
      ? ''
      : '<i class="needle" style="--angle:' +
        (ticket * 360).toFixed(2) +
        'deg"></i>') +
    '</div><ol>' +
    ranked
      .map(
        (t) =>
          '<li>' +
          chip(t.color) +
          ' · ' +
          pct(t.prob) +
          (showDraw
            ? ' → ' + (t.inWheel ? pct(t.draw) + ' in wheel' : 'outside')
            : ''),
      )
      .join('') +
    '</ol></div>'
  );
}
const twins = [
  { id: 'Maple', stamp: 'blue' },
  { id: 'Pine', stamp: 'green' },
];
function first() {
  const capsule = twins[Math.min(1, seen.length)];
  el('table').innerHTML =
    flow(['Same sentence', 'Model scores words', 'Open capsule']) +
    '<article class="ticket"><b>' +
    capsule.id +
    ' capsule · tag given to the model</b><p>“' +
    model.rows.sealed.prompt +
    ' …”</p></article>' +
    '<p>A token is a piece of text. Here each allowed color is one token. Among those four words, these are the model’s chances for the next token.</p>' +
    wheel(palette(model), false) +
    '<p>Pick your prediction for ' +
    capsule.id +
    '.</p><div class="choices">' +
    model.colors
      .map(
        (c) =>
          '<button type="button" data-guess="' +
          c +
          '" aria-pressed="' +
          (guess === c) +
          '" ' +
          (opened ? 'disabled' : '') +
          '>' +
          chip(c) +
          '</button>',
      )
      .join('') +
    '</div>' +
    (opened
      ? '<article class="receipt"><b>' +
        capsule.id +
        ' receipt</b><p>You picked ' +
        chip(guess) +
        '. Koko found ' +
        chip(capsule.stamp) +
        '.</p></article>'
      : '') +
    (seen.length
      ? '<p>First capsule · Maple contained ' +
        chip(twins[0].stamp) +
        '. The printed tag and model scores are identical for Pine.</p>'
      : '');
  el('actions').innerHTML = opened
    ? seen.length
      ? btn('to-wheel', 'Try the sampling wheel →', true)
      : btn('other', 'Take the other capsule', true)
    : '<button id="open" type="button" class="primary" ' +
      (!guess ? 'disabled' : '') +
      '>Open ' +
      capsule.id +
      ' capsule</button>';
}
function rewind() {
  spins = 0;
  tape = [];
  ticketRoll = tickets(73);
}

function sampler() {
  const ranked = palette(model, clue, temperature, mass),
    raw = model.rows[clue];
  const count = ranked.filter((t) => t.inWheel).length;
  const drawn = tape.map((v) => draw(ranked, v));
  el('table').innerHTML =
    '<p><b>Temperature</b> changes how strongly the highest scores are favored. <b>Top-p</b> keeps the smallest group that reaches the selected probability mass. The wheel rescales that group to fill the circle.</p>' +
    '<div class="dials">' +
    choices(
      'clue',
      'Tag seen by the model',
      [
        ['sealed', 'Sealed capsule'],
        ['green', 'Keeper saw green'],
        ['blue', 'Keeper saw blue'],
        ['gold', 'Keeper saw gold'],
      ],
      clue,
    ) +
    choices(
      'temperature',
      'Temperature',
      [
        [0.5, 'Cool · 0.5'],
        [1, 'Original · 1'],
        [2, 'Warm · 2'],
      ],
      temperature,
    ) +
    choices(
      'mass',
      'Top-p',
      [
        [0.3, '30%'],
        [0.6, '60%'],
        [0.85, '85%'],
        [0.95, '95%'],
        [1, '100%'],
      ],
      mass,
    ) +
    '</div>' +
    flow(['Measured scores', 'Temperature', 'Top-p cutoff', 'Draw a token']) +
    wheel(ranked, true, tape.at(-1)) +
    '<p><strong>' +
    count +
    (count === 1 ? ' color' : ' colors') +
    ' in the wheel.</strong> Left numbers are probabilities within four allowed words after temperature. Right numbers are the drawing chances.</p>' +
    '<div class="choices">' +
    btn('spin', 'Turn the brass handle', true) +
    btn('rewind', 'Rewind draw tickets') +
    '</div>' +
    '<div class="reel" aria-live="polite">' +
    drawn
      .map(
        (c, i) =>
          '<span title="Uniform ticket ' +
          tape[i].toFixed(4) +
          '">' +
          chip(c) +
          '</span>',
      )
      .join('') +
    '</div>' +
    '<details><summary>See the exact model input and scores</summary><p>' +
    raw.prompt +
    ' …</p><p>Before constraining the label, these four tokens together held ' +
    pct(raw.fullMass) +
    ' of the model’s full next-token probability at temperature 1.</p><p>' +
    ranked
      .map(
        (t) => t.color + ' · token ' + t.id + ' · logit ' + t.logit.toFixed(2),
      )
      .join('<br>') +
    '</p></details>' +
    '<p id="pins">Wheel checks · sealed ' +
    (verified.has('sealed') ? '✓' : '○') +
    ' · green receipt ' +
    (verified.has('green') ? '✓' : '○') +
    '</p>';
  el('actions').innerHTML =
    btn('test-wheel', 'Test this wheel for the current tag') +
    (unlocked >= 2 ? btn('to-shop', 'Work the keeper’s shift →', true) : '');
}
function counter() {
  el('table').innerHTML =
    '<p>The day shift has four guests. Each needs the actual stamp color and a receipt bearing their capsule ID. The night shift adds a late reply and a closed counter.</p>' +
    flow([
      'Request with ID',
      'Tool response',
      'Check evidence',
      'Print or ask',
    ]) +
    '<div class="dials">' +
    choices(
      'inspection',
      'Look inside',
      [
        ['skip', 'Skip inspection'],
        ['inspect', 'Inspect capsule'],
      ],
      recipe.inspection,
    ) +
    choices(
      'check',
      'Accept a receipt',
      [
        ['any', 'Any ID'],
        ['match', 'Matching ID only'],
      ],
      recipe.check,
    ) +
    choices(
      'print',
      'Print the label',
      [
        ['generate', 'Model’s top color'],
        ['copy', 'Copy the stamp field'],
      ],
      recipe.print,
    ) +
    choices(
      'fallback',
      'No usable receipt',
      [
        ['guess', 'Guess a color'],
        ['ask', 'Ask the keeper'],
      ],
      recipe.fallback,
    ) +
    '</div>' +
    (results
      ? '<div id="shift-report"><h3>' +
        shift +
        ' · ' +
        results.filter((r) => r.pass).length +
        ' of ' +
        results.length +
        ' served</h3>' +
        results
          .map(
            (r) =>
              '<details class="receipt ' +
              (r.pass ? 'pass' : '') +
              '"><summary>' +
              r.id +
              ' · ' +
              (r.label || 'ask keeper') +
              ' · ' +
              (r.pass ? 'delivered' : 'needs repair') +
              '</summary><ol>' +
              r.trace.map((line) => '<li>' + line + '</li>').join('') +
              '</ol><p>Required · ' +
              r.expected +
              '</p></details>',
          )
          .join('') +
        '</div>'
      : '');
  el('actions').innerHTML =
    btn('day', 'Run the day shift', true) +
    (dayOkay ? btn('night', 'Open the night shift') : '');
}
function render() {
  nav();
  el('step').textContent = 'Toy counter ' + (stage + 1) + ' of 3';
  el('room').textContent = titles[stage];
  el('objective').textContent = aims[stage];
  note('');
  [first, sampler, counter][stage]();
}
el('counter').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.stage !== undefined) {
    const i = Number(b.dataset.stage);
    if (i <= unlocked) go(i);
    return;
  }
  if (b.dataset.guess) {
    guess = b.dataset.guess;
    first();
    el('table')
      .querySelector('[data-guess="' + guess + '"]')
      .focus();
    return;
  }
  switch (b.id) {
    case 'open':
      opened = true;
      first();
      note(
        seen.length
          ? 'Two different stamps produced identical predictions before inspection. The model only saw the shared tag.'
          : 'The text model saw the tag. Opening the capsule produced a new observation.',
      );
      if (seen.length) mark(1);
      break;
    case 'other':
      seen = ['Maple'];
      opened = false;
      guess = null;
      first();
      note('Try a prediction for Pine before opening it.');
      break;
    case 'to-wheel':
      go(1);
      break;
    case 'spin':
      spins++;
      tape.push(ticketRoll.next().value);
      if (tape.length > 8) tape.shift();
      sampler();
      note(
        'Draw ' +
          spins +
          ' used uniform ticket ' +
          tape.at(-1).toFixed(4) +
          '.',
      );
      el('spin').focus();
      break;
    case 'rewind':
      rewind();
      sampler();
      note('Same wheel, same tickets. Turn the handle to repeat the sequence.');
      el('rewind').focus();
      break;
    case 'test-wheel': {
      const options = palette(model, clue, temperature, mass)
        .filter((t) => t.inWheel)
        .map((t) => t.color);
      if (spins === 0) {
        note('Turn the handle once to try the current wheel.');
        break;
      }
      const fits =
        (clue === 'sealed' &&
          options.length === 3 &&
          !options.includes('gold')) ||
        (clue === 'green' && options.length === 1 && options[0] === 'green');
      if (!fits) {
        note(
          clue === 'sealed'
            ? 'Keep red, blue and green while trimming rare gold. Try lowering top-p.'
            : clue === 'green'
              ? 'Use the same settings to keep only green. Try the original temperature with 85% mass.'
              : 'The two shop checks use the sealed tag and the keeper’s green receipt.',
        );
        break;
      }
      verified.add(clue);
      if (verified.size === 2) mark(2);
      sampler();
      note(
        verified.size === 2
          ? 'Both checks passed with the same dials. A different prompt changed how many tokens were needed.'
          : 'First check passed. Keep both dials here and change the tag to test the other wheel.',
      );
      break;
    }
    case 'to-shop':
      go(2);
      break;
    case 'day':
    case 'night': {
      const night = b.id === 'night';
      results = runCounter(model, recipe, night);
      shift = night ? 'Night shift' : 'Day shift';
      const pass = results.every((r) => r.pass);
      if (!night) dayOkay = pass;
      if (night && pass) {
        stamped = true;
        save('stamp/counter', true);
        nav();
      }
      counter();
      note(
        pass
          ? night
            ? 'All three night guests served. Koko ties the Golden Temari Bell to your passport.'
            : 'Four labels carry the right stamp and receipt. The night guests are waiting.'
          : 'Open a failed capsule’s trace. Check its tool response, printed word and receipt ID, then adjust the counter.',
      );
      if (night && pass) el('prize').scrollIntoView({ block: 'nearest' });
      break;
    }
  }
});
el('table').addEventListener('change', (e) => {
  const { id, value } = e.target;
  if (stage === 1) {
    if (id === 'clue') clue = value;
    else if (id === 'temperature' || id === 'mass') {
      if (id === 'temperature') temperature = Number(value);
      else mass = Number(value);
      verified = new Set();
    } else return;
    rewind();
    sampler();
    el(id).focus();
    note('The wheel now uses the selected prompt and dials.');
  } else if (stage === 2 && Object.hasOwn(recipe, id)) {
    recipe[id] = value;
    save('recipe', recipe);
    dayOkay = false;
    results = null;
    counter();
    el(id).focus();
    note('Run the day shift with this wiring.');
  }
});
render();
