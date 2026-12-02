"""Independent probability check. Weight each three-observation sequence by likelihood."""
import itertools
import json
import subprocess
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
rows = json.loads(subprocess.check_output(["node", str(ROOT / "dist/examples/noren-memory.mjs")]))
assert len(rows) == 8
for test in rows:
    register = test["leftPrior"]
    found = {"left": 0, "right": 0}
    for flashes in itertools.product(("left", "right"), repeat=3):
        count = flashes.count("left")
        left = register * 3**count
        right = 3**(3-count)
        prediction = {
            "bare": "left", "first": flashes[0],
            "majority": "left" if count >= 2 else "right",
            "belief": "left" if left >= right else "right",
        }[test["rule"]]
        found[prediction] += left if prediction == "left" else right
    assert test["rows"] == [
        {"side":side, "found":found[side], "total":64*(register if side=="left" else 1)}
        for side in ("left","right")
    ]
    assert (test["correct"], test["total"]) == (sum(found.values()), 64*(register+1))
    print(test["rule"], "register", register, "→", Fraction(test["correct"], test["total"]))

# Exercise the replay generator with midpoints of every equal-probability bin.
subprocess.run(["node", "--input-type=module", "-"], cwd=ROOT, text=True, check=True, input="""
import assert from 'node:assert/strict';
import {drawGuest, settle} from './dist/examples/noren-memory.mjs';
for (const prior of [1,7]) {
  for(let slot=0; slot<=prior; slot++) for(let roll=0; roll<64; roll++) {
    const faces=[roll%4, Math.floor(roll/4)%4, Math.floor(roll/16)];
    const draws=[(slot+.5)/(prior+1), ...faces.map(f=>(f+.5)/4)];
    const guest=drawGuest(prior,()=>draws.shift());
    const side=slot<prior?'left':'right';
    const other=side==='left'?'right':'left';
    assert.equal(guest.guest,side);
    assert.deepEqual(guest.flashes,faces.map(f=>f<3?side:other));
    for(let i=0;i<=3;i++) {
      guest.shown=i;
      assert.equal(settle(guest,side),6-i);
      assert.equal(settle(guest,other),0-i);
    }
  }
}
console.log('PASS all 640 fair and festival replay draws, hidden rooms, clue directions and exact settlement costs.');
""")
