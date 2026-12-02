"""Local Dyna-Q / Dyna-Q+ experiment in a tiny Japanese delivery town."""

import math
import sys
import json
from collections import deque

WIDTH, HEIGHT = 7, 5
START, GOAL = 31, 6
MOVES = ((0, -1), (1, 0), (0, 1), (-1, 0))


class Random:
    def __init__(self, seed):
        self.x = seed

    def sample(self):
        x = self.x
        x ^= (x << 13) & 0xFFFFFFFF
        x ^= x >> 17
        x ^= (x << 5) & 0xFFFFFFFF
        self.x = x & 0xFFFFFFFF
        return self.x / 4294967296

    def pick(self, items):
        return items[int(self.sample() * len(items))]


def travel(s, a, layout):
    x, y = s % WIDTH, s // WIDTH
    dx, dy = MOVES[a]
    nx, ny = x + dx, y + dy
    if not (0 <= nx < WIDTH and 0 <= ny < HEIGHT):
        return s, 0
    if ny == 2 and nx not in layout:
        return s, 0
    n = ny * WIDTH + nx
    return n, int(n == GOAL)


def crossings(change, after):
    if change == "shortcut":
        return (0, 5) if after else (0,)
    if change == "closure":
        return (0,) if after else (0, 5)
    return (0,)


def run(mode, seed, change="shortcut", steps=1600, shift=800, backups=12, k=0.003):
    policy = Random(seed + 11939)
    planner = Random(seed + 20983)
    q = [[0.0] * 4 for _ in range(WIDTH * HEIGHT)]
    model = {}
    states = []
    current = START
    earlier = after = 0
    new_bridge = None
    stale = defaults = default_misses = 0
    planning = 0

    def update(s, a, n, r):
        q[s][a] += 0.3 * (r + (0.95 * max(q[n]) if n != GOAL else 0) - q[s][a])

    for t in range(1, steps + 1):
        layout = crossings(change, t > shift)
        vals = q[current]
        if policy.sample() < 0.1:
            a = policy.pick(range(4))
        else:
            a = policy.pick([a for a, v in enumerate(vals) if v == max(vals)])
        n, r = travel(current, a, layout)
        if (
            change == "shortcut"
            and t > shift
            and new_bridge is None
            and n == 2 * WIDTH + 5
            and n != current
        ):
            new_bridge = t - shift
        update(current, a, n, r)
        if current not in model:
            states.append(current)
            model[current] = (
                {a: (current, 0, 0) for a in range(4)}
                if mode in ("default", "plus")
                else {}
            )
        model[current][a] = (n, r, t)
        for _ in range(0 if mode == "real" else backups):
            s = planner.pick(states)
            act = planner.pick(list(model[s]))
            imagined, reward, last = model[s][act]
            # The audit reads the board after selection. The learner cannot see this check.
            disagreement = travel(s, act, layout) != (imagined, reward)
            stale += int(last > 0 and disagreement)
            defaults += int(last == 0)
            default_misses += int(last == 0 and disagreement)
            bonus = k * math.sqrt(t - last) if mode in ("seen_bonus", "plus") else 0
            update(s, act, imagined, reward + bonus)
            planning += 1
        if t > shift:
            after += r
        else:
            earlier += r
        current = START if r else n
    return {
        "before": earlier,
        "after": after,
        "first_use": new_bridge,
        "stale_simulations": stale,
        "untested_simulations": defaults,
        "wrong_defaults": default_misses,
        "planning": planning,
    }


def search(s, model):
    queue = deque([(s, ())])
    seen = {s}
    while queue:
        at, route = queue.popleft()
        if at == GOAL:
            return route
        for a in range(4):
            n = model[at, a][0]
            if n not in seen:
                seen.add(n)
                queue.append((n, route + (a,)))
    return ()


JOBS = [
    ("Dawn shortcut", False, True, 8, 31),
    ("Evening closure", True, False, 18, 31),
    ("West market", False, False, 13, 31),
    ("Open footbridge", True, True, 7, 31),
    ("Kappa’s riverbank", False, True, 4, 26),
    ("Moth’s west stall", False, False, 12, 24),
    ("Lantern pickup", True, False, 16, 25),
]
MODES = ["real", "dyna", "seen_bonus", "default", "plus"]


def serve(job, probe, repair):
    name, old, live, budget, cell = job

    def make_map(open_bridge):
        layout = (0, 5) if open_bridge else (0,)
        return {(s, a): travel(s, a, layout) for s in range(35) for a in range(4)}

    ledger = make_map(old)
    layout = (0, 5) if live else (0,)
    route = list(search(cell, ledger))
    total = len(route)
    idea = probe and total > budget and not old
    if idea:
        route = list(search(cell, make_map(True)))
    log = []
    while route and len(log) < budget:
        a = route.pop(0)
        predicted = ledger[cell, a][0]
        n, reward = travel(cell, a, layout)
        log.append(
            dict(
                from_cell=cell,
                action=a,
                predicted=predicted,
                actual=n,
                delivered=reward,
            )
        )
        log[-1]["from"] = log[-1].pop("from_cell")
        ledger[cell, a] = (n, reward)
        rejected = idea and cell == 26 and a == 0 and n == cell
        cell = n
        if reward:
            break
        if predicted != n or rejected:
            if not repair:
                break
            route = list(search(cell, ledger))
    return dict(
        name=name,
        original=total,
        hypothetical=idea,
        served=cell == GOAL,
        calls=len(log),
        log=log,
    )


def reproduce(opts, probe, repair):
    if (
        type(probe) is not bool
        or type(repair) is not bool
        or type(opts["seed"]) is not int
        or not 1 <= opts["seed"] <= 999
        or opts["change"] not in ("shortcut", "closure", "steady")
        or opts["backups"] not in (0, 5, 12, 24)
        or opts["bonus"] not in (0, 0.001, 0.003, 0.006)
    ):
        raise ValueError("Invalid study choices")
    return dict(
        version=1,
        options=opts,
        probe=probe,
        repair=repair,
        fleet=[serve(job, probe, repair) for job in JOBS],
        race={
            mode: run(
                mode,
                opts["seed"],
                opts["change"],
                backups=opts["backups"],
                k=opts["bonus"],
            )
            for mode in MODES
        },
    )


if __name__ == "__main__":
    if len(sys.argv) == 2:
        with open(sys.argv[1], encoding="utf-8") as stream:
            ticket = json.load(stream)
        if json.dumps(ticket, sort_keys=True) != json.dumps(
            reproduce(ticket["options"], ticket["probe"], ticket["repair"]),
            sort_keys=True,
        ):
            raise ValueError("Changed courier ticket")
        print("Seven dispatches and five training runs independently verified.")
    else:
        result = reproduce(
            dict(seed=1, change="shortcut", backups=12, bonus=0.003), True, True
        )
        print([(r["name"], r["served"], r["calls"]) for r in result["fleet"]])
        print(result["race"])
