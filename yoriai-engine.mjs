export const venues = ["plum", "reed", "moon"];
export const scouts = ["Michi", "Sumi", "Mugi"];
export const protocols = ["vote", "copies", "ledger", "adaptive"];
export function outcome(points) {
  const top = Math.max(...points),
    leaders = venues.filter((v, i) => points[i] === top);
  return leaders.length === 1 ? leaders[0] : "jury";
}
function add(points, where, amount) {
  points[venues.indexOf(where)] += amount;
}
export function scoreBoard(spec, messages, repeat = false) {
  const points = spec.base.slice(),
    used = new Set();
  for (const msg of messages) {
    if (msg.kind !== "slip") continue;
    if (repeat || !used.has(msg.source))
      add(points, msg.value, spec.tickets[msg.source].points);
    used.add(msg.source);
  }
  return points;
}
function localVote(spec, source, value) {
  const points = spec.base.slice();
  add(points, value, spec.tickets[source].points);
  return outcome(points);
}
// A scout receives only its own assigned inspection and the public program.
export function respond(spec, scout, kind, privateVenue) {
  const source = spec.owners[scout];
  return {
    scout,
    kind,
    source,
    value:
      kind === "slip" ? privateVenue : localVote(spec, source, privateVenue),
  };
}
export function enumerate(spec) {
  let rows = [[]];
  for (const rule of spec.tickets)
    rows = rows.flatMap((row) =>
      rule.options.map((option) => [...row, option]),
    );
  return rows.map((values) => {
    const points = spec.base.slice();
    values.forEach((value, i) => add(points, value, spec.tickets[i].points));
    return { values, answer: outcome(points) };
  });
}
export function compatible(spec, messages) {
  return enumerate(spec).filter((w) =>
    messages.every(
      (m) =>
        (m.kind === "slip"
          ? w.values[m.source]
          : localVote(spec, m.source, w.values[m.source])) === m.value,
    ),
  );
}
export function alternatives(worlds) {
  return [...new Set(worlds.map((w) => w.answer))];
}
export function nextQuestion(spec, worlds) {
  if (alternatives(worlds).length <= 1) return { source: null, depth: 0 };
  let best = { source: null, depth: Infinity };
  for (const source of new Set(spec.owners)) {
    const groups = new Map();
    for (const w of worlds) {
      const value = w.values[source];
      if (!groups.has(value)) groups.set(value, []);
      groups.get(value).push(w);
    }
    if (groups.size <= 1) continue;
    const depth =
      1 +
      Math.max(
        ...[...groups.values()].map((group) => nextQuestion(spec, group).depth),
      );
    if (depth < best.depth) best = { source, depth };
  }
  return best;
}
// The chair can only ask for messages. The sealed festival record belongs to the evaluator.
export function conduct(spec, mode, budget, ask) {
  const messages = [];
  if (mode === "adaptive") {
    while (messages.length < budget) {
      const { source } = nextQuestion(spec, compatible(spec, messages));
      if (source === null) break;
      messages.push(ask(spec.owners.indexOf(source), "slip"));
    }
  } else {
    for (let i = 0; i < Math.min(budget, scouts.length); i++)
      messages.push(ask(i, mode === "vote" ? "vote" : "slip"));
  }
  const worlds = compatible(spec, messages),
    possible = alternatives(worlds);
  let decision = "defer";
  if (mode === "vote") {
    for (const value of [...venues, "jury"])
      if (messages.filter((m) => m.value === value).length >= 2)
        decision = value;
  } else if (mode === "copies")
    decision = outcome(scoreBoard(spec, messages, true));
  else if (possible.length === 1) decision = possible[0];
  return {
    messages,
    worlds: worlds.length,
    possible,
    decision,
    certified: possible.length === 1 && decision === possible[0],
  };
}
export function audit(shows, mode, budget) {
  const counts = { right: 0, certified: 0, wrong: 0, deferred: 0, replies: 0 };
  const runs = shows.map((show) => {
    const { spec } = show;
    const run = conduct(spec, mode, budget, (i, k) =>
      respond(spec, i, k, show.sealed[spec.owners[i]]),
    );
    if (run.decision === "defer") counts.deferred++;
    else if (run.decision === show.answer) counts.right++;
    else counts.wrong++;
    if (run.certified) counts.certified++;
    counts.replies += run.messages.length;
    return { id: show.id, ...run, answer: show.answer };
  });
  return { mode, budget, counts, runs };
}
