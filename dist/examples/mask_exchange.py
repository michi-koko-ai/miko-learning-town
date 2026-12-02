"""Run with Python 3.10+ and SciPy. Prints deterministic JSON for the festival."""

from itertools import permutations, product
import json

import scipy
from scipy.optimize import linear_sum_assignment

MARKETS = {
    "lantern": [[9, 8], [9, 1]],
    "echo": [[1, 1, 0], [1, 1, 0], [1, 1, 0]],
    "moon": [[3, 5, 4], [6, 9, 8], [2, 5, 7]],
}


def exact(values):
    rows, jobs = linear_sum_assignment(values, maximize=True)
    return sum(values[r][j] for r, j in zip(rows, jobs))


def exchange(values, epsilon_q, order):
    n = len(values)
    prices = [0] * n
    owners = [None] * n
    waiting = list(order)
    seen = {}
    trace = []
    cycle = None
    while waiting:
        state = (tuple(prices), tuple(owners), tuple(waiting))
        if state in seen:
            cycle = [seen[state], len(trace)]
            break
        seen[state] = len(trace)
        cat = waiting.pop(0)
        net = [4 * v - p for v, p in zip(values[cat], prices)]
        best = net.index(max(net))
        second = max(v for j, v in enumerate(net) if j != best)
        previous = owners[best]
        prices[best] += net[best] - second + epsilon_q
        owners[best] = cat
        if previous is not None:
            waiting.append(previous)
        trace.append([cat, best, prices[best], previous])
    score = None if waiting else sum(values[i][j] for j, i in enumerate(owners))
    opt = exact(values)
    if score is not None:
        bound_q = sum(prices) + sum(
            max(4 * val - p for val, p in zip(row, prices)) for row in values
        )
        assert score * 4 <= opt * 4 <= bound_q <= score * 4 + n * epsilon_q
    return dict(
        order=order,
        epsilonQ=epsilon_q,
        trace=trace,
        cycle=cycle,
        score=score,
        optimum=opt,
    )


def experiment():
    cases = {}
    for name, values in MARKETS.items():
        cases[name] = [
            exchange(values, step, order)
            for order in permutations(range(len(values)))
            for step in (0, 1, 4, 12)
        ]
    for entries in product((0, 1), repeat=9):
        values = [entries[i : i + 3] for i in (0, 3, 6)]
        report = exchange(values, 1, (0, 1, 2))
        assert report["score"] == report["optimum"]
    return {
        "solver": "scipy.optimize.linear_sum_assignment",
        "version": scipy.__version__,
        "binaryMarkets": 512,
        "cases": cases,
    }


if __name__ == "__main__":
    print(json.dumps(experiment(), indent=2))
