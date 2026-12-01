const DomeDuel = (() => {
  const B = typeof DomeBelief === 'undefined' ? require('./dome-belief') : DomeBelief;
  const names = ['high', 'low', 'bypass'],
    inks = ['Rose Quartz', 'Amber', 'Violet'],
    prior = [3, 5],
    cost = [1, 1],
    lenses = { clear: B.clear, fog: B.fog };
  const flagFor = (layout, tape, ink) => 'b1-' + layout + tape + ink;
  const parse = (f) =>
    typeof f === 'string' && /^b1-[0-2][01][0-2]$/.test(f) ? [...f.slice(3)].map(Number) : null;
  function geometry(g, branch) {
    const i = names.indexOf(branch),
      x = 3 + ((g.layout + i) % 3),
      y = (g.layout + i) % 2 ? 4 : 2,
      slash = y === 4 ? '/' : '\\';
    return {
      start: [0, y],
      fixed: [
        { x: 1, y, face: slash },
        { x: 1, y: 3, face: slash },
      ],
      mirrors: [
        { x, y: 3 },
        { x, y: 1 },
        { x, y: 5 },
      ],
      goals: { '8,1': 'Moon', '8,5': 'Star' },
    };
  }
  function trace(g, branch) {
    const board = geometry(g, branch),
      faces = new Map(board.fixed.map((m) => [m.x + ',' + m.y, m.face]));
    board.mirrors.forEach((m, i) => faces.set(m.x + ',' + m.y, g.mirrors[branch][i]));
    const path = [],
      seen = new Set();
    let [x, y] = board.start,
      dx = 1,
      dy = 0;
    while (x >= 0 && x < 9 && y >= 0 && y < 7) {
      const pos = x + ',' + y,
        key = pos + ',' + dx + ',' + dy;
      if (seen.has(key)) return { path, end: 'loop', action: null };
      seen.add(key);
      path.push([x, y]);
      if (board.goals[pos]) return { path, end: 'gear', action: board.goals[pos] };
      const face = faces.get(pos);
      if (face === '/') [dx, dy] = [-dy, -dx];
      else if (face === '\\') [dx, dy] = [dy, dx];
      x += dx;
      y += dy;
    }
    return { path, end: 'edge', action: null };
  }
  function initial(flag) {
    const s = parse(flag);
    if (!s) throw Error('Unknown star chart');
    return {
      flag,
      layout: s[0],
      tape: s[1],
      ink: s[2],
      phase: 'clear',
      hearts: 3,
      mode: 'listen',
      branch: 'high',
      mirrors: Object.fromEntries(
        names.map((k, i) => [k, [0, 1, 2].map((j) => ((s[0] + i + j) % 2 ? '/' : '\\'))]),
      ),
      beam: null,
      clearPlan: null,
      fogPlan: null,
      first: null,
      belief: { moon: [...prior], samples: [] },
      carousel: [],
      selected: 0,
      sorted: [],
      wards: [],
      events: [],
      outcomes: [],
      won: false,
      trial: '',
      note: 'The owl covers the sky. Wire a policy for both bell readings before opening an exposure.',
    };
  }
  const record = (g, action, info = {}) => g.events.push({ action, ...info });
  const harm = (g, message) => {
    g.hearts = Math.max(0, g.hearts - 1);
    g.note = message + (g.hearts ? '' : ' Recharge at the moonmilk flask.');
  };
  function receiptFor(g) {
    return {
      delivery: 'dispatch-11',
      sample: 'obs-17',
      calibration: 'clear',
      sound: g.tape ? 'low' : 'high',
    };
  }
  function candidate(g, lens) {
    if (g.mode === 'bypass') {
      const trial = trace(g, 'bypass');
      return trial.action
        ? {
            mode: 'bypass',
            action: trial.action,
            net: B.value(prior, trial.action),
            traces: { bypass: trial.path },
          }
        : null;
    }
    const high = trace(g, 'high'),
      low = trace(g, 'low');
    if (!high.action || !low.action) return null;
    const branches = { high: high.action, low: low.action },
      score = B.plan(prior, lens, branches, cost);
    return {
      mode: 'listen',
      branches,
      gross: score.gross,
      net: score.net,
      traces: { high: high.path, low: low.path },
    };
  }
  function startBeam(g, plan, branch) {
    g.branch = branch;
    g.beam = {
      path: plan.traces[branch],
      step: 0,
      branch,
      action: branch === 'bypass' ? plan.action : plan.branches[branch],
    };
    g.phase = 'beam';
    g.trial = '';
  }
  function expose(g) {
    g.first = receiptFor(g);
    g.phase = 'focus';
    g.branch = g.first.sound;
    g.note =
      'Plan sealed. The bell rang ' + g.first.sound + '. Set the Moon fraction on the focus ring.';
  }
  function finishBeam(g) {
    const b = g.beam,
      isClear = b.branch !== 'bypass';
    g.beam = null;
    // Recorded teaching nights illustrate both lucky and unlucky outcomes. Scoring uses the full model.
    const hidden = isClear ? 'Star' : g.tape ? 'Moon' : 'Star',
      realized = (hidden === b.action ? 10 : -8) - (isClear ? 1 : 0);
    g.outcomes.push({
      night: isClear ? 'clear' : 'fog',
      hidden,
      action: b.action,
      realized,
      sample: isClear ? g.first.sample : null,
    });
    record(g, 'lit gear', { branch: b.branch, gear: b.action, hidden, realized });
    if (!isClear) {
      g.won = true;
      g.phase = 'won';
      g.wards.push('Fog Bypass');
      g.note =
        'The dome opens. Your sky chart records the policy, both paths and the evidence you actually used.';
      return;
    }
    g.wards.push('Twin Beam');
    g.phase = 'echo';
    const first = g.first,
      events = [
        { ...first, delivery: 'dispatch-12' },
        { delivery: 'dispatch-13', sample: null, calibration: 'clear', sound: 'timeout' },
        { ...first, sample: 'obs-18', delivery: 'dispatch-14' },
      ];
    g.carousel = [...events.slice(g.layout), ...events.slice(0, g.layout)];
    g.selected = 0;
    g.note =
      'First shield down. Audit the owl’s training carousel for the same fixed fault. Matching new readings are separate exposures only when the fixture records a new independent sample.';
  }
  function apply(g, cmd) {
    if (g.won || typeof cmd !== 'string') return;
    if (!g.hearts) {
      if (cmd === 'milk') {
        g.hearts = 3;
        g.note = 'Koko pours moonmilk. Your mirror settings and receipts are safe.';
      }
      return;
    }
    if (g.beam) {
      if (cmd !== 'step') return;
      if (++g.beam.step >= g.beam.path.length - 1) finishBeam(g);
      return;
    }
    if (g.phase === 'focus') {
      if (!cmd.startsWith('focus:')) return;
      const next = B.read(g.belief, g.first, lenses);
      if (cmd.slice(6) !== B.show(next.moon)) {
        harm(g, 'Match the gear counts for this sound and divide by their total.');
        return;
      }
      g.belief = next;
      record(g, 'first exposure', { receipt: g.first, moon: next.moon });
      startBeam(g, g.clearPlan, g.first.sound);
      g.note = 'Focus set. Watch the selected branch travel to the gear.';
      return;
    }
    if (g.phase === 'echo') {
      const left = g.carousel.filter((o) => !g.sorted.includes(o.delivery));
      if (/^lens:[012]$/.test(cmd)) {
        const i = +cmd.slice(-1);
        if (i < left.length) g.selected = i;
        return;
      }
      if (cmd === 'left' || cmd === 'right') {
        g.selected = (g.selected + (cmd === 'left' ? left.length - 1 : 1)) % left.length;
        return;
      }
      if (!cmd.startsWith('file:')) return;
      const item = left[g.selected],
        bin = cmd.slice(5);
      const expected =
        item.sound === 'timeout'
          ? 'error'
          : g.belief.samples.some((v) => v.sample === item.sample)
            ? 'repeat'
            : 'fresh';
      if (bin !== expected) {
        let hint =
          'Inspect the underlying exposure ID and the result. The delivery ID identifies a message.';
        if (expected === 'repeat' && bin === 'fresh') {
          const doubled = B.evidence(g.belief.moon, B.clear, item.sound).moon;
          hint =
            'Counting the same exposure twice would display ' +
            B.show(doubled) +
            '. The current belief remains ' +
            B.show(g.belief.moon) +
            '.';
        }
        if (expected === 'error')
          hint =
            'A timeout delivered no sound. The dome has no model linking that timeout to a gear fault.';
        harm(g, hint);
        return;
      }
      if (expected === 'fresh') g.belief = B.read(g.belief, item, lenses);
      g.sorted.push(item.delivery);
      record(g, 'receipt filed', { bin, receipt: item, moon: g.belief.moon });
      g.selected = 0;
      g.note = 'Receipt filed. The training ring reads ' + B.show(g.belief.moon) + '.';
      if (g.sorted.length === g.carousel.length) {
        g.phase = 'reprice';
        g.wards.push('Echo Lens');
        g.note =
          'Second shield down. Fog changes the bell calibration. Price the sealed clear policy on the new lens.';
      }
      return;
    }
    if (g.phase === 'reprice') {
      if (!cmd.startsWith('price:')) return;
      const net = B.plan(prior, B.fog, g.clearPlan.branches, cost).net;
      if (cmd.slice(6) !== B.show(net)) {
        harm(
          g,
          'In 100 fog trials this wiring matches 55 and misses 45. Deduct the bell fee after averaging.',
        );
        return;
      }
      record(g, 'fog revaluation', {
        oldNet: g.clearPlan.net,
        newNet: net,
        actNow: B.best(prior).value,
      });
      g.phase = 'fog';
      g.branch = 'high';
      g.trial = '';
      g.note =
        'A fresh shift starts with Moon probability 3/5. Rewire or bypass the bell under the fog calibration.';
      return;
    }
    if (!['clear', 'fog'].includes(g.phase)) return;
    if (cmd.startsWith('view:')) {
      const k = cmd.slice(5);
      if (
        (g.mode === 'listen' && ['high', 'low'].includes(k)) ||
        (g.mode === 'bypass' && k === 'bypass')
      ) {
        g.branch = k;
        g.trial = '';
      }
      return;
    }
    if (cmd === 'listen' || cmd === 'bypass') {
      g.mode = cmd;
      g.branch = cmd === 'listen' ? 'high' : 'bypass';
      g.trial = '';
      return;
    }
    if (/^turn:[012]$/.test(cmd)) {
      const n = +cmd.slice(-1);
      g.mirrors[g.branch][n] = g.mirrors[g.branch][n] === '/' ? '\\' : '/';
      g.trial = '';
      return;
    }
    if (cmd === 'trace') {
      const a = trace(g, g.branch);
      g.trial = g.branch;
      g.note = a.action
        ? 'This calibration ray reaches ' + a.action + '.'
        : 'The ray escapes the plate. Turn a mirror at its bend.';
      return;
    }
    if (cmd !== 'lock') return;
    const clear = g.phase === 'clear',
      lens = clear ? B.clear : B.fog,
      p = candidate(g, lens);
    if (!p) {
      harm(g, 'A required beam misses both gears. Test each active plate before locking.');
      return;
    }
    const buy = B.optimalObservation(prior, lens, cost),
      target = B.compare(buy.net, buy.now.value) > 0 ? buy.net : buy.now.value;
    if (B.compare(p.net, target) !== 0) {
      record(g, 'policy returned', { sky: g.phase, mode: p.mode, net: p.net });
      harm(
        g,
        'That policy nets ' +
          B.show(p.net) +
          ' tokens per shift. The best available policy nets ' +
          B.show(target) +
          '. Compare the bell fee and both routes.',
      );
      return;
    }
    record(g, 'policy locked', { sky: g.phase, ...p });
    if (clear) {
      g.clearPlan = p;
      expose(g);
    } else {
      g.fogPlan = p;
      startBeam(g, p, 'bypass');
      g.note =
        'Fog bypass sealed. The next pulse takes the direct route without paying for an observation.';
    }
  }
  function replay(flag, commands) {
    if (!Array.isArray(commands) || commands.length > 12000) throw Error('Invalid telescope spool');
    const g = initial(flag);
    for (const c of commands) apply(g, c);
    return g;
  }
  function melody(g) {
    if (!g.won) throw Error('The sky chart needs three shields');
    return [
      g.first.sound === 'high' ? 5 : 0,
      g.clearPlan.branches.high === 'Moon' ? 2 : 1,
      g.clearPlan.branches.low === 'Star' ? 4 : 3,
      ...g.events
        .filter((v) => v.action === 'receipt filed')
        .map((v) => ({ fresh: 5, repeat: 2, error: 0 })[v.bin]),
      g.fogPlan.action === 'Moon' ? 3 : 1,
      2 + g.ink,
    ];
  }
  function receipt(g, commands) {
    return {
      format: 'starbell/1',
      chart: g.flag,
      commands: [...commands],
      clearPlan: g.clearPlan,
      fogPlan: g.fogPlan,
      evidence: g.events,
      outcomes: g.outcomes,
      wards: g.wards,
      complete: g.won,
    };
  }
  return {
    names,
    inks,
    prior,
    cost,
    parse,
    flagFor,
    geometry,
    trace,
    initial,
    candidate,
    apply,
    replay,
    receipt,
    melody,
  };
})();
if (typeof module !== 'undefined') module.exports = DomeDuel;
