const KiteDerby = (() => {
  const L = typeof module === 'undefined' ? KiteLab : require('./kite-lab.js');
  const gardens = ['Sea-cliff bells', 'Cedar headwind', 'Sunset bluff'],
    inks = ['Copper koi', 'Indigo swallows', 'Plum petals'];
  const actions = ['HOLD', 'REEF', 'LAUNCH'],
    lanes = { HOLD: -2, REEF: 0, LAUNCH: 2 };
  const parse = (s) => typeof s === 'string' && /^k1-[012][01][012]$/.test(s);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function initial(flag = 'k1-000') {
    if (!parse(flag)) throw Error('Unknown kite design');
    const [terrain, way, ink] = flag.slice(3).split('').map(Number),
      branch = way ? 'reflect' : 'joint';
    return {
      flag,
      terrain,
      branch,
      ink,
      phase: 'contract',
      pins: [],
      lab: L.initial(branch),
      batch: null,
      flight: null,
      gate: 0,
      ribbons: [],
      reading: [],
      line: 'seed',
      hearts: 3,
      misses: 0,
      stamps: [],
      wards: [],
      won: false,
      note: 'Pin the fixed metric, budget and test seal to the fox’s race card.',
    };
  }
  const nextOp = (g) => L.itinerary(g.branch)[g.lab.activities.length];
  const total = (v) => v.reduce((a, b) => a + b, 0);
  const rows = (g) =>
    g.batch.kind === 'test' ? g.lab.final : g.lab.activities[g.batch.activity].trace;
  const weather = (g) => rows(g)[g.gate];
  function setupFlight(g) {
    const r = weather(g),
      i = Number(r.example.slice(1)),
      w = ((g.terrain + i) % 3) - 1;
    g.flight = {
      x: 0,
      y: 1,
      trim: 0,
      spool: 0,
      beat: 0,
      height: (i + g.terrain) % 3,
      wind: [w, -w, 0, 0],
      trail: [[0, 1]],
      outcome: null,
    };
    g.phase = 'flight';
    g.note =
      'Read the report and the installed program. Carry its predicted action through a hoop at the ribbon’s height.';
  }
  function hurt(g, msg) {
    g.hearts = Math.max(0, g.hearts - 1);
    g.note = msg + (g.hearts ? '' : ' Koko has a new roll of washi to mend the sail.');
  }
  function project(f, trim = f.trim, spool = f.spool) {
    return [clamp(f.x + trim + f.wind[f.beat], -2, 2), clamp(f.y + spool, 0, 2)];
  }
  function beat(g) {
    const f = g.flight,
      [x, y] = project(f);
    f.x = x;
    f.y = y;
    f.trail.push([x, y]);
    f.beat++;
    if (f.beat < 4) {
      g.note = 'Wind beat ' + f.beat + ' of 4. Read the next gust before releasing the reel.';
      return;
    }
    const r = weather(g),
      cross = x === lanes[r.prediction] && y === f.height;
    if (!cross) {
      g.misses++;
      g.phase = 'miss';
      hurt(
        g,
        'The kite reached lane ' +
          x +
          ' at height ' +
          y +
          '. Its program chose ' +
          r.prediction +
          ' (lane ' +
          lanes[r.prediction] +
          ') at ribbon height ' +
          f.height +
          '.',
      );
      return;
    }
    f.outcome = r.score;
    g.phase = 'receipt';
    g.note =
      'Pennant caught. The model chose ' +
      r.prediction +
      ' using ' +
      r.rule +
      '. The fixed weather label is ' +
      r.gold +
      '. Stamp the model’s result.';
  }
  function afterBatch(g) {
    if (g.batch.kind === 'test') {
      g.wards.push('Championship moon');
      g.won = true;
      g.phase = 'reward';
      g.note =
        'The kitsune bows. Your champion’s prompt, three final weather receipts and complete cost ledger are ready.';
      return;
    }
    const a = g.lab.activities[g.batch.activity];
    if (a.candidate === 'K1' && a.batch === 'A') {
      g.phase = 'promotion';
      g.note = 'Two green flags in the short tunnel. Decide what the evidence buys.';
      return;
    }
    if (a.candidate === 'K1' && a.batch === 'full') {
      g.phase = 'compare';
      g.note = 'Count the full-development flags for K0 and K1.';
      return;
    }
    if (!nextOp(g)) {
      g.phase = 'select';
      g.note = 'Use the full-development receipts to choose a single champion.';
      return;
    }
    prepare(g);
  }
  function prepare(g) {
    const op = nextOp(g);
    g.phase = op[0] === 'run' ? 'launch' : 'craft';
    g.ribbons = [];
    g.reading = [];
    g.line = 'seed';
    g.note =
      g.phase === 'launch'
        ? 'Choose the next course on the trial card.'
        : 'Fit the kite that will take the next trial.';
  }
  function apply(g, k) {
    if (typeof k !== 'string' || g.won) return;
    if (!g.hearts) {
      if (k === 'mend') {
        g.hearts = 3;
        g.note = 'Koko mends the sail. The call ledger and the weather stay fixed.';
      }
      return;
    }
    const [a, v] = k.split(':');
    if (g.phase === 'contract') {
      if (a === 'pin' && ['metric', 'budget', 'test'].includes(v) && !g.pins.includes(v)) {
        g.pins.push(v);
        g.note = 'Race card sealed · ' + g.pins.length + ' of 3 pins.';
      }
      if (k === 'seal') {
        if (g.pins.length === 3) prepare(g);
        else hurt(g, 'The race needs its metric, call budget and a closed test course.');
      }
      return;
    }
    if (g.phase === 'craft') {
      const op = nextOp(g),
        who = op[1];
      if (a === 'tie' && ['D1', 'D2'].includes(v)) {
        g.ribbons = g.ribbons.includes(v) ? g.ribbons.filter((s) => s !== v) : [...g.ribbons, v];
        return;
      }
      if (a === 'read' && who === 'K3' && ['v2', 'v3'].includes(v)) {
        if (!g.reading.includes(v)) g.reading.push(v);
        const r = g.lab.activities
          .find((x) => x.candidate === 'K1' && x.batch === 'full')
          .trace.find((t) => t.example === v);
        g.note = v + ' · ' + r.rule + ' produced ' + r.prediction + '; label ' + r.gold + '.';
        return;
      }
      if (a === 'line' && ['seed', 'rain', 'storm'].includes(v)) {
        g.line = v;
        return;
      }
      if (k === 'craft') {
        const expected = L.artifact(who),
          demos = g.ribbons.slice().sort();
        if (
          demos.join() !== expected.demos.join() ||
          g.line !== (who === 'K3' ? 'storm' : 'seed') ||
          (who === 'K3' && g.reading.length !== 2)
        ) {
          hurt(
            g,
            who === 'K1'
              ? 'Try the seed instruction and the single wet-storm ribbon D1.'
              : who === 'K2'
                ? 'Keep the seed spar and fit the two contrasting ribbons.'
                : 'Read both failed traces, clear the demo ribbons and put the storm check first.',
          );
          return;
        }
        L.advance(g.lab, op);
        prepare(g);
      }
      return;
    }
    if (g.phase === 'launch' && a === 'launch') {
      const op = nextOp(g);
      if (v !== op[2]) {
        hurt(
          g,
          'Read the trial card. Run the prescribed development slice before using its results.',
        );
        return;
      }
      L.advance(g.lab, op);
      g.batch = {
        kind: 'dev',
        activity: g.lab.activities.length - 1,
        candidate: op[1],
        name: op[2],
      };
      g.gate = 0;
      setupFlight(g);
      return;
    }
    if (g.phase === 'flight') {
      if (a === 'aim' && Object.hasOwn(lanes, v)) {
        g.flight.trim = clamp(lanes[v] - g.flight.x - g.flight.wind[g.flight.beat], -1, 1);
        return;
      }
      if ((a === 'trim' || a === 'spool') && ['-1', '0', '1'].includes(v)) {
        g.flight[a] = Number(v);
        return;
      }
      if (k === 'beat') beat(g);
      return;
    }
    if (g.phase === 'miss') {
      if (k === 'rewind') setupFlight(g);
      return;
    }
    if (g.phase === 'receipt' && a === 'stamp') {
      const r = weather(g);
      if (v !== (r.score ? 'match' : 'miss')) {
        hurt(
          g,
          'Compare the predicted action with the fixed gold label. Catching the hoop is a separate pilot result.',
        );
        return;
      }
      g.stamps.push({
        candidate: r.candidate,
        course: g.batch.name,
        example: r.example,
        rule: r.rule,
        prediction: r.prediction,
        gold: r.gold,
        score: r.score,
        height: g.flight.height,
        trail: g.flight.trail.map((p) => [...p]),
      });
      if (g.gate + 1 < rows(g).length) {
        g.gate++;
        setupFlight(g);
      } else afterBatch(g);
      return;
    }
    if (g.phase === 'promotion') {
      if (k === 'promote') prepare(g);
      else if (k === 'crown')
        hurt(
          g,
          'Two reports can buy a full trial. The other development weather is still unmeasured for this kite.',
        );
      return;
    }
    if (g.phase === 'compare' && a === 'compare') {
      const a0 = total(g.lab.fullScores.K0),
        a1 = total(g.lab.fullScores.K1),
        ans = a0 === a1 ? 'tie' : a0 > a1 ? 'K0' : 'K1';
      if (v !== ans) {
        hurt(g, 'K0 and K1 each earned two of four. Inspect which individual flags changed.');
        return;
      }
      g.wards.push('Tunnel moon');
      prepare(g);
      return;
    }
    if (g.phase === 'select' && a === 'lock') {
      try {
        L.lock(g.lab, v);
      } catch {
        hurt(g, 'Compare candidates whose full-development flights are on the ledger.');
        return;
      }
      g.wards.push('Tuning moon');
      g.phase = 'test';
      g.note = 'Champion locked. Only its three championship reports can now be opened.';
      return;
    }
    if (g.phase === 'test' && k === 'final') {
      L.flyFinal(g.lab);
      g.batch = { kind: 'test', candidate: g.lab.selected, name: 'test' };
      g.gate = 0;
      setupFlight(g);
    }
  }
  function replay(flag, commands) {
    if (
      !Array.isArray(commands) ||
      commands.length > 16000 ||
      commands.some((x) => typeof x !== 'string' || x.length > 32)
    )
      throw Error('Invalid kite replay');
    const g = initial(flag);
    for (const k of commands) apply(g, k);
    return g;
  }
  function receipt(g, log) {
    return {
      version: 1,
      design: g.flag,
      commands: [...log],
      branch: g.branch,
      selected: g.lab.selected,
      modelCounts: { ...g.lab.counts },
      pilotMisses: g.misses,
      wards: [...g.wards],
      gates: g.stamps,
      won: g.won,
    };
  }
  return {
    gardens,
    inks,
    actions,
    lanes,
    parse,
    initial,
    nextOp,
    weather,
    project,
    apply,
    replay,
    receipt,
  };
})();
if (typeof module !== 'undefined') module.exports = KiteDerby;
