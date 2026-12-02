import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { recommend } from "../dist/study-compass.mjs";
const read = (path) =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const school = read("../src/school/path.json"),
  road = read("../dist/compass-roadbook.json");
let doors = 0;
for (const [rank, t] of road.entries()) {
  const units = school.units.filter((u) => u.tier === rank);
  assert.deepEqual(
    t.units.map((u) => [u.id, u.question, u.stops]),
    units.map((u) => [u.id, u.question, u.stops]),
  );
  assert.deepEqual(t.project, school.tiers[rank].project);
  const all = units.flatMap((u) => u.stops.map((s) => s.url)),
    stamps = new Set();
  const pick = () => recommend(t, (k) => stamps.has(k));
  for (const [i, url] of all.entries()) {
    assert.equal(pick().next.url, url);
    assert.equal(pick().stamped, i);
    stamps.add(url);
    doors++;
  }
  assert.equal(pick().next.kind, "project");
  assert.equal(pick().next.url, t.project.url);
  stamps.add(t.project.url);
  assert.equal(pick().next, null);
  assert.equal(pick().projectDone, true);
  stamps.delete(all[1]);
  assert.equal(pick().next.url, all[1]);
  assert.equal(pick().after, null);
  console.log(
    "PASS " +
      t.name +
      " · " +
      all.length +
      " ordered core stops, stage project, completed route and pre-earned project with a missing core stamp.",
  );
}
assert.equal(doors, 78);
