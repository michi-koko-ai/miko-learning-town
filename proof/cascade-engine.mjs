import assert from "node:assert/strict";
import fs from "node:fs";
import {
  trays,
  drop,
  fork,
  rack,
  press,
  odds,
  labelShares,
  printLabel,
  rejectionTray,
  claimTags,
  lookUp,
  verifyLabel,
} from "../dist/cascade-engine.mjs";
const archive = JSON.parse(
  fs.readFileSync(new URL("../dist/examples/cascade.json", import.meta.url)),
);
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-12, x + " vs " + y);
for (const [i, t] of trays.entries()) {
  const red = [2, 6][i],
    blue = [6, 2][i];
  assert.deepEqual(rack(t, 20, "raw"), { red, blue, spill: 12 });
  assert.equal(fork(t).aligned, red / (red + blue));
  assert.deepEqual(rack(t, 20, t.red), {
    red: t.red,
    blue: 20 - t.red,
    spill: 0,
  });
  for (let setting = 0; setting <= 20; setting++)
    assert.deepEqual(rack(t, 20, setting), {
      red: setting,
      blue: 20 - setting,
      spill: 0,
    });
  for (const n of [-1, 20]) assert.throws(() => drop(t, n, "raw"), RangeError);
}
for (const [row, data] of Object.entries(archive.rows)) {
  const guests = Object.keys(archive.labels);
  for (let mask = 0; mask < 8; mask++) {
    const subset = guests.filter((_, i) => (mask >> i) & 1),
      tree = press(archive, row, subset);
    const products = {};
    for (const g of subset) {
      const ids = archive.labels[g];
      let p = 1,
        decoded = "";
      ids.forEach((id, i) => {
        const e = data.branches[ids.slice(0, i).join(",")].find(
          (x) => x.id === id,
        );
        p *= e.p;
        decoded += e.piece;
      });
      assert.deepEqual(JSON.parse(archive.opening + decoded), { guest: g });
      products[g] = p;
    }
    const z = Object.values(products).reduce((a, b) => a + b, 0);
    near(tree.future, z);
    for (const mode of ["local", "aligned"]) {
      const shares = labelShares(tree, mode);
      if (subset.length)
        near(
          Object.values(shares).reduce((a, b) => a + b, 0),
          1,
        );
      for (const g of subset)
        if (mode === "aligned") near(shares[g], products[g] / z);
      for (let i = 0; i < 100; i++) {
        const run = printLabel(tree, mode, i / 100);
        if (!subset.length) {
          assert.equal(run.guest, null);
          continue;
        }
        assert.ok(subset.includes(run.guest));
        assert.deepEqual(
          JSON.parse(archive.opening + run.steps.map((e) => e.piece).join("")),
          { guest: run.guest },
        );
      }
    }
  }
  const tree = press(archive, row);
  for (const mode of ["aligned", "local"])
    near(
      odds(tree, mode).reduce((a, e) => a + e.share, 0),
      1,
    );
  const sim = rejectionTray(tree, 10000);
  assert.equal(sim.accepted + sim.rejects, 10000);
  assert.equal(
    Object.values(sim.histogram).reduce((a, b) => a + b, 0),
    sim.accepted,
  );
  assert.ok(Math.abs(sim.accepted / 10000 - tree.future) < 0.003);
  assert.deepEqual(sim, rejectionTray(tree, 10000));
}
const tree = press(archive, "counter");
assert.equal(printLabel(tree, "local", 0.75).guest, "Red Panda");
assert.equal(printLabel(tree, "aligned", 0.75).guest, "Blue Jay");
assert.equal(rejectionTray(tree, 10000).accepted, 65);
for (const [i, id] of claimTags.entries()) {
  const slip = lookUp(id);
  assert.equal(verifyLabel(id, null, '{"guest":"Blue Jay"}'), "need slip");
  assert.equal(verifyLabel(id, slip, "{}"), "bad shape");
  for (const name of Object.keys(archive.labels)) {
    const expected =
      i === 2 ? "hold" : slip.guest === name ? "delivered" : "wrong guest";
    assert.equal(
      verifyLabel(id, slip, JSON.stringify({ guest: name })),
      expected,
    );
  }
}
console.log(
  "PASS 42 fork settings, raw trays, independent path products for both prompts and all recipient subsets, token traces on 100 wheel marks, rejection trials and all receiver outcomes.",
);
