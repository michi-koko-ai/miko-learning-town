"""Replay Minamo with Python 3. Every value is kept as a rational number.

The planner uses backward induction over (dock, remaining strokes). The ledger
separately enumerates completed voyages and checks their final receipts.
"""

import argparse
import itertools
import json
from fractions import Fraction
from functools import lru_cache

SETTINGS = None
DEFAULT = dict(start=0, horizon=6, discount=10, bonus=14, terminal="clear")
UNIT = 100_000_000
OBJECTIVES = ("base", "ring", "shaped")


def race(settings):
    start, horizon = settings["start"], settings["horizon"]
    gamma = Fraction(settings["discount"], 10)

    def neighbors(p):
        return [(d, n) for d, n in (("W", p - 1), ("E", p + 1)) if 0 <= n <= 3]

    def award(old, new, left):
        end = new == 3 or left == 1
        phi = 0 if end and settings["terminal"] == "clear" else new - 3
        fare = 9 if new == 3 else -1
        return (
            fare,
            fare + settings["bonus"] * (new == 1),
            fare + gamma * phi - (old - 3),
        )

    @lru_cache(None)
    def plan(pos, left, objective):
        if pos == 3 or left == 0:
            return Fraction(0), ("",)
        choices = []
        for move, dest in neighbors(pos):
            remaining, tails = plan(dest, left - 1, objective)
            value = award(pos, dest, left)[objective] + gamma * remaining
            choices.append((value, tuple(move + s for s in tails)))
        highest = max(v for v, _ in choices)
        return highest, tuple(s for v, paths in choices if v == highest for s in paths)

    def units(x):
        scaled = x * UNIT
        assert int(scaled) == scaled
        return int(scaled)

    routes = []

    def visit(pos, moves, values):
        if pos == 3 or len(moves) == horizon:
            routes.append(
                dict(
                    moves=moves,
                    won=pos == 3,
                    **dict(zip(OBJECTIVES, map(units, values))),
                )
            )
            return
        for direction, dest in neighbors(pos):
            discounted = gamma ** len(moves)
            rewards = award(pos, dest, horizon - len(moves))
            visit(
                dest,
                moves + direction,
                tuple(v + discounted * r for v, r in zip(values, rewards)),
            )

    visit(start, "", (0, 0, 0))
    best = {}
    for i, objective in enumerate(OBJECTIVES):
        value, paths = plan(start, horizon, i)
        best[objective] = dict(points=units(value), moves=paths)

    def sign(x):
        return (x > 0) - (x < 0)

    changed = [
        (a["moves"], b["moves"])
        for a, b in itertools.combinations(routes, 2)
        if sign(a["base"] - b["base"]) != sign(a["shaped"] - b["shaped"])
    ]
    offsets = [r["shaped"] - r["base"] for r in routes]
    return dict(
        rows=routes,
        best=best,
        min=min(offsets),
        max=max(offsets),
        changed=len(changed),
        witness=changed[0] if changed else None,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true")
    args = parser.parse_args()
    if args.all:
        configs = (
            dict(start=s, horizon=h, discount=g, bonus=b, terminal=t)
            for s, h, g, b, t in itertools.product(
                (0, 1), (4, 6, 8), (8, 9, 10), (0, 4, 14), ("clear", "carry")
            )
        )
        result = [race(c) for c in configs]
    else:
        result = race(SETTINGS or DEFAULT)
    print(json.dumps(result))
