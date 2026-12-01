const FlightEngine = (function () {
  const directions = [-1, 0, 1],
    letters = ['L', 'S', 'R'],
    names = ['Left', 'Straight', 'Right'],
    label = (a) => letters[a + 1],
    expert = (x) => -x || 0,
    defaultPolicy = [0, 0, 0],
    trainedPolicy = [1, 0, -1];
  const calm = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    collect = [
      [1, 0, 0, 0],
      [-1, 0, 0, 0],
    ],
    test = [
      [0, 1, 0, 0],
      [0, -1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, -1, 0],
    ],
    fresh = [
      [1, -1, 0, 0],
      [-1, 1, 0, 0],
      [0, 1, 0, -1],
      [0, -1, 1, 0],
    ];
  function advance(x, a, g) {
    if (![x, a, g].every((n) => directions.includes(n))) throw Error('Use one of the three lanes.');
    return x + a + g;
  }
  function simulate(gusts, policy, actions = null, until = gusts.length) {
    let x = 0;
    const rows = [];
    for (let t = 0; t < Math.min(until, gusts.length); t++) {
      const action = actions ? actions[t] : policy[x + 1],
        next = advance(x, action, gusts[t]);
      rows.push({ t, x, action, gust: gusts[t], next, teacher: expert(x) });
      x = next;
      if (Math.abs(x) > 1) break;
    }
    const crash = Math.abs(x) > 1,
      finished = crash || rows.length === gusts.length;
    return { rows, x, crash, finished, success: finished && !crash && x === 0 };
  }
  function fit(rows) {
    const counts = directions.map(() => [0, 0, 0]);
    for (const r of rows) {
      if (!directions.includes(r.x) || !directions.includes(r.target)) throw Error('Invalid label');
      counts[r.x + 1][r.target + 1]++;
    }
    const policy = counts.map((c) =>
      [0, -1, 1].reduce((winner, a) => (c[a + 1] > c[winner + 1] ? a : winner), 0),
    );
    return { counts, policy };
  }
  const demos = calm.flatMap((g) =>
    simulate(g, trainedPolicy).rows.map((r) => ({ x: r.x, target: r.action })),
  );
  function tapes(teacherFlies) {
    return collect.map((g) => simulate(g, teacherFlies ? trainedPolicy : defaultPolicy));
  }
  function aggregate(columns) {
    const examples = demos.slice();
    tapes(false).forEach((t, i) => {
      for (const r of t.rows)
        examples.push({ x: r.x, target: columns[i] === 'teacher' ? r.teacher : r.action });
    });
    return { ...fit(examples), examples: examples.length };
  }
  function evaluate(routes, policy) {
    const flights = routes.map((g) => simulate(g, policy));
    return {
      flights,
      landed: flights.filter((f) => f.success).length,
      hits: flights.filter((f) => f.crash).length,
    };
  }
  function softmax(z, t) {
    if (!(t > 0)) throw Error('Temperature must be positive');
    const highest = Math.max(...z),
      v = z.map((x) => Math.exp((x - highest) / t)),
      sum = v.reduce((a, b) => a + b, 0);
    return v.map((x) => x / sum);
  }
  const hard = [1, 0, 0],
    models = [
      [0.6, 0.2, 0.2],
      [0.5, 0.31, 0.19],
    ],
    ce = (p, q) => -p.reduce((s, x, i) => s + (x === 0 ? 0 : x * Math.log(q[i])), 0);
  function trainGlow(target, iterations) {
    let z = [0, 0, 0];
    const curve = [],
      t = 2;
    for (let j = 0; j <= iterations; j++) {
      const q = softmax(z, t);
      curve.push(ce(target, q));
      if (j === iterations) return { z, q, curve };
      z = z.map((v, i) => v - (1.5 * (q[i] - target[i])) / t);
    }
  }
  const leaves = [
    { path: 'LS', mass: 55 },
    { path: 'LR', mass: 30 },
    { path: 'SL', mass: 15 },
  ];
  function weave(kept, prefix = '') {
    const chosen = leaves.filter((v) => kept.includes(v.path)),
      matching = chosen.filter((v) => v.path.startsWith(prefix)),
      mass = matching.reduce((s, v) => s + v.mass, 0),
      next = letters.map((a) =>
        matching.filter((v) => v.path[prefix.length] === a).reduce((s, v) => s + v.mass, 0),
      );
    return {
      mass,
      next,
      probs: next.map((v) => (mass ? v / mass : 0)),
      coverage: chosen.reduce((s, v) => s + v.mass, 0),
    };
  }
  const events = {
    goal: { role: 'user', text: 'Bring the blue glow-key to its dock.' },
    scan: { role: 'agent', text: 'scan(blue key)' },
    east: { role: 'tool', text: 'Dock locator reports east.' },
    west: { role: 'agent', text: 'fly(west)' },
    miss: { role: 'tool', text: 'Arrival failed at the empty hedge.' },
    fly: { role: 'agent', text: 'fly(east)' },
    land: { role: 'tool', text: 'East dock confirms arrival.' },
    finish: { role: 'agent', text: 'finish(delivered)' },
  };
  const traces = {
    gap: ['goal', 'scan', 'fly', 'land', 'finish'],
    messy: ['goal', 'scan', 'east', 'west', 'miss', 'fly', 'land', 'finish'],
    clean: ['goal', 'scan', 'east', 'fly', 'land', 'finish'],
  };
  function inspect(keys, mask = []) {
    let pending = '',
      known = false,
      arrived = false,
      finished = false;
    const issues = [],
      targets = [];
    for (const k of keys) {
      const e = events[k];
      if (!e) throw Error('Unknown trace card');
      if (e.role === 'agent' && !mask.includes(k)) targets.push(k);
      if (e.role === 'agent' && pending)
        issues.push('Missing ' + pending + ' observation before ' + k);
      if (k === 'scan') pending = 'east';
      if (k === 'west' || k === 'fly') {
        if (!known) issues.push('No dock evidence for ' + k);
        pending = k === 'fly' ? 'land' : 'miss';
      }
      if (e.role === 'tool') {
        if (k !== pending) issues.push('Unexpected ' + k + ' observation');
        else {
          known = known || k === 'east';
          if (k === 'land') arrived = true;
          pending = '';
        }
      }
      if (k === 'finish') {
        finished = arrived && !pending;
        if (!finished) issues.push('Finish without an observed arrival');
      }
    }
    return {
      issues,
      targets,
      finished,
      trainable: finished && !issues.length && !targets.includes('west'),
      tokenMask: keys.map((k) => (events[k].role === 'agent' && !mask.includes(k) ? 1 : 0)),
    };
  }
  // The dock registry is the environment. Only scan exposes its answer to the controller.
  function delivery(dock, controller) {
    if (!['east', 'west'].includes(dock) || !['lookup', 'memorize'].includes(controller))
      throw Error('Unknown delivery fixture');
    const world = { registry: { blue: dock }, position: 'loft', delivered: false },
      records = [];
    const observation = { dock: world.registry.blue };
    records.push({ call: 'scan', args: { key: 'blue' }, observation });
    const to = controller === 'lookup' ? observation.dock : 'east';
    world.position = to;
    const arrival = { arrived: world.position === world.registry.blue, at: world.position };
    records.push({ call: 'fly', args: { to }, observation: arrival });
    if (arrival.arrived) {
      world.delivered = true;
      records.push({
        call: 'finish',
        args: { status: 'delivered' },
        observation: { delivered: true },
      });
    }
    return { dock, controller, records, world };
  }
  function replayCorrection() {
    const run = delivery('east', 'lookup'),
      keys = ['goal'];
    for (const step of run.records) {
      if (step.call === 'scan') keys.push('scan', step.observation.dock);
      if (step.call === 'fly')
        keys.push(
          step.args.to === 'east' ? 'fly' : 'west',
          step.observation.arrived ? 'land' : 'miss',
        );
      if (step.call === 'finish') keys.push('finish');
    }
    return keys;
  }
  function raceCode(gusts, policy) {
    if (
      gusts.length !== 6 ||
      policy.length !== 3 ||
      ![...gusts, ...policy].every((x) => directions.includes(x))
    )
      throw Error('Race needs six gusts and three valid moves');
    return 'v1-' + [...gusts, ...policy].map((v) => v + 1).join('');
  }
  function readCode(code) {
    if (typeof code !== 'string' || !/^v1-[012]{9}$/.test(code))
      throw Error('Incomplete race invitation');
    const ns = Array.from(code.slice(3), (c) => Number(c) - 1);
    return { gusts: ns.slice(0, 6), policy: ns.slice(6) };
  }
  function ledger(g, p, a) {
    const r = simulate(g, p, a, a.length);
    return {
      format: 'firefly-flight-v1',
      course: raceCode(g, p),
      moves: a.slice(0, r.rows.length),
      player: r,
      ghost: simulate(g, p),
      instructor: simulate(g, trainedPolicy),
    };
  }
  return {
    directions,
    letters,
    names,
    label,
    expert,
    defaultPolicy,
    trainedPolicy,
    calm,
    collect,
    test,
    fresh,
    advance,
    simulate,
    fit,
    demos,
    tapes,
    aggregate,
    evaluate,
    softmax,
    hard,
    models,
    ce,
    trainGlow,
    leaves,
    weave,
    events,
    traces,
    inspect,
    delivery,
    replayCorrection,
    raceCode,
    readCode,
    ledger,
  };
})();
if (typeof module === 'object' && module.exports) module.exports = FlightEngine;
