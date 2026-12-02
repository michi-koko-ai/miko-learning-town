"""Check a complete or partial Signal Box log with the Python standard library."""

import json
import sys
from graphlib import TopologicalSorter

# Iteration order breaks ties when faulty wiring readies competing actions.
ROUTES = {
    "M1": ("Michi", "A", "B"),
    "K0": ("Koko", "C", "C"),
    "M2": ("Michi", "B", "D"),
    "K1": ("Koko", "C", "B"),
    "K2": ("Koko", "B", "A"),
    "M3": ("Michi", "D", "B"),
    "M4": ("Michi", "B", "C"),
}


def dispatch(config):
    if any(
        type(config[k]) is not int or not 1 <= config[k] <= 8 for k in ("cart", "scan")
    ):
        raise ValueError("Durations must be integers from one to eight.")
    if any(type(config[k]) is not bool for k in ("bay", "gate", "barrier")):
        raise ValueError("Wire settings must be booleans.")
    prerequisites = {
        "M1": [],
        "K0": [],
        "M2": ["M1"],
        "K1": ["K0"],
        "K2": ["K1"],
        "M3": ["M2"],
        "M4": ["M3", "K1"],
    }
    if config["bay"]:
        prerequisites["K1"].append("M2")
    if config["gate"]:
        prerequisites["M3"].append("K2")
    if config["barrier"]:
        prerequisites["M2"].append("K0")
    graph = TopologicalSorter(prerequisites)
    graph.prepare()
    locations = {"Michi": "A", "Koko": "C"}
    flying = {}
    bell = 0
    while graph.is_active():
        landed = [job for job in ROUTES if flying.get(job) == bell]
        for job in landed:
            cat, _, dest = ROUTES[job]
            locations[cat] = dest
            del flying[job]
        graph.done(*landed)
        eligible = set(graph.get_ready())
        sent = []
        conflict = None
        for job, (cat, origin, dest) in ROUTES.items():
            if job not in eligible:
                continue
            other = "Koko" if cat == "Michi" else "Michi"
            occupied = {locations[other]}
            occupied.update(ROUTES[k][2] for k in flying if ROUTES[k][0] == other)
            contested = next((p for p in (origin, dest) if p in occupied), None)
            if contested:
                conflict = {"job": job, "tile": contested, "owner": other}
                break
            duration = {"K0": config["scan"], "M2": config["cart"]}.get(job, 1)
            flying[job] = bell + duration
            sent.append(job)
        yield dict(
            bell=bell,
            finished=landed,
            started=sent,
            running=list(flying),
            positions=locations.copy(),
            conflict=conflict,
        )
        if conflict or not flying:
            break
        bell = min(flying.values())


def check(log):
    if log["format"] != "yomichi-night-watch/1":
        raise ValueError("Unknown log format.")
    expected = list(dispatch(log["config"]))
    actual = log["frames"]
    if not isinstance(actual, list) or not 1 <= len(actual) <= len(expected):
        raise ValueError("Expected a nonempty prefix of a shift.")
    for frame, reference in zip(actual, expected):
        if json.dumps(frame, sort_keys=True) != json.dumps(reference, sort_keys=True):
            raise ValueError(
                f"Log disagrees with the dispatcher at bell {reference['bell']}."
            )
    end = actual[-1]
    result = (
        "gate held"
        if end["conflict"]
        else "both home"
        if len(actual) == len(expected)
        else "shift in progress"
    )
    return f"Verified {len(actual)} event frames through bell {end['bell']} · {result}"


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python3 night-watch-check.py night-watch-log.json")
    try:
        with open(sys.argv[1], encoding="utf-8") as stream:
            print(check(json.load(stream)))
    except (OSError, KeyError, ValueError, TypeError) as error:
        sys.exit(str(error))
