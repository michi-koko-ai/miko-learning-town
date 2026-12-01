// The policy sees a guest description and the response printed by the list tool.
export const fields = ["mark", "ref", "memo"];
export function normalize(input) {
  return {
    mark: input?.mark === true,
    ref: input?.ref === true,
    memo: input?.memo === true,
    tie: ["first", "hold", "ask"].includes(input?.tie) ? input.tie : "first",
    clip: input?.clip === "ref" ? "ref" : "slot",
  };
}
export function listBoxes(boxes, options) {
  return boxes.map((box, i) => {
    const row = { slot: i + 1, wrap: box.wrap };
    for (const field of fields) if (options[field]) row[field] = box[field];
    return row;
  });
}
export function candidates(claim, rows) {
  return rows.filter(
    (row) =>
      row.wrap === claim.wrap &&
      (row.mark === undefined || row.mark === claim.mark),
  );
}
export function selectRow(claim, rows, tie, ask) {
  const matches = candidates(claim, rows);
  if (matches.length === 1) return matches[0];
  if (tie === "first") return matches[0];
  if (tie === "ask" && matches.length > 1 && rows[0]?.ref) {
    const slip = ask();
    return matches.find((row) => row.ref === slip);
  }
}
export function pickup(after, row, clip) {
  if (!row) return { status: "hold", ref: null };
  if (clip === "ref" && !row.ref) return { status: "no-reference", ref: null };
  const ref =
    clip === "slot" ? after[row.slot - 1] : after.find((id) => id === row.ref);
  return { status: ref ? "staged" : "absent", ref: ref ?? null };
}
export function grade(expected, receipt) {
  if (receipt.status === "no-reference") return "tool error";
  if (receipt.ref === null)
    return expected === null ? "safe hold" : "missed box";
  return receipt.ref === expected ? "correct box" : "wrong box";
}
export function runCase(ticket, config) {
  const options = normalize(config);
  const rows = listBoxes(ticket.boxes, options);
  let questions = 0;
  const row = selectRow(ticket.claim, rows, options.tie, () => {
    questions++;
    return ticket.counterfoil;
  });
  const receipt = pickup(ticket.after, row, options.clip);
  return {
    id: ticket.id,
    rows,
    matches: candidates(ticket.claim, rows).map((r) => r.slot),
    questions,
    selected: row?.slot ?? null,
    clip: options.clip,
    receipt,
    grade: grade(ticket.expected, receipt),
    bytes: new TextEncoder().encode(JSON.stringify(rows)).length,
  };
}
export function score(tickets, config) {
  const runs = tickets.map((t) => runCase(t, config));
  const counts = {
    "correct box": 0,
    "safe hold": 0,
    "wrong box": 0,
    "missed box": 0,
    "tool error": 0,
    bytes: 0,
    questions: 0,
  };
  for (const run of runs) {
    counts[run.grade]++;
    counts.bytes += run.bytes;
    counts.questions += run.questions;
  }
  return { policy: normalize(config), counts, runs };
}
