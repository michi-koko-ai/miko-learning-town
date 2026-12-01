const KiteRooms = (() => {
  const L = KiteLab;
  const btn = (act, label, off = false) =>
    '<button type="button" data-act="' +
    act +
    '" ' +
    (off ? 'disabled' : '') +
    '>' +
    label +
    '</button>';
  const row = (...b) => '<div class="actions">' + b.join('') + '</div>';
  const facts = (pairs) =>
    '<div class="facts">' +
    pairs
      .map(([k, v]) => '<div><small>' + k + '</small><strong>' + v + '</strong></div>')
      .join('') +
    '</div>';
  const flags = (v) =>
    '<div class="flags">' +
    (v.length
      ? v
          .map(
            (b, i) =>
              '<i class="' +
              (b ? 'green' : 'rust') +
              '" title="Report ' +
              (i + 1) +
              ' · ' +
              (b ? 'match' : 'miss') +
              '">' +
              (b ? '✓' : '×') +
              '</i>',
          )
          .join('')
      : '<small>Score line empty</small>') +
    '</div>';
  const weather = (w) =>
    'Gust ' + w.gust + ' · ' + (w.rain ? 'rain' : 'dry') + ' · ' + (w.storm ? 'storm' : 'no storm');
  const names = {
    K0: 'K0 · seed kite',
    K1: 'K1 · wet tail',
    K2: 'K2 · two tails',
    K3: 'K3 · storm spar',
  };
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const fresh = () => ({
    step: 0,
    done: false,
    note: '',
    pins: [],
    stamps: [],
    demo: [],
    seen: [],
    receipts: [],
    ledger: { K0: 0, K1: 0 },
    lab: L.initial('joint'),
    spar: 'seed',
    read: [],
    keepers: [],
    rules: [],
  });
  const finish = (r, msg) => {
    r.note = msg;
    r.done = true;
  };
  function base(r) {
    const special = r.step === 0;
    const trace = L.devRun('K0'),
      rec = trace[Math.min(r.stamps.length, 3)];
    return (
      '<h2>Pin down a fair race</h2>' +
      (special
        ? '<p>Pin a model and action contract, a fixed metric, and the three data partitions before the seed kite flies.</p>' +
          row(
            ...[
              ['program', 'Local model · one action'],
              ['metric', 'Exact match · one point'],
              ['split', 'Demos / development / test'],
            ].map(([k, v]) => btn('pin:' + k, (r.pins.includes(k) ? '✓ ' : '') + v)),
          ) +
          row(btn('start', 'Fly the seed kite'))
        : '<p>Stamp the comparison on each weather ticket. The fox keeps the original labels for the whole race.</p>' +
          facts([
            ['Report ' + rec.example, weather(rec.weather)],
            ['Seed prediction', rec.prediction],
            ['Fixed label', rec.gold],
          ]) +
          row(btn('stamp:1', 'Raise a match flag'), btn('stamp:0', 'Raise a miss flag')) +
          flags(r.stamps))
    );
  }
  function loom(r) {
    const second = r.step >= 2,
      required = second ? 'K2' : 'K1',
      indexes = second ? [1, 2] : [0, 1, 2, 3],
      rec = L.devRun(required)[indexes[Math.min(r.stamps.length, indexes.length - 1)]];
    return (
      '<h2>Weave a decision rule</h2><p>' +
      (second
        ? 'Tie both ribbons to the gust-only spar. The second ribbon separates ordinary rain from a storm.'
        : 'Start with the seed spar and D1 alone. In this classroom, that one example induces a rain shortcut.') +
      '</p>' +
      facts([
        ['D1 · wet storm', 'Gust 12 · rain · storm → HOLD'],
        ['D2 · ordinary rain', 'Gust 10 · rain · no storm → LAUNCH'],
        ['Attached', r.demo.join(' + ') || 'none'],
      ]) +
      (r.step === 0 || r.step === 2
        ? row(
            btn('tie:D1', 'Tie / untie D1'),
            btn('tie:D2', 'Tie / untie D2'),
            btn('weave', 'Thread this kite'),
          )
        : '<p>Predict the installed kite’s decision for ' +
          rec.example +
          '.</p>' +
          facts([
            ['Weather', weather(rec.weather)],
            ['Rule fitted', required === 'K1' ? 'Rain first, then gust' : 'Storm first, then gust'],
          ]) +
          row(...['HOLD', 'REEF', 'LAUNCH'].map((v) => btn('predict:' + v, v))) +
          flags(r.stamps))
    );
  }
  function tunnel(r) {
    return (
      '<h2>Race two kites in the same wind</h2><p>' +
      [
        'Fly both kites through tunnel A (v1 and v4). Each flight costs two simulated task calls.',
        'Choose what the short result justifies.',
        'Run both through all four development gates, including the weather missing from A.',
        'Read both four-gate scorecards and settle the race.',
      ][Math.min(r.step, 3)] +
      '</p>' +
      row(
        ...['K0', 'K1'].map((k) =>
          btn(
            'fly:' + k,
            'Fly ' + k + ' · ' + (r.step < 2 ? 'tunnel A' : 'full course'),
            ![0, 2].includes(r.step) || r.seen.includes(k),
          ),
        ),
      ) +
      r.receipts
        .map(
          (v) =>
            '<div class="race-row"><b>' +
            v.id +
            ' · ' +
            v.batch +
            '</b>' +
            flags(v.scores) +
            '<small>' +
            sum(v.scores) +
            ' / ' +
            v.scores.length +
            '</small></div>',
        )
        .join('') +
      facts([
        ['K0 task calls', r.ledger.K0],
        ['K1 task calls', r.ledger.K1],
      ]) +
      (r.step === 1
        ? row(btn('promote', 'Buy full validation'), btn('crown', 'Crown K1 now'))
        : r.step === 3
          ? row(btn('tie', 'Both finish 2/4'), btn('wins', 'K1 wins overall'))
          : '')
    );
  }
  const recipe = (spar, demos) =>
    spar === 'seed'
      ? demos.length === 0
        ? 'K0'
        : demos.join() === 'D1'
          ? 'K1'
          : demos.slice().sort().join() === 'D1,D2'
            ? 'K2'
            : null
      : demos.length
        ? null
        : 'K3';
  function workshop(r) {
    const op = L.itinerary('joint')[r.lab.activities.length];
    return (
      '<h2>Work the tuning wall</h2><p>Keep one seed measurement. The workshop has budget for two proposals. Each proposed kite gets a two-report screen and a four-report trial.</p>' +
      facts([
        ['Task-model units', r.lab.counts.student + ' / 16'],
        ['Proposal units', r.lab.counts.proposal + ' / 2'],
        [
          'Next trial',
          op
            ? op[0] === 'propose'
              ? 'Assemble ' + names[op[1]]
              : op[1] + ' · ' + op[2]
            : 'Select champion',
        ],
      ]) +
      (op
        ? op[0] === 'run'
          ? row(...['A', 'B', 'full'].map((v) => btn('run:' + v, 'Run ' + v)))
          : '<p>Tap a spar or ribbon to assemble ' +
            op[1] +
            '.</p>' +
            row(
              btn('spar:seed', (r.spar === 'seed' ? '✓ ' : '') + 'Gust-only spar'),
              btn('spar:storm', (r.spar === 'storm' ? '✓ ' : '') + 'Storm-first spar'),
              ...['D1', 'D2'].map((k) => btn('tie:' + k, (r.demo.includes(k) ? '✓ ' : '') + k)),
              btn('propose', 'Submit combination'),
            )
        : row(...['K0', 'K1', 'K2'].map((k) => btn('select:' + k, 'Select ' + k)))) +
      r.lab.activities
        .filter((v) => v.kind === 'run')
        .map(
          (a) =>
            '<div class="race-row"><b>' +
            a.candidate +
            ' · ' +
            a.batch +
            '</b>' +
            flags(a.scores) +
            '</div>',
        )
        .join('')
    );
  }
  function roost(r) {
    const traces = L.devRun('K1'),
      front = L.exampleFrontier({
        K0: L.devRun('K0').map((v) => v.score),
        K1: traces.map((v) => v.score),
      });
    return (
      '<h2>Read the knotted tails</h2>' +
      (r.step < 2
        ? '<p>The tied kites cover different weather. Keep a successful parent for ' +
          (r.step === 0 ? 'v1' : 'v2') +
          '.</p>' +
          facts([
            ['K0 · reports v1–v4', '0, 1, 0, 1'],
            ['K1 · reports v1–v4', '1, 0, 0, 1'],
          ]) +
          row(btn('parent:K0', 'Keep K0'), btn('parent:K1', 'Keep K1'))
        : '<p>Open both failed K1 traces. Stitch two clauses in the order the new kite should evaluate them.</p>' +
          row(btn('read:v2', 'Unroll wet v2'), btn('read:v3', 'Unroll dry v3')) +
          r.read
            .map((id) => {
              const t = traces.find((x) => x.example === id);
              return (
                '<p class="receipt">' +
                id +
                ' · ' +
                weather(t.weather) +
                ' · ' +
                t.rule +
                ' → ' +
                t.prediction +
                ' · label ' +
                t.gold +
                '</p>'
              );
            })
            .join('') +
          row(
            ...['rain', 'gust', 'storm'].map((k) => btn('clause:' + k, 'Stitch ' + k)),
            btn('undo', 'Unpick last stitch'),
            btn('mutate', 'Fly revised instruction'),
          ) +
          facts([
            ['Rule order', r.rules.join(' → ') || 'unstitched'],
            ['Instance keepers', 'v1 ' + front.v1.join('/') + ' · v2 ' + front.v2.join('/')],
          ]) +
          (r.receipts.length ? flags(r.receipts[0].scores) : ''))
    );
  }
  function show(id, r) {
    return { bench: base, ribbons: loom, tunnel, workshop, roost }[id](r);
  }
  function act(id, r, k) {
    if (r.done || typeof k !== 'string') return;
    const [a, v] = k.split(':');
    if (id === 'bench') {
      if (!r.step) {
        if (a === 'pin' && ['program', 'metric', 'split'].includes(v) && !r.pins.includes(v))
          r.pins.push(v);
        if (k === 'start') {
          if (r.pins.length !== 3) r.note = 'The fox is waiting for three pins.';
          else {
            r.step = 1;
            r.note = 'Score each of the four original development reports.';
          }
        }
      } else if (a === 'stamp') {
        const rec = L.devRun('K0')[r.stamps.length];
        if (Number(v) !== rec.score) {
          r.note = 'Compare the model action with that report’s fixed label.';
          return;
        }
        r.stamps.push(rec.score);
        r.note = rec.example + ' recorded.';
        if (r.stamps.length === 4) finish(r, 'K0 scored 0, 1, 0, 1. Its baseline is 2/4.');
      }
    } else if (id === 'ribbons') {
      if (a === 'tie' && [0, 2].includes(r.step) && ['D1', 'D2'].includes(v))
        r.demo = r.demo.includes(v) ? r.demo.filter((s) => s !== v) : [...r.demo, v];
      if (k === 'weave' && [0, 2].includes(r.step)) {
        if (recipe('seed', r.demo) !== (r.step === 0 ? 'K1' : 'K2')) {
          r.note = 'Check which ribbon combination this comparison calls for.';
          return;
        }
        r.step++;
        r.stamps = [];
        r.note = 'The instruction spar is unchanged. Fly the fitted rule.';
      }
      if (a === 'predict' && [1, 3].includes(r.step)) {
        const second = r.step === 3,
          indices = second ? [1, 2] : [0, 1, 2, 3],
          rec = L.devRun(second ? 'K2' : 'K1')[indices[r.stamps.length]];
        if (v !== rec.prediction) {
          r.note =
            'Trace the fitted rule, including its shortcut. Predict what this model actually returns.';
          return;
        }
        r.stamps.push(rec.score);
        r.note = rec.example + ' · ' + rec.rule + ' → ' + v + ' · label ' + rec.gold + '.';
        if (r.stamps.length === indices.length) {
          r.step++;
          if (r.step === 4)
            finish(
              r,
              'The contrasting D2 ribbon repairs both the rainy false hold and the missed dry storm.',
            );
          else r.note = 'K1 scored 1, 0, 0, 1. Add D2 and test the two failure cases.';
        }
      }
    } else if (id === 'tunnel') {
      if (
        a === 'fly' &&
        [0, 2].includes(r.step) &&
        ['K0', 'K1'].includes(v) &&
        !r.seen.includes(v)
      ) {
        const batch = r.step === 0 ? 'A' : 'full',
          scores = L.devRun(v, batch).map((t) => t.score);
        r.seen.push(v);
        r.ledger[v] += scores.length;
        r.receipts.push({ id: v, batch, scores });
        if (r.seen.length === 2) {
          r.seen = [];
          r.step++;
        }
      }
      if (r.step === 1 && k === 'promote') {
        r.step = 2;
        r.note = 'Full validation remeasures all four gates under the same metric.';
      } else if (k === 'crown')
        r.note = 'The other two development reports have not been measured for this comparison.';
      if (r.step === 3 && k === 'tie')
        finish(
          r,
          'K1 won the short tunnel but tied over all four reports. Six measured task calls went to each kite.',
        );
      if (k === 'wins') r.note = 'Count all four flags on both full-course rows.';
    } else if (id === 'workshop') {
      const op = L.itinerary('joint')[r.lab.activities.length];
      if (!op) {
        if (a === 'select') {
          try {
            L.lock(r.lab, v);
            finish(r, 'K2 earned 4/4. The search spent 16 task calls and two proposal calls.');
          } catch {
            r.note = 'Select the best measured full-development candidate.';
          }
        }
        return;
      }
      if (op[0] === 'run') {
        if (a === 'run') {
          if (v !== op[2]) {
            r.note = 'Match the batch on the trial card.';
            return;
          }
          L.advance(r.lab, op);
          r.note = 'Recorded ' + v + ' on ' + op[1] + '.';
        }
        return;
      }
      if (a === 'spar' && ['seed', 'storm'].includes(v)) r.spar = v;
      if (a === 'tie' && ['D1', 'D2'].includes(v))
        r.demo = r.demo.includes(v) ? r.demo.filter((s) => s !== v) : [...r.demo, v];
      if (k === 'propose') {
        if (recipe(r.spar, r.demo) !== op[1]) {
          r.note = 'K1 takes the seed and D1. K2 takes the seed and both examples.';
          return;
        }
        L.advance(r.lab, op);
        r.note = 'The proposal is on its way to the tunnel.';
      }
    } else if (r.step < 2 && a === 'parent') {
      const desired = r.step === 0 ? 'K1' : 'K0';
      if (v === desired) {
        r.keepers.push(v);
        r.step++;
        r.note = 'Saved ' + v + ' for this report.';
      } else r.note = 'Choose a kite whose flag is green for this specific report.';
    } else if (r.step === 2) {
      if (a === 'read' && ['v2', 'v3'].includes(v) && !r.read.includes(v)) r.read.push(v);
      if (a === 'clause' && r.rules.length < 2 && ['storm', 'rain', 'gust'].includes(v))
        r.rules.push(v);
      if (k === 'undo') r.rules.pop();
      if (k === 'mutate') {
        if (r.read.length !== 2 || r.rules.join() !== 'storm,gust') {
          r.note = 'Read both failed traces. Check storm first, then the gust threshold.';
          return;
        }
        r.receipts = [{ scores: L.devRun('K3').map((t) => t.score) }];
        finish(r, 'The storm-first revision earns four matches, including both earlier failures.');
      }
    }
  }
  return { fresh, show, act, btn, row, facts, flags, weather, names };
})();
