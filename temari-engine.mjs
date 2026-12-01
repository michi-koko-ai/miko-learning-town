// Scores are measured once. Temperature, the nucleus, draws and tool checks run for each play.
export function palette(data, clue = 'sealed', temperature = 1, topP = 1) {
  const row = data.rows[clue];
  if (
    !row ||
    !(temperature > 0 && Number.isFinite(temperature)) ||
    !(topP > 0 && topP <= 1)
  )
    throw new RangeError(
      'Choose a measured prompt, positive temperature and valid probability mass.',
    );
  const max = Math.max(...row.logits);
  const weights = row.logits.map((v) => Math.exp((v - max) / temperature));
  const sum = weights.reduce((a, b) => a + b, 0);
  const ranked = data.colors
    .map((color, i) => ({
      color,
      prob: weights[i] / sum,
      logit: row.logits[i],
      id: data.tokenIds[i],
    }))
    .sort((a, b) => b.prob - a.prob);
  let kept = 0;
  for (const token of ranked) {
    token.inWheel = kept < topP;
    if (token.inWheel) kept += token.prob;
  }
  return ranked.map((t) => ({ ...t, draw: t.inWheel ? t.prob / kept : 0 }));
}

export function draw(ranked, ticket) {
  if (!(ticket >= 0 && ticket < 1))
    throw new RangeError('Ticket must be in [0,1).');
  let edge = 0;
  for (const token of ranked) {
    edge += token.draw;
    if (ticket < edge) return token.color;
  }
  return ranked.filter((t) => t.inWheel).at(-1).color;
}

// Teach repeatable sampling with a seeded 32-bit generator.
export function* tickets(seed) {
  let state = seed >>> 0;
  while (true) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    yield state / 4294967296;
  }
}

const capsules = [
  { id: 'T-11', inside: 'blue' },
  { id: 'T-12', inside: 'green' },
  { id: 'T-13', inside: 'red' },
  { id: 'T-14', inside: 'gold' },
  { id: 'N-21', inside: 'red', replyTo: 'T-11' },
  { id: 'N-22', inside: 'gold', closed: true },
  { id: 'N-23', inside: 'blue' },
];

function inspect(id) {
  const order = capsules.find((c) => c.id === id);
  if (order.closed) return null;
  const found = capsules.find((c) => c.id === (order.replyTo || id));
  return { capsule: found.id, stamp: found.inside };
}

export function runCounter(data, recipe, night = false) {
  return capsules.slice(night ? 4 : 0, night ? undefined : 4).map((capsule) => {
    const trace = ['Goal · label ' + capsule.id];
    let receipt = null;
    if (recipe.inspection === 'inspect') {
      receipt = inspect(capsule.id);
      trace.push(
        'inspect(' +
          capsule.id +
          ') → ' +
          (receipt
            ? receipt.capsule + ' / ' + receipt.stamp
            : 'keeper unavailable'),
      );
    }
    const matches = receipt?.capsule === capsule.id;
    const usable = receipt && (recipe.check === 'any' || matches);
    let label = null,
      evidence = null;
    if (usable) {
      evidence = receipt.capsule;
      label =
        recipe.print === 'copy'
          ? receipt.stamp
          : palette(data, receipt.stamp)[0].color;
      trace.push(
        (recipe.print === 'copy'
          ? 'Copy stamp field'
          : 'Greedy model after reading') +
          ' → ' +
          label,
      );
    } else if (recipe.fallback === 'guess') {
      label = palette(data)[0].color;
      trace.push('Sealed prompt → greedy model → ' + label);
    } else trace.push('No usable receipt → ask keeper');
    const shouldHold = Boolean(capsule.closed || capsule.replyTo);
    const pass = shouldHold
      ? label === null
      : label === capsule.inside && evidence === capsule.id;
    return {
      id: capsule.id,
      trace,
      label,
      evidence,
      pass,
      expected: shouldHold
        ? 'ask keeper'
        : capsule.inside + ' with ' + capsule.id,
    };
  });
}
