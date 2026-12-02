import assert from "node:assert/strict";
import {
  fields,
  guests,
  routes,
  stops,
  floors,
  initial,
  serve,
  fight,
  valid,
  cleared,
} from "../dist/examples/sensu-workshop.mjs";
let total = 0,
  receipts = 0;
const pass = [0, 0, 0];
for (const gate of Object.keys(routes))
  for (const bell of Object.keys(routes))
    for (const pattern of Object.keys(routes))
      for (const lookup of Object.keys(stops))
        for (const paint of Object.keys(stops))
          for (const seal of ["preview", "final"]) {
            const rule = { gate, bell, pattern, lookup, paint, seal };
            const results = guests.map((g) => {
              const packet = serve(g, rule);
              const need = g.time ? ["gate", "bell"] : ["gate"];
              const display = fields.filter((k) =>
                ["fan", "both", "asked"].includes(rule[k]),
              );
              const text = fields.filter(
                (k) =>
                  rule[k] === "slip" ||
                  rule[k] === "both" ||
                  (rule[k] === "asked" && g.voice && need.includes(k)),
              );
              assert.deepEqual(Object.keys(packet.fan).sort(), display.sort());
              assert.deepEqual(Object.keys(packet.slip).sort(), text.sort());
              const finished = g.voice
                ? lookup === "always" && paint === "always"
                : lookup !== "never" && paint !== "never";
              assert.equal(packet.wire === null, finished);
              assert.equal(packet.anotherTurn, !finished);
              assert.equal(
                packet.printOK,
                seal === "final" &&
                  [...need, "pattern"].every((k) => display.includes(k)),
              );
              const heard = g.voice
                ? !finished &&
                  seal === "final" &&
                  need.every((k) => text.includes(k))
                : finished;
              assert.equal(packet.replyOK, heard);
              if (g.voice && heard)
                assert.equal(
                  packet.answer,
                  "Collect at " +
                    g.gate +
                    " Gate" +
                    (g.time ? " at bell " + g.bell : "") +
                    ".",
                );
              const correct = packet.printOK && heard;
              receipts++;
              return { correct, ink: text.length };
            });
            for (const [i, floor] of floors.entries()) {
              const batch = fight(i, rule);
              const oracles = floor.guestIds.map((id) => results[id]);
              const ink = oracles.reduce((sum, r) => sum + r.ink, 0);
              assert.equal(batch.ink, ink);
              assert.equal(
                batch.won,
                ink <= floor.budget && oracles.every((r) => r.correct),
              );
              if (batch.won) pass[i]++;
            }
            total++;
          }
assert(pass.every((n) => n > 0 && n < total));
const working = {
  ...initial,
  gate: "asked",
  bell: "asked",
  lookup: "paper",
  paint: "paper",
};
assert.equal(cleared([working, working, working]), 3);
assert.equal(cleared([working, initial, working]), 1);
assert.equal(cleared([{ ...working, gate: "bad" }]), 0);
assert.equal(valid(null), false);
assert.throws(() => serve(guests[0], {}));
assert.throws(() => fight(3, working));
console.log(
  "PASS",
  total,
  "fold policies,",
  receipts,
  "individual receipts,",
  total * floors.length,
  "dungeon shifts. Winning policies by floor",
  pass.join(", "),
);
