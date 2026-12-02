"""Build a classroom slice of METR's historical Time Horizon 1.1 run table."""

import argparse
from bisect import bisect_right
from collections import defaultdict
import hashlib
import json
import math
from pathlib import Path
from statistics import mean
from urllib.request import urlopen

REVISION = "52cb829c7a2efb2d659285c4b1768d191d97f8d2"
URL = f"https://raw.githubusercontent.com/METR/eval-analysis-public/{REVISION}/reports/time-horizon-1-1/data/raw/runs.jsonl"
SHA256 = "609f904f4b6ae32129388da89d036e00bac511ad94223d2be1e58fc2b45b55cd"
MODELS = ("GPT-4o (Inspect)", "Claude 3.7 Sonnet (Inspect)")
BOUNDS = [15, 60, 240]


def fit_curve(tasks):
    """Two-parameter unregularized logistic fit, with one vote per matched task."""
    intercept, slope = 0.0, 0.0
    for _ in range(80):
        g0 = g1 = h00 = h01 = h11 = 0.0
        for minutes, success, count in tasks:
            x = math.log2(minutes)
            probability = 1 / (1 + math.exp(-(intercept + slope * x)))
            error = success / count - probability
            weight = probability * (1 - probability)
            g0 += error
            g1 += error * x
            h00 += weight
            h01 += weight * x
            h11 += weight * x * x
        determinant = h00 * h11 - h01 * h01
        if determinant <= 0:
            raise ValueError("Duration and outcome variation are required")
        da = (h11 * g0 - h01 * g1) / determinant
        db = (h00 * g1 - h01 * g0) / determinant
        intercept += da
        slope += db
        if max(abs(da), abs(db)) < 1e-11:
            break
    else:
        raise ArithmeticError("The fitted curve did not converge")
    if slope >= 0:
        raise ValueError("This exercise expects decreasing success with duration")
    return {"intercept": intercept, "slope": slope}


def summarize(raw):
    if hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError("The input does not match the pinned METR snapshot")
    groups = {name: defaultdict(list) for name in MODELS}
    for line in raw.splitlines():
        row = json.loads(line)
        alias = row["alias"]
        if alias not in groups or row["human_source"] != "baseline":
            continue
        if row["score_binarized"] not in (0, 1):
            continue
        key = (
            row["task_id"],
            row["task_version"],
            row["scaffold"],
            row["human_minutes"],
        )
        groups[alias][key].append(row["score_binarized"])
    shared = sorted(set.intersection(*(set(g) for g in groups.values())), key=str)
    models = {}
    for name in MODELS:
        tasks = [(k[-1], sum(groups[name][k]), len(groups[name][k])) for k in shared]
        bins = [[] for _ in range(len(BOUNDS) + 1)]
        for task in tasks:
            bins[bisect_right(BOUNDS, task[0])].append(task)
        models[name] = {
            "bins": [
                {
                    "tasks": len(rows),
                    "successes": sum(row[1] for row in rows),
                    "runs": sum(row[2] for row in rows),
                    "equalTaskSuccess": mean(
                        success / count for _, success, count in rows
                    ),
                }
                for rows in bins
            ],
            "curve": fit_curve(tasks),
        }
    return {
        "revision": REVISION,
        "sha256": SHA256,
        "matched": len(shared),
        "bounds": BOUNDS,
        "models": models,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "source",
        type=Path,
        help="Local runs.jsonl cache. Downloads a 15 MB file if missing.",
    )
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.source.exists():
        records = summarize(args.source.read_bytes())
    else:
        with urlopen(URL, timeout=90) as response:
            raw = response.read()
        records = summarize(raw)
        args.source.write_bytes(raw)
    args.output.write_text(json.dumps(records, indent=2, ensure_ascii=False) + "\n")
