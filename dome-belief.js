/* A two-state, one-observation teaching model. All displayed probabilities and utilities are exact fractions. */
const DomeBelief = (() => {
  const states = ['Moon', 'Star'],
    sounds = ['high', 'low'];
  const clear = { id: 'clear', high: [80, 20] },
    fog = { id: 'fog', high: [55, 45] },
    payoffs = [
      [10, -8],
      [-8, 10],
    ];
  function fraction(n, d = 1) {
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d === 0)
      throw Error('Invalid fraction');
    if (d < 0) return fraction(-n, -d);
    let a = Math.abs(n),
      b = d;
    while (b) {
      const rem = a % b;
      a = b;
      b = rem;
    }
    return [n / a, d / a];
  }
  const plus = (a, b) => fraction(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
  const minus = (a, b) => plus(a, [-b[0], b[1]]);
  const compare = (a, b) => Math.sign(a[0] * b[1] - b[0] * a[1]);
  const show = (f) => (f[1] === 1 ? String(f[0]) : f.join('/'));
  function evidence(prior, lens, sound) {
    if (!sounds.includes(sound)) throw Error('Unknown sound');
    const ph = sound === 'high' ? lens.high : lens.high.map((v) => 100 - v);
    const mass = [prior[0] * ph[0], (prior[1] - prior[0]) * ph[1]],
      sum = mass[0] + mass[1];
    return {
      mass,
      probability: fraction(sum, prior[1] * 100),
      moon: sum ? fraction(mass[0], sum) : null,
    };
  }
  function value(prior, action, rewards = payoffs) {
    const [m, s] = rewards[states.indexOf(action)];
    return fraction(prior[0] * m + (prior[1] - prior[0]) * s, prior[1]);
  }
  function best(prior, rewards = payoffs) {
    const values = states.map((k) => value(prior, k, rewards)),
      order = compare(...values);
    return {
      actions: order === 0 ? [...states] : [states[order > 0 ? 0 : 1]],
      value: values[order >= 0 ? 0 : 1],
    };
  }
  function plan(prior, lens, branches, cost = [0, 1], rewards = payoffs) {
    let sum = 0;
    const notes = {};
    for (const sound of sounds) {
      const action = branches[sound],
        e = evidence(prior, lens, sound);
      if (!states.includes(action)) throw Error('Missing action for ' + sound);
      const row = rewards[states.indexOf(action)];
      sum += e.mass[0] * row[0] + e.mass[1] * row[1];
      notes[sound] = { ...e, action, utility: e.moon ? value(e.moon, action, rewards) : null };
    }
    const gross = fraction(sum, prior[1] * 100),
      now = best(prior, rewards);
    return { notes, now, gross, net: minus(gross, cost), gainBeforeCost: minus(gross, now.value) };
  }
  function optimalObservation(prior, lens, cost, rewards = payoffs) {
    const branches = {};
    for (const sound of sounds) {
      const e = evidence(prior, lens, sound);
      branches[sound] = e.moon ? best(e.moon, rewards).actions[0] : states[0];
    }
    const score = plan(prior, lens, branches, cost, rewards);
    return { ...score, branches, voi: score.gainBeforeCost };
  }
  function read(belief, observation, lenses) {
    const old = belief.samples.find((x) => x.sample === observation.sample);
    if (old) {
      if (old.sound !== observation.sound || old.calibration !== observation.calibration)
        throw Error('Conflicting evidence for one exposure');
      return belief;
    }
    if (!observation.sample || !lenses[observation.calibration])
      throw Error('Unknown observation provenance');
    const e = evidence(belief.moon, lenses[observation.calibration], observation.sound);
    if (!e.moon) throw Error('Observation has zero probability under this model');
    return {
      moon: e.moon,
      samples: [
        ...belief.samples,
        {
          sample: observation.sample,
          sound: observation.sound,
          calibration: observation.calibration,
        },
      ],
    };
  }
  return {
    states,
    sounds,
    clear,
    fog,
    payoffs,
    fraction,
    plus,
    minus,
    compare,
    show,
    evidence,
    value,
    best,
    plan,
    optimalObservation,
    read,
  };
})();
if (typeof module !== 'undefined') module.exports = DomeBelief;
