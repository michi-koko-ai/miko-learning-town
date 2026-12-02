import assert from "node:assert/strict";
import {
  buildPostcard,
  validWiring,
  tickets,
  moves,
  turnLimit,
  initial,
  step,
  replay,
  automate,
} from "../dist/examples/first-walk-ferry.mjs";
const oracle = {
  morning: {
    printed: "served",
    answer: "ride",
    finalPier: "East",
    ideal: ["locate", "East", "ride"],
  },
  moved: {
    printed: "referred",
    answer: "save",
    finalPier: "West",
    ideal: ["locate", "West", "save"],
  },
  closed: {
    printed: "referred",
    answer: "closed",
    finalPier: "East",
    ideal: ["locate", "East", "closed"],
  },
  tide: {
    printed: "referred",
    answer: "ride",
    finalPier: "West",
    ideal: ["locate", "East", "locate", "West", "ride"],
  },
};
let edges = 0,
  served = 0,
  handed = 0;
for (const t of tickets) {
  const expected = oracle[t.id];
  const automatic = automate(t, "observed"),
    fixed = automate(t, "printed");
  assert.deepEqual(
    automatic.turns.map((e) => e.proposal),
    expected.ideal,
  );
  assert.deepEqual(automatic, replay(t, expected.ideal));
  assert.equal(automatic.status, "served");
  assert.equal(fixed.status, expected.printed);
  assert.deepEqual(initial(), {
    route: null,
    board: null,
    shifted: false,
    turns: [],
    status: "playing",
  });
  function inspect(s) {
    for (const move of moves) {
      const next = step(t, s, move),
        event = next.turns.at(-1);
      edges++;
      assert.equal(next.turns.length, s.turns.length + 1);
      assert.equal(event.proposal, move);
      if (event.tool === "readBoard") {
        assert.equal(s.route, move);
        assert.equal(event.observation.pier, move);
      }
      if (event.tool === "locateFerry") {
        assert.equal(
          event.observation.pier,
          t.id === "tide" && s.shifted ? "West" : t.pier,
        );
        assert.equal(next.board, null);
      }
      if (event.kind === "changed") {
        assert.equal(t.id, "tide");
        assert.equal(move, "East");
        assert.equal(event.observation.ferry, "Cargo");
        assert.equal(next.route, null);
        assert.equal(next.board, null);
      }
      if (event.kind === "refused") {
        assert.equal(event.tool, null);
        assert.equal(event.observation, null);
      }
      if (next.status === "served") {
        served++;
        assert.equal(move, expected.answer);
        assert.equal(next.route, expected.finalPier);
        assert.deepEqual(next.board, {
          ferry: t.ferry,
          pier: expected.finalPier,
          open: t.open,
          price: t.price,
        });
        assert.equal(event.kind, "served");
        assert.equal(step(t, next, "locate"), next);
      } else if (next.status === "referred") {
        handed++;
        assert(move === "clerk" || next.turns.length === turnLimit);
        assert.equal(step(t, next, "ride"), next);
      } else {
        assert(next.turns.length < turnLimit);
        inspect(next);
      }
    }
  }
  inspect(initial());
}
console.log(
  "PASS",
  edges,
  "reachable proposal edges,",
  served,
  "grounded endings,",
  handed,
  "bounded handoffs and four paired policy races.",
);

for (const pier of ["directory", "printed"])
  for (const mismatch of ["refresh", "clerk"])
    for (const answer of ["boarding", "fare"]) {
      const wiring = { pier, mismatch, answer };
      const result = buildPostcard(wiring);
      assert.equal(result.passengers.length, 4);
      for (const run of result.passengers) {
        const expected =
          run.ticket === "morning" ||
          (pier === "directory" &&
            (run.ticket === "moved" ||
              (run.ticket === "closed" && answer === "boarding") ||
              (run.ticket === "tide" && mismatch === "refresh")));
        assert.equal(
          run.status === "served",
          expected,
          JSON.stringify({ wiring, run }),
        );
      }
    }
assert(!validWiring({ pier: "any", answer: "free", mismatch: "ignore" }));
console.log(
  "PASS all 32 learner-wired passenger runs against independent expected outcomes.",
);
