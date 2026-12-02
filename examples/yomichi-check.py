"""Compare a Yomichi route receipt with w9-pathfinding 0.1.3.

Install in a virtual environment with python -m pip install w9-pathfinding==0.1.3
Run python yomichi-check.py yomichi-route.json or run without arguments for all floors.
"""
import json
import sys
from pathlib import Path
from w9_pathfinding.envs import Grid
from w9_pathfinding.mapf import CBS, ReservationTable

TILES = {"A": (0, 1), "B": (1, 1), "C": (2, 1), "D": (1, 0)}
FLOORS = [("AD", "CB", 0, 4), ("AC", "CA", 0, 6), ("AC", "CA", 2, 7)]


def optimal(start, goals, closure, limit):
    board = Grid(weights=[[-1, 1, -1], [1, 1, 1]], edge_collision=True)
    reserved = ReservationTable(board)
    if closure:
        reserved.add_vertex_constraint(closure, TILES["D"])
    paths = CBS(board).mapf(
        [TILES[c] for c in start], [TILES[c] for c in goals],
        max_length=limit, max_time=5, disjoint_splitting=False, reservation_table=reserved
    )
    if not paths:
        return None
    return {"sum": sum(len(p) - 1 for p in paths), "bells": max(len(p) - 1 for p in paths)}


def setting(data):
    if data.get("mode") == "workshop":
        shutter, limit = data.get("closure"), data.get("limit")
        if type(shutter) is not int or shutter not in range(4) or type(limit) is not int or limit not in range(3, 8):
            raise ValueError("Invalid workshop setting")
        return ("AC", "CA", shutter, limit)
    level = data.get("floor")
    if type(level) is not int or level not in range(len(FLOORS)):
        raise ValueError("Unknown cavern floor")
    return FLOORS[level]


def check(data):
    start, goals, closure, limit = setting(data)
    reference = optimal(start, goals, closure, limit)
    rows = data.get("history")
    if rows is None and data.get("mode") == "workshop":
        if reference is not None:
            raise ValueError("An independent route exists within the deadline")
        return {"routeFits": False, "verified": True}
    if not isinstance(rows, list) or not 1 <= len(rows) <= limit + 1 or rows[0] != list(start):
        raise ValueError("Wrong start or deadline")
    for bell, pair in enumerate(rows):
        if not isinstance(pair, list) or len(pair) != 2 or any(p not in TILES for p in pair):
            raise ValueError("Unknown tile")
        if pair[0] == pair[1]:
            raise ValueError(f"Tile conflict at bell {bell}")
        if not bell:
            continue
        before = rows[bell - 1]
        if pair == before[::-1]:
            raise ValueError(f"Edge swap at bell {bell}")
        for i, (a, b) in enumerate(zip(before, pair)):
            left, right = TILES[a], TILES[b]
            if sum(abs(x-y) for x, y in zip(left, right)) > 1 or (a == goals[i] and a != b):
                raise ValueError(f"Illegal move at bell {bell}")
        if "D" in pair and bell == closure:
            raise ValueError(f"Closed bay at bell {bell}")
    if rows[-1] != list(goals):
        raise ValueError("The route has not delivered both cats")
    arrivals = [next(t for t, pair in enumerate(rows) if pair[i] == goals[i]) for i in range(2)]
    if reference is None or sum(arrivals) < reference["sum"]:
        raise ValueError("The route and reference solver disagree")
    return {"verified": True, "arrivals": arrivals, "sum": sum(arrivals),
            "bestSum": reference["sum"], "optimal": sum(arrivals) == reference["sum"]}


if __name__ == "__main__":
    if len(sys.argv) == 1:
        print(json.dumps([optimal(*floor) for floor in FLOORS], indent=2))
    else:
        print(json.dumps(check(json.loads(Path(sys.argv[1]).read_text())), indent=2))
