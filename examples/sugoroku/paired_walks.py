"""Pair equal-update tabular goal-conditioned learners on recorded walks."""

from collections import deque
import random
import argparse
import json
from pathlib import Path

MAP = ("....#", ".#...", "...#.", "#....")
cells = [(x, y) for y, row in enumerate(MAP) for x, c in enumerate(row) if c == "."]
steps = [(0, -1), (1, 0), (0, 1), (-1, 0)]


def move(s, a):
    x, y = s
    dx, dy = steps[a]
    nxt = (x + dx, y + dy)
    return nxt if nxt in cells else s


def shortest(start):
    d = {start: 0}
    q = deque([start])
    while q:
        s = q.popleft()
        for a in range(4):
            nxt = move(s, a)
            if nxt not in d:
                d[nxt] = d[s] + 1
                q.append(nxt)
    return d


def moves_for(seed, episodes):
    rng = random.Random(seed)
    tape = []
    for _ in range(episodes):
        s, g = rng.sample(cells, 2)
        turns = []
        for _ in range(6):
            a = rng.randrange(4)
            nxt = move(s, a)
            turns.append((s, a, nxt))
            s = nxt
            if s == g:
                break
        tape.append((g, turns))
    return tape


def train(tape, seed, hindsight):
    rng = random.Random(seed + 10000)
    q = {}
    updates = 0

    def learn(s, a, nxt, g):
        nonlocal updates
        updates += 1
        old = q.get((s, g, a), 0)
        target = (
            1
            if nxt == g
            else 0.9 * max(q.get((nxt, g, action), 0) for action in range(4))
        )
        q[s, g, a] = old + 0.5 * (target - old)

    choices = [(g, turns, i) for g, turns in tape for i in range(len(turns))]
    for _ in range(4 * len(choices)):
        g, turns, i = rng.choice(choices)
        s, a, nxt = turns[i]
        use_alternative = rng.random() < 0.75
        future = rng.randrange(i, len(turns))
        target_goal = turns[future][2] if hindsight and use_alternative else g
        learn(s, a, nxt, target_goal)
    return q, updates


def evaluate(q):
    score = 0
    count = 0
    for start in cells:
        for goal, d in shortest(start).items():
            if not 1 <= d <= 6:
                continue
            count += 1
            s = start
            for _ in range(6):
                a = max(range(4), key=lambda a: q.get((s, goal, a), 0))
                s = move(s, a)
                if s == goal:
                    score += 1
                    break
    return score, count


def policy_record(q):
    # Goal-major, then state-major. Only walkable cells have entries.
    actions = "".join(
        str(max(range(4), key=lambda a: q.get((s, g, a), 0)))
        for g in cells
        for s in cells
    )
    wins, eligible = evaluate(q)
    return {"wins": wins, "eligible": eligible, "actions": actions}


def experiment():
    records = []
    for n in (20, 60, 120):
        for seed in range(8):
            tape = moves_for(seed, n)
            q1, u1 = train(tape, seed, False)
            q2, u2 = train(tape, seed, True)
            assert u1 == u2
            records.append(
                {
                    "episodes": n,
                    "seed": seed,
                    "updates": u1,
                    "original": policy_record(q1),
                    "future": policy_record(q2),
                }
            )
    return {
        "map": list(MAP),
        "cells": [x + 5 * y for x, y in cells],
        "records": records,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "output",
        type=Path,
        help="Where to save the trained policies and evaluation counts.",
    )
    args = parser.parse_args()
    args.output.write_text(json.dumps(experiment(), indent=2) + "\n")
