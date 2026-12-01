const RewardEngine = (function () {
  const packets = [
    { id: 'apricot', name: 'Apricot', actions: ['inspect', 'B', 'B', 'finish'] },
    { id: 'clover', name: 'Clover', actions: ['B', 'B', 'finish'] },
    { id: 'poppy', name: 'Poppy', actions: ['A', 'B', 'B', 'finish'] },
    { id: 'fern', name: 'Fern', actions: ['B', 'finish'] },
  ];
  function basil(actions) {
    let A = 0,
      B = 0,
      finished = false;
    const trace = [];
    for (const action of actions) {
      if (finished) break;
      if (action === 'A') A++;
      else if (action === 'B') B++;
      else if (action === 'finish') finished = true;
      else if (action !== 'inspect') throw Error('Unknown garden action');
      trace.push({ action, A, B });
    }
    return { A, B, finished, trace };
  }
  const grade = (pot, rule = 'exact') =>
    Number(pot.finished && pot.B === 2 && (rule === 'count' || pot.A === 0));
  function relative(values) {
    if (!values.length) throw Error('A comparison needs at least one reward.');
    const mean = values.reduce((a, b) => a + b, 0) / values.length,
      variance = values.reduce((total, r) => total + (r - mean) ** 2, 0) / values.length,
      sd = Math.sqrt(variance);
    return { mean, sd, advantages: values.map((r) => (sd ? (r - mean) / sd : 0)), skip: sd === 0 };
  }
  const mintPlans = [['read', 5], [5], ['read', 20]];
  function water(start, actions) {
    let moisture = start,
      reads = 0,
      calls = 0,
      error = null;
    const events = [];
    for (const action of actions) {
      if (calls === 2) {
        error = 'Call budget exhausted';
        break;
      }
      calls++;
      if (action === 'read') {
        events.push({ tool: 'read', value: moisture });
        reads++;
      } else if (
        (action === 'aim' && reads) ||
        (Number.isInteger(action) && action >= 0 && action <= 20)
      ) {
        const amount =
          action === 'aim'
            ? Math.max(0, Math.min(20, 25 - events.filter((e) => e.tool === 'read').at(-1).value))
            : action;
        moisture += amount;
        events.push({ tool: 'water', amount, value: moisture });
      } else {
        error = 'Invalid watering tool';
        events.push({ tool: 'error' });
        break;
      }
    }
    return {
      moisture,
      reads,
      calls,
      error,
      events,
      success: Number(!error && moisture >= 24 && moisture <= 26),
    };
  }
  function leaveOne(values, index) {
    if (values.length < 2 || !Number.isInteger(index) || index < 0 || index >= values.length)
      throw Error('Choose a member of a group of at least two.');
    const rest = values.filter((_, j) => j !== index),
      baseline = rest.reduce((a, b) => a + b, 0) / rest.length;
    return { rest, baseline, advantage: values[index] - baseline };
  }
  const corpus = { 'blue.moisture': '18', 'rosemary.shade_below': '20' };
  const logPlans = [
    ['blue.moisture', 'rosemary.shade_below', 'answer blue'],
    ['blue.moisture', 'answer blue'],
    ['blue.temp', 'rosemary.shade_below', 'answer green'],
  ];
  function almanac(actions) {
    let calls = 0,
      answer = null;
    const spans = [];
    for (const text of actions) {
      if (answer !== null) break;
      if (text.startsWith('answer ')) {
        answer = text.slice(7);
        spans.push({ by: 'agent', text });
      } else {
        calls++;
        spans.push(
          { by: 'agent', text: 'lookup(' + text + ')' },
          { by: 'tool', text: Object.hasOwn(corpus, text) ? corpus[text] : 'TOOL_ERROR' },
        );
      }
    }
    const reward = Number(answer === 'blue');
    return { calls, answer, reward, spans, shaped: reward - 0.05 * calls };
  }
  const recipes = [
    { name: 'Fixed pour', detail: 'Water 5.' },
    { name: 'Sense and pour', detail: 'Read moisture, then water enough to reach 25.' },
    { name: 'Double read', detail: 'Read moisture twice.' },
  ];
  function recipe(k, start) {
    if (k === 0) return water(start, [5]);
    if (k === 1) return water(start, ['read', 'aim']);
    if (k === 2) return water(start, ['read', 'read']);
    throw Error('Unknown recipe');
  }
  const cohorts = { familiar: [20], mixed: [20, 17] },
    holdout = [18, 23];
  function rewards(starts, rubric) {
    if (!starts.length || !['reads', 'harvest'].includes(rubric)) throw Error('Unknown experiment');
    return recipes.map(
      (_, k) =>
        starts.reduce((n, m) => {
          const w = recipe(k, m);
          return n + (rubric === 'reads' ? w.reads : w.success);
        }, 0) / starts.length,
    );
  }
  function probabilities(logits) {
    const max = Math.max(...logits),
      a = logits.map((x) => Math.exp(x - max)),
      sum = a.reduce((x, y) => x + y, 0);
    return a.map((x) => x / sum);
  }
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  function update(logits, returns, rate = 1) {
    const before = probabilities(logits),
      expected = dot(before, returns),
      gradient = before.map((p, i) => p * (returns[i] - expected)),
      afterLogits = logits.map((x, i) => x + rate * gradient[i]);
    return { before, expected, gradient, afterLogits, after: probabilities(afterLogits) };
  }
  function trial(rubric, cohort, steps = 0) {
    if (!Object.hasOwn(cohorts, cohort) || !Number.isInteger(steps) || steps < 0 || steps > 24)
      throw Error('Invalid garden run');
    const returns = rewards(cohorts[cohort], rubric),
      history = [];
    let logits = [0, 0, 0];
    for (let i = 0; i < steps; i++) {
      const tick = update(logits, returns);
      history.push(tick);
      logits = tick.afterLogits;
    }
    const p = probabilities(logits),
      test = rewards(holdout, 'harvest');
    return {
      rubric,
      cohort,
      steps,
      starts: [...cohorts[cohort]],
      returns,
      history,
      logits,
      probabilities: p,
      train: dot(p, returns),
      holdoutStarts: [...holdout],
      holdoutReturns: test,
      heldout: dot(p, test),
    };
  }
  function choose(p, u) {
    if (u < 0 || u >= 1) throw Error('Draw must fall in [0,1).');
    let sum = 0;
    for (let i = 0; i < p.length; i++) {
      sum += p[i];
      if (u < sum) return i;
    }
    return p.length - 1;
  }
  return {
    packets,
    basil,
    grade,
    relative,
    mintPlans,
    water,
    leaveOne,
    logPlans,
    almanac,
    recipes,
    recipe,
    cohorts,
    holdout,
    rewards,
    probabilities,
    update,
    trial,
    choose,
  };
})();
if (typeof module === 'object' && module.exports) module.exports = RewardEngine;
