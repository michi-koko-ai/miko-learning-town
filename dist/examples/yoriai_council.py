"""Run the festival council with three local JSON-lines scout processes (Python 3)."""
import argparse
import json
import subprocess
import sys
from contextlib import ExitStack
from itertools import product
from pathlib import Path

SHOWS = None
CONFIG = None
VENUES = ("plum", "reed", "moon")
MODES = ("vote", "copies", "ledger", "adaptive")


def winner(scores):
    best = max(scores)
    return VENUES[scores.index(best)] if scores.count(best) == 1 else "jury"


def award(base, pairs):
    scores = list(base)
    for venue, weight in pairs:
        scores[VENUES.index(venue)] += weight
    return winner(scores)


def worker():
    seat = json.loads(input())
    for line in sys.stdin:
        kind = json.loads(line)
        value = seat["venue"]
        if kind == "vote":
            value = award(seat["base"], [(value, seat["weight"])])
        print(json.dumps(dict(scout=seat["scout"], kind=kind, source=seat["source"], value=value)), flush=True)


def open_scouts(show, stack):
    spec = show["spec"]
    workers = []
    for i, source in enumerate(spec["owners"]):
        proc = stack.enter_context(subprocess.Popen(
            [sys.executable, "-u", __file__, "--scout"], text=True,
            stdin=subprocess.PIPE, stdout=subprocess.PIPE))
        # Close input before the process context waits for the scout to exit.
        stack.callback(proc.stdin.close)
        seat = dict(scout=i, source=source, venue=show["sealed"][source],
                    weight=spec["tickets"][source]["points"], base=spec["base"])
        proc.stdin.write(json.dumps(seat) + "\n")
        proc.stdin.flush()
        workers.append(proc)

    def ask(i, kind):
        proc = workers[i]
        proc.stdin.write(json.dumps(kind) + "\n")
        proc.stdin.flush()
        return json.loads(proc.stdout.readline())
    return ask


def possibilities(spec):
    tickets = spec["tickets"]
    return [(row, award(spec["base"], [(v, t["points"]) for v, t in zip(row, tickets)]))
            for row in product(*(t["options"] for t in tickets))]


def next_slip(worlds, owners):
    if len({decision for _, decision in worlds}) == 1:
        return 0, None
    best = (float("inf"), None)
    for source in dict.fromkeys(owners):
        groups = {}
        for world in worlds:
            groups.setdefault(world[0][source], []).append(world)
        if len(groups) > 1:
            cost = 1 + max(next_slip(group, owners)[0] for group in groups.values())
            if cost < best[0]:
                best = (cost, source)
    return best


def convene(spec, ask, mode, budget):
    worlds = possibilities(spec)
    messages = []
    for i in range(budget):
        scout = i
        if mode == "adaptive":
            _, source = next_slip(worlds, spec["owners"])
            if source is None:
                break
            scout = spec["owners"].index(source)
        msg = ask(scout, "vote" if mode == "vote" else "slip")
        messages.append(msg)
        source = msg["source"]
        weight = spec["tickets"][source]["points"]
        if msg["kind"] == "vote":
            worlds = [w for w in worlds if award(spec["base"], [(w[0][source], weight)]) == msg["value"]]
        else:
            worlds = [w for w in worlds if w[0][source] == msg["value"]]
    possible = list(dict.fromkeys(answer for _, answer in worlds))
    decision = "defer"
    if mode == "copies":
        decision = award(spec["base"], [(m["value"], spec["tickets"][m["source"]]["points"]) for m in messages])
    elif mode == "vote":
        votes = [m["value"] for m in messages]
        decision = next((v for v in votes if votes.count(v) >= 2), "defer")
    elif len(possible) == 1:
        decision = possible[0]
    return dict(messages=messages, worlds=len(worlds), possible=possible, decision=decision,
                certified=possible == [decision])


def run(shows, configs):
    results = [dict(mode=mode, budget=budget, runs=[], counts=dict.fromkeys(
        ("right", "certified", "wrong", "deferred", "replies"), 0)) for mode, budget in configs]
    for show in shows:
        with ExitStack() as stack:
            ask = open_scouts(show, stack)
            for result in results:
                run = convene(show["spec"], ask, result["mode"], result["budget"])
                counts = result["counts"]
                decision = run["decision"]
                counts["deferred" if decision == "defer" else
                       "right" if decision == show["answer"] else "wrong"] += 1
                counts["certified"] += int(run["certified"])
                counts["replies"] += len(run["messages"])
                result["runs"].append(dict(id=show["id"], answer=show["answer"], **run))
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--scout", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()
    if args.scout:
        worker()
    else:
        shows = SHOWS or json.loads(Path(__file__).with_name("yoriai-shows.json").read_text())["audit"]
        config = CONFIG or ["adaptive", 3]
        results = run(shows, product(MODES, range(4)) if args.all else [config])
        print(json.dumps(results if args.all else results[0], indent=2))
