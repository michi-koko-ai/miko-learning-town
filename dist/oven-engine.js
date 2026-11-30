const OvenEngine = (() => {
  const flavors = ['Mint', 'Pear', 'Plum'];
  const greedy = [
    { draft: [0, 1, 2], target: [0, 2, 2, 1] },
    { draft: [2, 0], target: [2, 0, 1] },
  ];
  const sampling = [
    {
      p: [
        [3, 5, 2],
        [5, 3, 2],
      ],
      q: [
        [5, 3, 2],
        [2, 4, 4],
      ],
      draft: [0, 1],
      dice: [0.8, 0.12],
      replacement: 0.7,
      bonus: [3, 4, 3],
      bonusDie: 0.42,
    },
    {
      p: [
        [5, 4, 1],
        [1, 6, 3],
      ],
      q: [
        [4, 4, 2],
        [3, 4, 3],
      ],
      draft: [0, 1],
      dice: [0.9, 0.65],
      replacement: 0.5,
      bonus: [2, 3, 5],
      bonusDie: 0.71,
    },
    {
      p: [
        [5, 4, 1],
        [4, 4, 2],
      ],
      q: [
        [4, 4, 2],
        [2, 3, 5],
      ],
      draft: [0, 2],
      dice: [0.1, 0.87],
      replacement: 0.8,
      bonus: [2, 4, 4],
      bonusDie: 0.35,
    },
  ];
  const shifts = [
    {
      name: 'Quiet morning',
      plain: 6,
      draftCost: 1,
      verifyCost: 7,
      matched: [true, true, true, true, true, true, true, true, true],
    },
    {
      name: 'Busy evening',
      plain: 4,
      draftCost: 2,
      verifyCost: 7,
      matched: [false, false, true, false, false, false, true, false, false],
    },
  ];
  function accept(p, q, x, u) {
    return q[x] > 0 && u < Math.min(1, p[x] / q[x]);
  }
  function residual(p, q) {
    return p.map((v, i) => Math.max(0, v - q[i]));
  }
  function draw(weights, u) {
    const total = weights.reduce((a, b) => a + b, 0);
    if (!total || u < 0 || u >= 1) return null;
    let cumulative = 0;
    for (let i = 0; i < weights.length; i++) {
      cumulative += weights[i];
      if (u * total < cumulative) return i;
    }
    return null;
  }
  function clock(shift, depth) {
    let at = 0,
      time = 0;
    const blocks = [];
    while (at < shift.matched.length) {
      const remaining = shift.matched.length - at;
      if (!depth) {
        time += shift.plain;
        blocks.push({ drafted: 0, emitted: 1, cost: shift.plain });
        at++;
        continue;
      }
      const drafts = Math.min(depth, remaining);
      let good = 0;
      while (good < drafts && shift.matched[at + good]) good++;
      const emitted = Math.min(remaining, good + 1),
        cost = shift.verifyCost + shift.draftCost * drafts;
      blocks.push({ drafted: drafts, emitted, cost });
      at += emitted;
      time += cost;
    }
    return { time, blocks };
  }
  function start(id) {
    return {
      id,
      round: 0,
      pos: 0,
      phase: 'check',
      served: [],
      weights: [0, 0, 0],
      logs: {},
      msg: '',
      won: false,
    };
  }
  function next(s, msg) {
    s.served = [];
    s.pos = 0;
    s.phase = 'check';
    s.weights = [0, 0, 0];
    s.logs = {};
    s.round++;
    if (s.round === (s.id === 'sample' ? sampling.length : 2)) s.won = true;
    s.msg = msg;
  }
  function act(s, a, v = '') {
    if (s.won) return;
    if (s.id === 'clock') {
      const sh = shifts[s.round],
        d = Number(v);
      if (![0, 2, 3].includes(d)) return;
      if (a === 'time') {
        s.logs[d] = clock(sh, d);
        s.msg = 'Timed ' + (d ? 'depth ' + d : 'plain') + ' for all nine tokens.';
      }
      if (a === 'choose') {
        if (Object.keys(s.logs).length < 3) {
          s.msg = 'Run all three configurations on this shift before choosing.';
          return;
        }
        const best = Math.min(...Object.values(s.logs).map((r) => r.time));
        if (s.logs[d].time !== best) {
          s.msg = 'Compare total ticks for the same nine output tokens.';
          return;
        }
        next(s, 'Correct configuration for ' + sh.name + ': ' + best + ' ticks.');
      }
      return;
    }
    const stochastic = s.id === 'sample',
      c = (stochastic ? sampling : greedy)[s.round],
      i = s.pos,
      x = c.draft[i];
    if (s.phase === 'check') {
      if (!['keep', 'reject'].includes(a)) return;
      const ok = stochastic ? accept(c.p[i], c.q[i], x, c.dice[i]) : x === c.target[i];
      if ((a === 'keep') !== ok) {
        s.msg = stochastic
          ? 'Compare the acceptance die with min(1, target weight / draft weight) for the proposed flavor.'
          : 'Compare this draft bun with the target’s top flavor at this exact prefix.';
        return;
      }
      if (ok) {
        s.served.push(x);
        s.pos++;
        s.msg = 'Kept ' + flavors[x] + '.';
        if (s.pos === c.draft.length) {
          s.phase = 'bonus';
          s.msg += ' All proposals passed. Take the target’s bonus bun.';
        }
      } else {
        s.phase = stochastic ? 'weights' : 'replace';
        s.msg = 'The draft suffix is retired. Prepare one replacement for this position.';
      }
      return;
    }
    if (s.phase === 'weights') {
      const j = Number(v);
      if ((a === 'add' || a === 'take') && Number.isInteger(j) && j >= 0 && j < 3)
        s.weights[j] = Math.max(0, Math.min(10, s.weights[j] + (a === 'add' ? 1 : -1)));
      if (a === 'jar') {
        const expected = residual(c.p[i], c.q[i]);
        if (expected.some((v, j) => s.weights[j] !== v)) {
          s.msg = 'For each flavor, put the positive part of target minus draft into the jar.';
          return;
        }
        s.phase = 'replace';
        s.msg = 'Correction jar mixed. Use its normalized weights and the replacement die.';
      }
      return;
    }
    if (!['replace', 'bonus'].includes(s.phase) || a !== 'serve') return;
    const bonus = s.phase === 'bonus';
    const expected = stochastic
      ? bonus
        ? draw(c.bonus, c.bonusDie)
        : draw(s.weights, c.replacement)
      : bonus
        ? c.target[c.draft.length]
        : c.target[i];
    if (Number(v) !== expected) {
      s.msg = stochastic
        ? 'Lay out the listed flavors in order on the unit interval. Use the bucket containing the sampled die.'
        : 'Use the target flavor for the accepted prefix.';
      return;
    }
    s.served.push(expected);
    const receipt = s.served.map((j) => flavors[j]).join(' → ');
    next(s, 'Oven receipt: ' + receipt + '.');
  }
  return { flavors, greedy, sampling, shifts, accept, residual, draw, clock, start, act };
})();
if (typeof module === 'object' && module.exports) module.exports = OvenEngine;
