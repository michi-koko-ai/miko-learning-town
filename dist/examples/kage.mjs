// A two-head teaching circuit. Identity embeddings and a relative-position feature are fixed.
// Three scalar gains are fitted on the training rolls; inference only reads them.
export const cues = ["Moon", "Leaf", "Wave"],
  props = ["Bell", "Drum", "Curtain"],
  echo = "Echo";
export const startGains = Object.freeze([1.5, 1.5, 1.5]);
const perm = (xs) =>
  xs.length
    ? xs.flatMap((x) => perm(xs.filter((y) => y !== x)).map((ys) => [x, ...ys]))
    : [[]];
export function normalize(scores) {
  const m = Math.max(...scores),
    ex = scores.map((x) => Math.exp(x - m)),
    sum = ex.reduce((a, b) => a + b, 0);
  return ex.map((x) => x / sum);
}
export function model(tokens, gains) {
  if (
    !tokens.length ||
    !cues.includes(tokens.at(-1)) ||
    tokens.some((t) => !cues.includes(t) && !props.includes(t) && t !== echo)
  )
    throw Error("The strip must end with a known cue.");
  const [position, match, output] = gains,
    q = tokens.at(-1),
    fav = Math.exp(position);
  let seen = 0;
  const keys = [],
    slope = [],
    prev = [];
  for (let j = 0; j < tokens.length; j++) {
    if (tokens[j] === q) seen++;
    const hit = Number(j > 0 && tokens[j - 1] === q);
    const denom = j + 1 + (j > 0 ? fav - 1 : 0);
    const k = (seen + (fav - 1) * hit) / denom;
    prev.push(j > 0 ? fav / denom : 0);
    keys.push(k);
    slope.push(j > 0 ? prev[j] * (hit - k) : 0);
  }
  const attention = normalize(keys.map((k) => k * match));
  const mass = props.map((prop) =>
    attention.reduce((s, w, i) => s + (tokens[i] === prop ? w : 0), 0),
  );
  const probabilities = normalize(mass.map((v) => output * v));
  return {
    prop: props[probabilities.indexOf(Math.max(...probabilities))],
    tokens: [...tokens],
    keys,
    slope,
    prev,
    attention,
    mass,
    probabilities,
  };
}
export function samples() {
  const rolls = [];
  for (const order of perm(cues))
    for (const mapping of perm(props))
      for (const q of cues)
        for (const noise of props) {
          const pairs = order.flatMap((cue) => [
            cue,
            mapping[cues.indexOf(cue)],
          ]);
          rolls.push({
            tokens: [...pairs, echo, noise, echo, noise, q],
            answer: mapping[cues.indexOf(q)],
            train: order[0] !== "Wave",
          });
        }
  return rolls;
}
export function gradient(roll, gains) {
  const t = model(roll.tokens, gains),
    target = props.indexOf(roll.answer);
  const diff = t.probabilities.map((p, i) => p - (i === target ? 1 : 0));
  const valueSlope = roll.tokens.map(
    (token) => gains[2] * (diff[props.indexOf(token)] ?? 0),
  );
  const avg = t.attention.reduce((a, w, i) => a + w * valueSlope[i], 0);
  const g = [0, 0, t.mass.reduce((a, v, i) => a + v * diff[i], 0)];
  t.attention.forEach((w, i) => {
    const z = w * (valueSlope[i] - avg);
    g[1] += z * t.keys[i];
    g[0] += z * gains[1] * t.slope[i];
  });
  return g;
}
export function fit(steps = 90, initial = startGains) {
  if (!Number.isInteger(steps) || steps < 0 || steps > 90)
    throw Error("Choose 0 to 90 training steps");
  const train = samples().filter((r) => r.train);
  let gains = [...initial];
  for (let step = 0; step < steps; step++) {
    const avg = [0, 0, 0];
    for (const roll of train)
      gradient(roll, gains).forEach((v, i) => (avg[i] += v));
    gains = gains.map((v, i) => v - (2 * avg[i]) / train.length);
  }
  return gains;
}
export function measure(rolls, gains) {
  let correct = 0,
    loss = 0;
  for (const r of rolls) {
    const pred = model(r.tokens, gains);
    correct += Number(pred.prop === r.answer);
    loss -= Math.log(pred.probabilities[props.indexOf(r.answer)]);
  }
  return { correct, total: rolls.length, loss: loss / rolls.length };
}
export function trial(gains) {
  const rolls = samples(),
    test = rolls.filter((r) => !r.train);
  return {
    training: measure(
      rolls.filter((r) => r.train),
      gains,
    ),
    held: measure(test, gains),
    flatPosition: measure(test, [0, gains[1], gains[2]]),
    flatMatch: measure(test, [gains[0], 0, gains[2]]),
  };
}
export function line(cue, prop, show = "Night", sealed = true) {
  return { cue, prop, show, sealed };
}
export const firstBook = () => [
  line("Moon", "Bell"),
  line("Leaf", "Curtain"),
  line("Wave", "Drum"),
  line(echo, "Drum"),
  line(echo, "Drum"),
];
export function strip(book, q) {
  return [...book.flatMap((r) => [r.cue, r.prop]), q];
}
export function scenes() {
  const opening = firstBook(),
    changed = firstBook();
  changed[0] = line("Moon", "Curtain");
  changed[1] = line("Leaf", "Bell");
  return [
    {
      title: "Yesterday’s programme",
      book: opening.map((r) => ({ ...r, show: "Matinee" })),
      why: "The model still reads the Moon example. The harness has no stamped Night entry for Moon.",
    },
    {
      title: "The moth copies a cue",
      book: [
        ...opening,
        line("Moon", "Curtain", "Night", false),
        line("Moon", "Curtain", "Night", false),
        line("Moon", "Curtain", "Night", false),
      ],
      why: "Three unsigned Moon slips push the model toward Curtain. The Night stage manager approved Bell.",
    },
    {
      title: "Two signed directions",
      book: [...changed, line("Moon", "Bell")],
      why: "Both Night entries are signed. They disagree about Moon, so the clerk must ask which score to use.",
    },
    {
      title: "The corrected score",
      book: changed,
      why: "The confirmed Moon entry and the model agree on Curtain. A single stage effect may run.",
    },
  ];
}
export function inspectCue(book, cue, gains, show = "Night") {
  const prediction = model(strip(book, cue), gains);
  const evidence = book.flatMap((r, i) =>
    r.cue === cue && r.show === show && r.sealed
      ? [{ slot: i + 1, prop: r.prop }]
      : [],
  );
  const targets = [...new Set(evidence.map((e) => e.prop))];
  const status = !targets.length
    ? "missing"
    : targets.length > 1
      ? "conflict"
      : targets[0] !== prediction.prop
        ? "disagree"
        : "approved";
  return { status, prediction, evidence };
}
export function executeCue(
  ledger,
  { book, cue, gains, show = "Night", ticket },
) {
  if (typeof ticket !== "string" || !ticket.trim())
    throw Error("A stage ticket is required");
  const previous = ledger.find((r) => r.show === show && r.ticket === ticket);
  if (previous)
    return {
      status: previous.cue === cue ? "replayed" : "ticket mismatch",
      receipt: previous,
      ledger,
    };
  const checked = inspectCue(book, cue, gains, show);
  if (checked.status !== "approved")
    return { status: checked.status, receipt: null, ledger };
  const receipt = {
    show,
    ticket,
    cue,
    prop: checked.prediction.prop,
    slot: checked.evidence[0].slot,
  };
  return { status: "played", receipt, ledger: [...ledger, receipt] };
}
export function rehearsal(gains) {
  let ledger = [];
  return [...scenes(), scenes()[3]].map((s, i) => {
    const ticket = i === 4 ? "Call 4" : "Call " + (i + 1);
    const result = executeCue(ledger, {
      book: s.book,
      cue: "Moon",
      gains,
      ticket,
    });
    ledger = result.ledger;
    return {
      scene: s.title,
      ticket,
      status: result.status,
      prop: result.receipt?.prop ?? null,
      effects: ledger.length,
    };
  });
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { realpath } = await import("node:fs/promises"),
    { pathToFileURL } = await import("node:url");
  const entry = await realpath(process.argv[1]).catch(() => null);
  if (entry && pathToFileURL(entry).href === import.meta.url) {
    const gains = fit();
    console.log(
      JSON.stringify(
        process.argv.includes("--show")
          ? rehearsal(gains)
          : { gains, ...trial(gains) },
        null,
        2,
      ),
    );
  }
}
