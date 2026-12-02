"""Active learning of a resettable pastry tool. All state is synthetic and local."""

from collections import deque
import json
import sys
from functools import cache
from itertools import product

ACTIONS = ("shell", "fill", "press")
# Empty tray, open shell, filled shell, finished wafer.
KITCHEN = ((1, 0, 0), (1, 2, 0), (1, 2, 3), (1, 3, 3))
READY = {3}


def walk(machine, word):
    state = 0
    for symbol in word:
        state = machine[state][ACTIONS.index(symbol)]
    return state


@cache
def query(word):
    return walk(KITCHEN, word) in READY


def distinguish(left, accept_left, right, accept_right):
    queue = deque([(0, 0, ())])
    visited = {(0, 0)}
    while queue:
        i, j, word = queue.popleft()
        if (i in accept_left) != (j in accept_right):
            return word
        for k, action in enumerate(ACTIONS):
            pair = (left[i][k], right[j][k])
            if pair not in visited:
                visited.add(pair)
                queue.append((*pair, word + (action,)))
    return None


def learn():
    access = [()]
    tests = [()]
    history = []

    def row(word):
        return tuple(query(word + suffix) for suffix in tests)

    while True:
        lower = list(dict.fromkeys(s + (a,) for s in access for a in ACTIONS))
        unclosed = next(
            (s for s in lower if row(s) not in {row(t) for t in access}), None
        )
        if unclosed is not None:
            access.append(unclosed)
            continue
        new_test = next(
            (
                (a,) + e
                for s, t in product(access, repeat=2)
                if row(s) == row(t)
                for a in ACTIONS
                for e in tests
                if query(s + (a,) + e) != query(t + (a,) + e)
            ),
            None,
        )
        if new_test is not None:
            tests.append(new_test)
            continue
        representatives = list({row(s): s for s in reversed(access)}.values())
        representatives.remove(())
        representatives.insert(0, ())
        indexes = {row(s): i for i, s in enumerate(representatives)}
        machine = [
            tuple(indexes[row(s + (a,))] for a in ACTIONS) for s in representatives
        ]
        accepted = {i for i, s in enumerate(representatives) if query(s)}
        counterexample = distinguish(KITCHEN, READY, machine, accepted)
        history.append((len(machine), counterexample))
        if counterexample is None:
            return machine, accepted, tests, history
        for i in range(1, len(counterexample) + 1):
            prefix = counterexample[:i]
            if prefix not in access:
                access.append(prefix)


def completion(machine, ready, state):
    queue = deque([(state, ())])
    seen = {state}
    while queue:
        current, path = queue.popleft()
        if current in ready:
            return path
        for index, action in enumerate(ACTIONS):
            successor = machine[current][index]
            if successor not in seen:
                seen.add(successor)
                queue.append((successor, path + (action,)))
    return None


def agent(machine, ready, journal, budget, recall):
    observed = walk(KITCHEN, journal) in READY
    memory = walk(machine, journal) if recall else 0
    future = () if observed else completion(machine, ready, memory)
    receipts = []
    for action in (future or ())[:budget]:
        journal = journal + (action,)
        observed = walk(KITCHEN, journal) in READY
        receipts.append((action, observed))
        if observed:
            break
    return receipts, observed


def verify_ticket(ticket):
    chart = ticket["chart"]
    machine = chart["rows"]
    ready = {i for i, v in enumerate(chart["ready"]) if v}
    past = tuple(ticket["history"])
    budget = ticket["budget"]
    recall = ticket["recall"]
    if (
        ticket["version"] != 1
        or len(machine) != 4
        or len(chart["ready"]) != 4
        or any(type(v) is not bool for v in chart["ready"])
        or any(
            len(row) != 3 or any(type(i) is not int or i not in range(4) for i in row)
            for row in machine
        )
    ):
        raise ValueError("Invalid recipe diagram")
    if (
        type(recall) is not bool
        or type(budget) is not int
        or budget not in (1, 2, 3)
        or len(past) > 18
        or any(a not in ACTIONS for a in past)
    ):
        raise ValueError("Invalid guest order")
    start = walk(machine, past) if recall else 0
    plan = () if walk(KITCHEN, past) in READY else completion(machine, ready, start)
    logs, done = agent(machine, ready, past, budget, recall)
    expected = {
        "initial": start,
        "plan": list(plan) if plan is not None else None,
        "log": [
            {"action": a, "lamp": "Ready" if lamp else "Waiting"} for a, lamp in logs
        ],
        "served": done,
    }
    panel = []
    for mode in [False, True]:
        cases = [
            agent(machine, ready, seq, budget, mode)
            for n in range(5)
            for seq in product(ACTIONS, repeat=n)
        ]
        panel.append(
            {
                "recall": mode,
                "served": sum(done for _, done in cases),
                "calls": sum(len(log) for log, _ in cases),
                "total": len(cases),
            }
        )
    if json.dumps([expected, panel], sort_keys=True) != json.dumps(
        [ticket["run"], ticket["panel"]], sort_keys=True
    ):
        raise ValueError("Changed wafer shift")
    print("Verified the guest and 242 planner runs using Python.")


if __name__ == "__main__":
    if len(sys.argv) == 2:
        with open(sys.argv[1], encoding="utf8") as stream:
            verify_ticket(json.load(stream))
    else:
        fitted, ready, suffix, history = learn()
        print("States:", len(fitted), "membership queries:", query.cache_info().misses)
        print("Hypotheses and counterexamples:", history)
        print("Distinguishing tails:", suffix)
        assert distinguish(KITCHEN, READY, fitted, ready) is None
        print("No reachable pair disagrees.")
