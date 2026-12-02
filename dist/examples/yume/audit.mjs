import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  start,
  dispatch,
  replay,
  calculate,
  prepare,
  morningLines,
  clock,
} from "./railway.mjs";
const data = JSON.parse(readFileSync(new URL("station.json", import.meta.url)));
const modes = ["walk", "check", "paper"];
function permutations(n) {
  return n
    ? permutations(n - 1).flatMap((rest) => modes.map((m) => [...rest, m]))
    : [[]];
}
function route(line, stop) {
  return line.origin + line.legs.slice(0, stop).reduce((a, b) => a + b, 0);
}
let tested = 0;
for (const shift of data.shifts) {
  const live = structuredClone(data.lines);
  if (shift.change)
    live[shift.change.line].legs[shift.change.leg - 1] = shift.change.minutes;
  for (const board of ["none", "plum", "reed"])
    for (const methods of permutations(shift.guests.length)) {
      const notes = new Map();
      function write(id, i, lines) {
        notes.set(id + i, {
          at: route(lines[id], i),
          path: [lines[id].origin, ...lines[id].legs.slice(0, i)].join("/"),
        });
      }
      if (board !== "none")
        for (let i = 1; i <= data.lines[board].legs.length; i++)
          write(board, i, data.lines);
      const init = start(data.lines, board);
      let state = init.state,
        day = 0,
        served = 0;
      const steps = [];
      for (const method of methods) {
        const [, id, stop] = shift.guests[served],
          step = { line: id, stop, method };
        let answer = route(live[id], stop);
        if (method === "paper") answer = notes.get(id + stop)?.at;
        if (method === "walk") day += stop;
        if (method === "check") {
          const span = Array.from({ length: stop }, (_, i) => i + 1);
          const valid = span.filter(
            (i) =>
              notes.get(id + i)?.path ===
              [live[id].origin, ...live[id].legs.slice(0, i)].join("/"),
          ).length;
          day += stop - valid;
          if (valid < stop) {
            for (let i = valid + 1; i <= live[id].legs.length; i++)
              notes.delete(id + i);
            for (const i of span) write(id, i, live);
          }
        }
        if (answer === route(live[id], stop)) served++;
        state = dispatch(data, shift, state, step);
        steps.push(step);
        assert.equal(state.result?.minute, answer);
        assert.equal(state.day, day);
        assert.equal(state.served, served);
      }
      const limit =
        shift.id === "moth"
          ? day <= 2
          : shift.id === "fog"
            ? day + (board === "none" ? 0 : 4) <= 1
            : day === 0;
      assert.equal(
        replay(data, shift, { board, steps }),
        served === shift.guests.length && limit,
      );
      tested++;
    }
}
assert.equal(tested, 171);
const [festival, fog, moth] = data.shifts;
function log(shift, method) {
  return shift.guests.map(([, line, stop]) => ({ line, stop, method }));
}
const extra = { line: "reed", stop: 1, method: "walk" };
assert.equal(
  replay(data, festival, {
    board: "plum",
    steps: [extra, ...log(festival, "paper")],
  }),
  false,
);
assert.equal(replay(data, fog, { board: "none", steps: [extra] }), true);
assert.equal(
  replay(data, fog, { board: "none", steps: [extra, extra] }),
  false,
);
assert.equal(
  replay(data, moth, { board: "plum", steps: log(moth, "check") }),
  true,
);
for (const bad of [
  null,
  {},
  { board: "toString", steps: [] },
  { board: "none", steps: [null] },
  { board: "plum", steps: [{ line: "__proto__", stop: 1, method: "walk" }] },
])
  assert.equal(replay(data, moth, bad), false);
const live = morningLines(data.lines, moth),
  old = prepare(data.lines, "plum").notes;
assert.equal(clock(calculate(live, old, "plum", 4, "paper").minute), "08:18");
assert.equal(clock(calculate(live, old, "plum", 4, "check").minute), "08:24");
const rows = JSON.parse(
  readFileSync(new URL("readings.json", import.meta.url)),
);
let readings = 0;
for (const row of rows) {
  const shift = data.shifts.find((s) => s.id === row.shift),
    [, id, stop] = shift.guests.find((g) => g[0] === row.guest);
  assert.equal(
    row.expected,
    clock(route(morningLines(data.lines, shift)[id], stop)),
  );
  for (const r of Object.values(row.readings)) {
    assert.ok(r.context.includes(r.span));
    assert.equal(
      r.supportedTime,
      JSON.stringify(r.span.match(/\b\d{2}:\d{2}\b/g) ?? []) ===
        JSON.stringify([row.expected]),
    );
    readings++;
  }
}
assert.equal(readings, 21);
console.log(
  "PASS 171 dispatch policies, exploratory work, stale and repaired tickets, malformed receipts and 21 recorded spans.",
);
