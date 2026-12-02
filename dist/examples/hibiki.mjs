export const scores = {
  echo: [1, 2, 1],
  fresh: [1, 2, 3],
  parade: [1, 2, 1, 3],
};
export const notes = ["don", "ka", "don"],
  rules = ["append", "batch", "seen"],
  cadences = [1, 2, 100];
export const openers = [
  ["don", "ka", "echo"],
  ["don", "ka", "don"],
];
export const cards = [
  ["echo", "batch"],
  ["echo", "append"],
  ["parade", "seen"],
];
export const jobs = [
  "echo/batch/100",
  "echo/append/100",
  "echo/batch/1",
  "parade/seen/2",
];
export const keys = Object.keys(scores).flatMap((p) =>
  rules.flatMap((r) => cadences.map((n) => [p, r, n].join("/"))),
);
export const unique = (a) => [...new Set(a)];
export function same(a, b) {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  return (
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((k) => Object.hasOwn(b, k) && same(a[k], b[k]))
  );
}
export function perform(actions) {
  if (!Array.isArray(actions) || actions.length > 16)
    throw Error("The tape holds sixteen deliveries.");
  const notes = [],
    deliveries = [];
  for (const a of actions) {
    if (a === "echo") {
      if (!notes.length)
        throw Error("Strike a drum before sending its ticket again.");
      deliveries.push(1);
    } else if (a === "don" || a === "ka") {
      notes.push(a);
      deliveries.push(notes.length);
    } else throw Error("Unknown drum.");
  }
  return { notes, deliveries };
}
export function setRecord(actions, encore) {
  const { notes, deliveries } = perform(actions);
  if (!same(notes, encore))
    throw Error("The played encore differs from the actual strikes.");
  return { actions: [...actions], deliveries, encore: [...encore] };
}
export function groups(ids, mask) {
  if (
    !ids.length ||
    !Number.isInteger(mask) ||
    mask < 0 ||
    mask >= 2 ** (ids.length - 1)
  )
    throw Error("Invalid tape dividers.");
  const batches = [[]];
  ids.forEach((n, i) => {
    batches.at(-1).push(n);
    if (mask & (1 << i)) batches.push([]);
  });
  return batches;
}
export function fold(rule, current, received) {
  if (rule === "append") return [...current, ...received];
  if (rule === "batch") return [...current, ...unique(received)];
  if (rule === "seen") return unique([...current, ...received]);
  throw Error("Unknown memory rule.");
}
export function spool(pattern, rule, mask) {
  const ids = scores[pattern],
    staged = groups(ids, mask).reduce((s, a) => fold(rule, s, a), []);
  return { pattern, rule, mask, staged, joined: fold(rule, [], ids) };
}
export function spoolOk(r, i) {
  if (!r || r.pattern !== cards[i]?.[0] || r.rule !== cards[i][1]) return false;
  try {
    if (!same(r, spool(r.pattern, r.rule, r.mask))) return false;
  } catch {
    return false;
  }
  if (i === 0) return !same(r.staged, r.joined);
  const wanted = unique(scores[r.pattern]);
  return (
    same(r.staged, r.joined) &&
    (i === 1 ? !same(r.staged, wanted) : r.mask > 0 && same(r.staged, wanted))
  );
}
const chooseTool = (score, order) =>
  same(score, order)
    ? { tool: "play_encore", played: [...score] }
    : { tool: "check_tickets", played: [] };
export function run(key) {
  if (!keys.includes(key)) throw Error("Unknown checkpoint trial.");
  const [pattern, rule, freq] = key.split("/");
  return runScore(scores[pattern], rule, Number(freq));
}
export function runScore(hits, rule, freq) {
  if (
    !rules.includes(rule) ||
    !cadences.includes(freq) ||
    !Array.isArray(hits) ||
    !hits.length ||
    hits.length > 16 ||
    !hits.every((n) => Number.isInteger(n) && n > 0 && n <= 16)
  )
    throw Error("Invalid studio score.");
  const order = unique(hits);
  let live = [],
    base = [],
    writes = [];
  const frames = [];
  for (let step = 0; step <= hits.length; step++) {
    if (step) {
      const n = hits[step - 1];
      live = fold(rule, live, [n]);
      writes = [...writes, n];
    }
    const snapshot = (step + 1) % Number(freq) === 0 ? [...live] : null;
    if (snapshot !== null) {
      base = snapshot;
      writes = [];
    }
    const recovered = fold(rule, base, writes);
    frames.push({
      step,
      snapshot,
      writes: [...writes],
      live: [...live],
      recovered,
    });
  }
  return {
    frames,
    stage: chooseTool(live, order),
    morning: chooseTool(frames.at(-1).recovered, order),
  };
}
export function forecast(result) {
  const f = result.frames.at(-1);
  return {
    live: f.live.length,
    morning: f.recovered.length,
    tool: result.morning.tool,
  };
}
export function shiftOk(shift, i) {
  if (!shift || shift.key !== jobs[i]) return false;
  const result = run(shift.key);
  return same(shift, {
    key: shift.key,
    prediction: forecast(result),
    run: result,
  });
}
export function review(j) {
  if (
    j?.version !== 1 ||
    !Array.isArray(j.sets) ||
    j.sets.length !== 2 ||
    !openers.every((a, i) => same(j.sets[i], setRecord(a, perform(a).notes)))
  )
    throw Error("Missing rehearsal.");
  if (
    !Array.isArray(j.spools) ||
    j.spools.length !== 3 ||
    !j.spools.every(spoolOk)
  )
    throw Error("A spool does not demonstrate its lesson.");
  if (
    !Array.isArray(j.shifts) ||
    j.shifts.length !== 4 ||
    !j.shifts.every(shiftOk)
  )
    throw Error("A checkpoint trial disagrees.");
  const rec = perform(j.composition || []);
  if (rec.deliveries.length) {
    if (
      !j.studio ||
      !same(
        j.studio.run,
        runScore(rec.deliveries, j.studio.rule, j.studio.cadence),
      )
    )
      throw Error("Studio score differs.");
  } else if (j.studio != null) throw Error("Blank composition.");
  return "Verified two performances, three spools and four checkpoint trials.";
}
export const sampleRate = 22050,
  beatSeconds = 0.36;
export function synth(sequence) {
  if (
    !Array.isArray(sequence) ||
    sequence.length > 16 ||
    !sequence.every((n) => n === "don" || n === "ka")
  )
    throw Error("Unknown score.");
  const period = Math.round(sampleRate * beatSeconds),
    signal = new Float32Array(period * sequence.length);
  sequence.forEach((n, i) => {
    const don = n === "don",
      length = don ? 0.31 : 0.17;
    for (let j = 0; j < sampleRate * length; j++) {
      const t = j / sampleRate,
        attack = Math.min(1, t / 0.004),
        end = Math.min(1, (length - t) / 0.012);
      const phase =
        2 *
        Math.PI *
        ((don ? 67 : 365) * t + (don ? 6 : 9) * (1 - Math.exp(-t / 0.042)));
      const tone =
        Math.sin(phase) + 0.22 * Math.sin(phase * (don ? 1.51 : 2.37));
      signal[i * period + j] =
        attack *
        end *
        Math.exp(-t / (don ? 0.085 : 0.032)) *
        tone *
        (don ? 0.64 : 0.48);
    }
  });
  return signal;
}
export function wav(sequence) {
  const signal = synth(sequence),
    out = new ArrayBuffer(44 + signal.length * 2),
    view = new DataView(out);
  const tag = (at, s) => {
    for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i));
  };
  tag(0, "RIFF");
  view.setUint32(4, out.byteLength - 8, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, signal.length * 2, true);
  signal.forEach((v, i) =>
    view.setInt16(44 + 2 * i, Math.round(32767 * v), true),
  );
  return out;
}
