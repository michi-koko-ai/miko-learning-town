"""Rebuild the Yukimi score bins with Python 3. Read only the pinned public run files."""

import argparse
from collections import Counter, defaultdict
import hashlib
import json
from math import comb
from pathlib import Path
from urllib.request import urlopen

REVISION = "59a200c6d575d595120f1cb70fea53cef0632f6b"
FILES = [
    (
        "gpt-4o",
        "GPT-4o",
        "e9e6c0297660c537f83d4fd9c476ce7a9a86ecd2784874b7bfc13be598e37bfa",
    ),
    (
        "sonnet-35-new",
        "Claude 3.5 Sonnet (Oct 2024)",
        "fe62fcd514b855b36f156dd4c3c7748597b392b006aff739b53337a9f3ba94d1",
    ),
]


def summarize(raw):
    tasks = defaultdict(dict)
    for row in json.loads(raw):
        trials = tasks[row["task_id"]]
        trial, reward = row["trial"], row["reward"]
        if trial in trials or reward not in (0.0, 1.0):
            raise ValueError("Expected a unique trial and a binary reward")
        trials[trial] = int(reward)
    trial_ids = set(next(iter(tasks.values())))
    if any(set(trials) != trial_ids for trials in tasks.values()):
        raise ValueError("Each task must cover the same trial IDs")
    n = len(trial_ids)
    bins = Counter(sum(trials.values()) for trials in tasks.values())
    # Each task contributes equally. Count subsets of its own trials.
    scores = []
    for k in range(1, n + 1):
        denominator = len(tasks) * comb(n, k)
        any_count = sum(
            count * (comb(n, k) - comb(n - c, k)) for c, count in bins.items()
        )
        all_count = sum(count * comb(c, k) for c, count in bins.items())
        scores.append(dict(k=k, any=any_count, all=all_count, total=denominator))
    return dict(
        trials=n, tasks=len(tasks), bins=[bins[c] for c in range(n + 1)], scores=scores
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--directory", type=Path, help="Read MODEL-airline.json from this directory."
    )
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    models = []
    for key, name, digest in FILES:
        filename = f"{key}-airline.json"
        entry = f"historical_trajectories/{filename}"
        source = f"https://github.com/sierra-research/tau-bench/blob/{REVISION}/{entry}"
        if args.directory:
            data = (args.directory / filename).read_bytes()
        else:
            with urlopen(
                f"https://raw.githubusercontent.com/sierra-research/tau-bench/{REVISION}/{entry}",
                timeout=45,
            ) as res:
                data = res.read()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError("Historical artifact checksum differs")
        models.append(
            dict(key=key, name=name, source=source, sha256=digest, **summarize(data))
        )
    result = json.dumps(dict(revision=REVISION, models=models), indent=2) + "\n"
    if args.out:
        args.out.write_text(result)
    else:
        print(result, end="")


if __name__ == "__main__":
    main()
