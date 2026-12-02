"""Check the published Node simulator against the corridor geometry and a rational reward oracle."""
import json
import subprocess
from fractions import Fraction
from itertools import product
from pathlib import Path

root = Path(__file__).resolve().parents[1]
discount = Fraction(4, 5)
for strategy in ("commit", "reader", "switch"):
    report = json.loads(subprocess.check_output(
        ["node", str(root / "dist/examples/geta-options.mjs"), strategy], text=True))
    rows = {(r["end"], r["wet"]): r for r in report["rows"]}
    assert len(rows) == len(report["rows"]) == 8
    for end, wet in product(range(4, 8), (False, True)):
        row = rows[end, wet]
        failure = wet and strategy == "commit"
        rewards = [-1, -1, -3, -3, -3] if failure else [-1] * (end + 2 * int(wet))
        spans = [2, end] if wet and strategy == "switch" else [len(rewards)]
        expected = sum(r * discount ** t for t, r in enumerate(rewards))
        if not failure:
            expected += 16 * discount ** len(rewards)
        assert row["status"] == ("camp" if failure else "delivered")
        assert [s["k"] for s in row["segments"]] == spans
        assert [r for s in row["segments"] for r in s["rewards"]] == rewards
        assert row["moves"] == len(rewards) and row["decisions"] == len(spans)
        assert abs(float(expected) - row["returnAtLaunch"]) < 1e-12
    print(f"PASS {strategy}: 8 matched runs, skill boundaries, primitive costs and rational discounted returns.")
