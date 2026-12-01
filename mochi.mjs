import {
  evaluate,
  echoReport,
  pilotOpens,
  restage,
  score,
  timingSweep,
} from './mochi-jury.mjs';

const $ = (id) => document.getElementById(id);
const boards = { blossom: evaluate('blossom'), lantern: evaluate('lantern') };
const rows = [...boards.blossom, ...boards.lantern];
const byId = new Map(rows.map((row) => [row.id, row]));
const names = { blossom: 'Blossom fair', lantern: 'Lantern fair' };
const stats = Object.fromEntries(
  Object.entries(boards).map(([day, cases]) => [day, score(cases)]),
);
const pairs = [
  { paper: 'B-11', ribbons: ['B-12', 'L-11', 'B-11'] },
  { paper: 'L-07', ribbons: ['L-08', 'L-07', 'B-07'] },
];
const samples = ['B-11', 'L-07', 'B-19', 'L-03'];
const stations = [
  [
    'Receipt window',
    'Match the customer before comparing the helpers. A score from another order can change the story.',
  ],
  [
    'Tasting baskets',
    'Grade what each helper packed against the signed request. Count improvements, regressions and ties.',
  ],
  [
    'Copy spirit',
    'Separate repeated trials from independently sampled tasks. See what copying one receipt does to an error bar.',
  ],
  [
    'Moon jury',
    'Apply the announced pilot rule to both fairs. Report the trade-off hidden by their identical totals.',
  ],
];
const key = 'miko-mochi-jury-v1';
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
const bounded = (n, max) => (Number.isInteger(n) && n >= 0 && n <= max ? n : 0);
let matched = bounded(saved.matched, pairs.length);
let sorted =
  matched === pairs.length ? bounded(saved.sorted, samples.length) : 0;
let folded = sorted === samples.length && saved.folded === true;
let timed = folded && saved.timed === true;
const seals = new Set(
  timed && Array.isArray(saved.seals)
    ? saved.seals.filter((d) => Object.hasOwn(boards, d))
    : [],
);
const unlocked = () =>
  timed ? 3 : sorted === samples.length ? 2 : matched === pairs.length ? 1 : 0;
let station = Math.min(bounded(saved.station, 3), unlocked());
let copies = [1, 2, 4].includes(saved.copies) ? saved.copies : 1;
let market = saved.market === 'blossom' ? 'blossom' : 'lantern';
let verdictDay =
  seals.has('blossom') && !seals.has('lantern') ? 'lantern' : 'blossom';
let status = '';
const pp = (value) => (100 * value).toFixed(1) + ' pp';
const rule =
  'Offer a small monitored pilot for a fair only if Ribbon fixes at least four more orders than it breaks and breaks zero previously correct orders.';
const btn = (action, value, label, cls = '') =>
  '<button type="button" class="' +
  cls +
  '" data-act="' +
  action +
  '" data-value="' +
  value +
  '">' +
  label +
  '</button>';
const flow = (parts) =>
  '<ol class="flow" aria-label="Order of events">' +
  parts.map((p) => '<li>' + p + '</li>').join('') +
  '</ol>';

function persist() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        matched,
        sorted,
        folded,
        timed,
        seals: [...seals],
        station,
        copies,
        market,
      }),
    );
    if (seals.size === 2) localStorage.setItem(key + '/stamp/jury', 'true');
  } catch {}
}
function slip(name, delivery) {
  const read = delivery.trace[0];
  return (
    '<div class="slip ' +
    (name === 'Paper' ? 'plum' : 'green') +
    '" data-flavor="' +
    delivery.box.flavor +
    '"><small>' +
    name +
    ' harness</small><b>' +
    delivery.id +
    ' · ' +
    delivery.box.flavor +
    '</b><span>Read revision ' +
    read.revision +
    ' from the ' +
    read.source +
    ' copy</span></div>'
  );
}
function pairing() {
  if (matched === pairs.length)
    return '<h3>Both pairs are tied</h3><p>Each ribbon now connects two deliveries for the same signed order. Open the tasting baskets to find which customers gained or lost.</p>';
  const puzzle = pairs[matched],
    row = byId.get(puzzle.paper);
  return (
    '<p>The helpers served the same customers. Ribbon’s receipts came back in a different order. Tie the matching Ribbon slip to this Paper one.</p>' +
    flow(['Match order IDs', 'Open signed request', 'Compare packed boxes']) +
    slip('Paper', row.paper) +
    '<h3>Pick its Ribbon slip</h3><div class="buttons">' +
    puzzle.ribbons
      .map((id) => btn('tie', id, id + ' · ' + byId.get(id).ribbon.box.flavor))
      .join('') +
    '</div><p>' +
    matched +
    ' / ' +
    pairs.length +
    ' pairs tied</p><details><summary>Read the pilot rule posted before play</summary><p>' +
    rule +
    '</p></details>'
  );
}
function basketCounts(cases) {
  const s = score(cases);
  return (
    '<table class="cross"><caption>Same customer, two outcomes</caption><thead><tr><td></td><th scope="col">Ribbon ✓</th><th scope="col">Ribbon ×</th></tr></thead><tbody>' +
    '<tr><th scope="row">Paper ✓</th><td>' +
    cases.filter((r) => r.oldPass && r.newPass).length +
    ' both correct</td><td class="loss"><b>' +
    s.losses +
    '</b> regressed</td></tr>' +
    '<tr><th scope="row">Paper ×</th><td class="good"><b>' +
    s.wins +
    '</b> improved</td><td>' +
    cases.filter((r) => !r.oldPass && !r.newPass).length +
    ' both missed</td></tr></tbody></table>'
  );
}
function basketFor(row) {
  if (row.difference === 1) return 'win';
  if (row.difference === -1) return 'loss';
  return row.oldPass ? 'both' : 'miss';
}
function board(day) {
  const s = stats[day];
  return (
    '<section class="scorecard"><h3>' +
    names[day] +
    '</h3><p>Paper ' +
    s.paper +
    '/' +
    s.orders +
    ' → Ribbon ' +
    s.ribbon +
    '/' +
    s.orders +
    '</p>' +
    basketCounts(boards[day]) +
    '<p><b>+' +
    pp(s.gain) +
    '</b> · ' +
    s.net +
    ' more orders correct</p></section>'
  );
}
function tasting() {
  if (sorted === samples.length)
    return (
      '<p>Your four sample slips are sorted. At each fair, ten correct out of twenty is 50% and sixteen is 80%. The difference is 30 percentage points (pp). Look at who lost a correct order.</p><div class="twoboards">' +
      board('blossom') +
      board('lantern') +
      '</div>'
    );
  const row = byId.get(samples[sorted]);
  return (
    '<p>Koko opens the signed envelope. Order <b>' +
    row.id +
    '</b> asks for <b>' +
    row.wanted +
    ' mochi</b>. Inspect each packed box, then drop the pair into its basket.</p>' +
    '<div class="slips">' +
    slip('Paper', row.paper) +
    slip('Ribbon', row.ribbon) +
    '</div>' +
    '<div class="baskets">' +
    [
      ['win', 'Improved +1'],
      ['loss', 'Regressed −1'],
      ['both', 'Both correct · 0'],
      ['miss', 'Both missed · 0'],
    ]
      .map(([k, label]) => {
        const count = samples
          .slice(0, sorted)
          .filter((id) => basketFor(byId.get(id)) === k).length;
        return (
          '<button data-act="sort" data-value="' +
          k +
          '"><span>' +
          label +
          '</span><small>' +
          count +
          ' in basket</small></button>'
        );
      })
      .join('') +
    '</div><p>' +
    sorted +
    ' / ' +
    samples.length +
    ' sample pairs sorted</p>'
  );
}
function meter(label, value, cls) {
  return (
    '<div><b>' +
    label +
    ' · ' +
    pp(value) +
    '</b><span class="meter ' +
    cls +
    '"><i style="width:' +
    Math.min(100, value * 500) +
    '%"></i></span></div>'
  );
}
function shifts() {
  if (!timed)
    return (
      '<p>Now try fresh runs of one customer’s order. The town clock can change which copy of the slip arrives in time.</p>' +
      btn('time', 'run', 'Run L-07 on four service schedules', 'primary')
    );
  const sweep = timingSweep();
  const total = sweep.reduce((sum, r) => sum + r.row.difference, 0);
  return (
    '<h3>One customer, four real reruns per helper</h3><p>Both counters read at tick 100. A later delivery leaves the old flavor on that counter. Each pair below runs both helpers again.</p><ol>' +
    sweep
      .map(
        (r) =>
          '<li>Paper amendment at ' +
          r.paperArrival +
          ', Ribbon at ' +
          r.ribbonArrival +
          ' → difference <b>' +
          r.row.difference +
          '</b></li>',
      )
      .join('') +
    '</ol><p>Across these four equally weighted schedules the mean paired difference is <b>' +
    total / sweep.length +
    '</b>. This measures sensitivity to timing for L-07. The four runs still belong to one customer order.</p>'
  );
}
function echoes() {
  const report = echoReport(boards[market], copies);
  return (
    '<p>The mochi spirit copies every customer’s pair of receipts. Make four copies per order. Watch which estimate of uncertainty shrinks.</p><div class="buttons">' +
    Object.entries(names)
      .map(
        ([id, n]) =>
          '<button data-act="market" data-value="' +
          id +
          '" aria-pressed="' +
          (id === market) +
          '">' +
          n +
          '</button>',
      )
      .join('') +
    '</div>' +
    '<p><b>Slips per order</b></p><div class="buttons">' +
    [1, 2, 4]
      .map(
        (n) =>
          '<button data-act="copies" data-value="' +
          n +
          '" aria-pressed="' +
          (copies === n) +
          '">' +
          n +
          '×</button>',
      )
      .join('') +
    '</div><p id="echo-count"><b>' +
    report.slips +
    ' paired slips · ' +
    report.customers +
    ' distinct orders</b> · gain +' +
    pp(report.gain) +
    '</p>' +
    meter('Treat every slip as independent', report.naiveSE, 'naive') +
    meter('Give each order one vote', report.orderSE, 'order') +
    '<p>Each bar is one estimated standard error of the gain. A full bar is 20 percentage points on both scales.</p>' +
    (folded
      ? '<p>✿ The spirit’s copies have been folded back into their original orders.</p>' +
        shifts()
      : '<h3>Which bundle measures variation across customers?</h3><div class="buttons">' +
        btn('fold', 'slips', 'Keep every printed slip') +
        btn('fold', 'orders', 'Fold by customer order ID') +
        '</div>')
  );
}
function jury() {
  const day = verdictDay,
    s = stats[day];
  return (
    '<p><b>The rule posted before opening</b> · ' +
    rule +
    '</p>' +
    '<div class="buttons">' +
    Object.entries(names)
      .map(
        ([id, n]) =>
          '<button data-act="case" data-value="' +
          id +
          '" aria-pressed="' +
          (day === id) +
          '">' +
          (seals.has(id) ? '✓ ' : '') +
          n +
          '</button>',
      )
      .join('') +
    '</div>' +
    board(day) +
    '<details class="coin"><summary>Open the paired coin bowl</summary><p>' +
    s.wins +
    ' improved and ' +
    s.losses +
    ' regressed. Set the ' +
    s.ties +
    ' ties aside. Under the equal-direction null, each of the ' +
    (s.wins + s.losses) +
    ' disagreements could point either way, independently.</p><p>Two-sided exact tail probability <b>' +
    s.p.toFixed(5) +
    '</b>. Paired standard error <b>' +
    pp(s.se) +
    '</b>. The pilot rule uses observed regressions and net gain.</p></details>' +
    (seals.has(day)
      ? '<p>✿ Verdict recorded · ' +
        (pilotOpens(s)
          ? 'Open a small monitored pilot.'
          : 'Hold and investigate the regressed orders.') +
        '</p>'
      : '<h3>Give this fair your verdict</h3><div class="buttons">' +
        btn('verdict', 'pilot', 'Open a small pilot') +
        btn('verdict', 'hold', 'Hold for investigation') +
        '</div>')
  );
}
function trace() {
  const r = byId.get($('inspect-order').value) ?? rows[0];
  $('trace').innerHTML =
    '<p>Customer’s last signed request · <b>' +
    r.wanted +
    '</b></p>' +
    ['paper', 'ribbon']
      .map((key) => {
        const delivery = r[key],
          read = delivery.trace[0];
        return (
          '<p><b>' +
          (key === 'paper' ? 'Paper' : 'Ribbon') +
          ' run</b></p>' +
          flow([
            'Request order ' + r.id,
            'Read ' + read.source + ' v' + read.revision + ' · ' + read.flavor,
            'Pack ' + delivery.box.flavor,
            gradeText(delivery.box.flavor === r.wanted),
          ])
        );
      })
      .join('');
}
function gradeText(pass) {
  return pass ? 'Signed order matched' : 'Wrong flavor';
}
function custom() {
  const n = Number($('late').value),
    result = score(restage(n));
  $('late-count').textContent = n + ' swaps';
  $('custom').innerHTML =
    '<p>Paper <b>' +
    result.paper +
    '/20</b> → Ribbon <b>' +
    result.ribbon +
    '/20</b> · gain +' +
    pp(result.gain) +
    '</p>' +
    flow([
      result.wins + ' improvements',
      result.losses + ' regressions',
      'Paired SE ' + pp(result.se),
      pilotOpens(result) ? 'Small pilot qualifies' : 'Hold for investigation',
    ]);
}
function draw(focusRoom = false) {
  $('stations').innerHTML = stations
    .map(
      ([name], i) =>
        '<button data-act="go" data-value="' +
        i +
        '" aria-pressed="' +
        (station === i) +
        '" ' +
        (i > unlocked() ? 'disabled' : '') +
        '>' +
        name +
        '</button>',
    )
    .join('');
  $('step').textContent = 'Station ' + (station + 1) + ' of 4';
  $('room').textContent = stations[station][0];
  $('objective').innerHTML =
    '<strong>What you’re learning</strong>' + stations[station][1];
  $('table').innerHTML = [pairing, tasting, echoes, jury][station]();
  $('message').textContent = status;
  $('actions').innerHTML =
    station < unlocked()
      ? btn('go', station + 1, 'Next · ' + stations[station + 1][0], 'primary')
      : station === 3 && seals.size === 1 && seals.has(verdictDay)
        ? btn(
            'case',
            verdictDay === 'blossom' ? 'lantern' : 'blossom',
            'Judge the other fair',
            'primary',
          )
        : '';
  $('ledger').hidden = matched < pairs.length;
  $('apron').hidden = seals.size !== 2;
  if (!$('apron').hidden) custom();
  if (focusRoom) $('room').focus({ preventScroll: true });
}
document.querySelector('main').addEventListener('click', (e) => {
  const button = e.target.closest('[data-act]');
  if (!button || button.disabled) return;
  const { act, value } = button.dataset;
  status = '';
  if (act === 'go') {
    const next = Number(value);
    if (next < 0 || next > unlocked()) return;
    station = next;
  } else if (act === 'tie' && station === 0 && matched < pairs.length) {
    const target = pairs[matched].paper;
    if (value !== target)
      status =
        'Look at both the fair letter and the order number. ' +
        target +
        ' and ' +
        value +
        ' came from different customers.';
    else {
      matched++;
      status = 'Tied ' + target + ' to its own Ribbon delivery.';
    }
  } else if (act === 'sort' && station === 1 && sorted < samples.length) {
    const r = byId.get(samples[sorted]),
      answer = basketFor(r);
    if (value !== answer)
      status =
        'The signed flavor is ' +
        r.wanted +
        '. Paper packed ' +
        r.paper.box.flavor +
        '. Ribbon packed ' +
        r.ribbon.box.flavor +
        '. Check each box against the order.';
    else {
      sorted++;
      status =
        r.id +
        ' sorted · ' +
        (r.difference > 0
          ? '+1 improvement'
          : r.difference < 0
            ? '−1 regression'
            : '0 change') +
        '.';
    }
  } else if (act === 'copies') copies = Number(value);
  else if (act === 'market') market = value;
  else if (act === 'fold') {
    if (copies !== 4)
      status =
        'Let the spirit print four slips per order first so you can compare the bars.';
    else if (value !== 'orders')
      status =
        'All four copies show the same customer and the same two boxes. Copying the slip adds no new customer.';
    else {
      folded = true;
      status =
        'Twenty customer orders remain. The paired gain and the order-level uncertainty stayed the same.';
    }
  } else if (act === 'time' && folded) {
    timed = true;
    status =
      'Eight new boxes packed for one signed order. Compare the four pairs below.';
  } else if (act === 'case') verdictDay = value;
  else if (act === 'verdict') {
    if ((value === 'pilot') !== pilotOpens(stats[verdictDay]))
      status =
        'Check both clauses of the posted rule. Net gain is ' +
        stats[verdictDay].net +
        ' and regressions are ' +
        stats[verdictDay].losses +
        '.';
    else {
      seals.add(verdictDay);
      status =
        seals.size === 2
          ? 'Moon Rabbit Jury Seal earned. Restage the festival below.'
          : 'Verdict sealed. The other fair still needs a decision.';
    }
  }
  persist();
  draw(act === 'go');
  if (act !== 'go') {
    const equivalent = [...document.querySelectorAll('[data-act]')].find(
      (b) => b.dataset.act === act && b.dataset.value === value,
    );
    (equivalent ?? $('actions').querySelector('button') ?? $('room')).focus({
      preventScroll: true,
    });
  }
});
$('inspect-order').innerHTML = rows
  .map((r) => '<option>' + r.id + '</option>')
  .join('');
$('inspect-order').addEventListener('change', trace);
$('late').addEventListener('input', custom);
trace();
draw();
