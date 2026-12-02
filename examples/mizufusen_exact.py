"""Grade a downloaded hook plan using exact fractions and all possible plans."""

from fractions import Fraction
from itertools import product
from pathlib import Path
import json
import sys

# Each hook is (known rate, prior catch units, prior slip units).
COTTON = (Fraction(11, 20), 0, 0)
REED = (None, 1, 1)
ROOMS = [(1, (COTTON, REED)), (2, (COTTON, REED)), (3, ((None, 2, 2), REED))]


def score(level, plan):
    """Sum the probability times the catch count at every leaf."""
    turns, arms = ROOMS[level]
    value = Fraction()
    for events in product([True, False], repeat=turns):
        guesses = list(arms)
        probability = Fraction(1)
        node = 0
        for caught in events:
            hook = plan[node]
            known, yes, no = guesses[hook]
            p = Fraction(yes, yes + no) if known is None else known
            probability *= p if caught else (1 - p)
            if known is None:
                guesses[hook] = (None, yes + int(caught), no + int(not caught))
            node = 2 * node + (1 if caught else 2)
        value += probability * sum(events)
    return value


def grade(level, plan):
    if type(level) is not int or not 0 <= level < len(ROOMS):
        raise ValueError("Unknown room")
    nodes = 2 ** ROOMS[level][0] - 1
    if len(plan) != nodes or any(type(v) is not int or v not in (0, 1) for v in plan):
        raise ValueError("The branch program needs one hook at every node")
    scores = [score(level, candidate) for candidate in product([0, 1], repeat=nodes)]
    return score(level, plan), max(scores), len(scores)


if __name__ == "__main__":
    report = json.loads(Path(sys.argv[1]).read_text())
    if report.get("version") != 1:
        raise ValueError("Unknown plan format")
    actual, best, tested = grade(report["level"], report["plan"])
    print(f"Your plan {actual} · best {best} expected catches · {tested} plans checked")
