"""Independently check exported bins and fitted curves with SQL and SciPy."""

import argparse
from pathlib import Path
import json
import sqlite3
import numpy as np
from scipy.optimize import minimize

parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
bundle = json.loads((root / "dist/examples/sunadokei/records.json").read_text())
db = sqlite3.connect(":memory:")
db.execute("create table attempts (name,task,version,harness,minutes,score,source)")
for line in args.source.read_text().splitlines():
    r = json.loads(line)
    db.execute(
        "insert into attempts values (?,?,?,?,?,?,?)",
        (
            r["alias"],
            r["task_id"],
            r["task_version"],
            r["scaffold"],
            r["human_minutes"],
            r["score_binarized"],
            r["human_source"],
        ),
    )
names = list(bundle["models"])
tasks = db.execute(
    """
WITH rates AS (
 SELECT name, task, version, harness, minutes, SUM(score) AS wins, COUNT(*) AS tries
 FROM attempts WHERE source='baseline' AND name IN (?,?) AND score IN (0,1)
 GROUP BY name, task, version, harness, minutes
), matched AS (
 SELECT *, COUNT(*) OVER (PARTITION BY task,version,harness,minutes) AS agents FROM rates
)
SELECT name,minutes,wins,tries FROM matched WHERE agents=2
""",
    names,
).fetchall()
for name in names:
    subset = np.array([t[1:] for t in tasks if t[0] == name])
    assert len(subset) == bundle["matched"] == 162
    mins, wins, tries = subset.T
    for i, b in enumerate(bundle["models"][name]["bins"]):
        mask = np.searchsorted([15, 60, 240], mins, side="right") == i
        assert (b["tasks"], b["successes"], b["runs"]) == (
            mask.sum(),
            wins[mask].sum(),
            tries[mask].sum(),
        )
        assert abs(b["equalTaskSuccess"] - np.mean(wins[mask] / tries[mask])) < 1e-12
    X = np.column_stack([np.ones(len(mins)), np.log2(mins)])
    y = wins / tries

    def objective(coef):
        z = X @ coef
        return np.sum(np.logaddexp(0, z) - y * z)

    fit = minimize(objective, [0.0, 0.0], method="BFGS", tol=1e-8)
    exported = bundle["models"][name]["curve"]
    assert np.allclose(
        fit.x, [exported["intercept"], exported["slope"]], rtol=1e-5, atol=1e-5
    )
    print(
        "PASS", name, len(mins), "matched settings, four bins, BFGS coefficients", fit.x
    )
