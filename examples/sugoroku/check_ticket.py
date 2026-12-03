"""Replay a downloaded courtyard postcard and verify both scores."""

import argparse
import json
from pathlib import Path
from paired_walks import move

ORDERS = {"ink": (0, 12, 2), "bridge": (0, 3, 6), "apprentice": (9, 17, 6)}


def confirm(condition, message):
    if not condition:
        raise ValueError(message)


def verify(ticket):
    confirm(ticket["version"] == 1, "Unknown ticket version")
    start, goal, limit = ORDERS[ticket["order"]]
    confirm(
        (start, goal) == (ticket["start"], ticket["guestGoal"]), "Guest ticket changed"
    )
    moves = ticket["moves"]
    confirm(0 < len(moves) <= limit, "Invalid number of moves")
    s = start
    endpoints = []
    for entry in moves:
        a = entry["a"]
        confirm(type(a) is int and 0 <= a < 4, "Unknown action")
        confirm(entry["from"] == s and s != goal, "Invalid starting square")
        x, y = move((s % 5, s // 5), a)
        s = 5 * y + x
        confirm(entry["to"] == s, "Recorded endpoint does not follow the walk")
        endpoints.append(s)
    confirm(s == goal or len(moves) == limit, "Original ticket ended early")
    confirm(ticket["delivered"] is (s == goal), "Original guest score changed")
    sample = ticket["practice"]
    index = sample["moveIndex"]
    confirm(type(index) is int and 0 <= index < len(moves), "Unknown sample index")
    confirm(
        sample["goal"] != goal and sample["goal"] in endpoints[index:],
        "Practice goal was not reached on or after this move",
    )
    confirm(
        type(sample["reward"]) is int
        and sample["reward"] == int(endpoints[index] == sample["goal"]),
        "Practice reward disagrees with the selected move",
    )
    return {"delivered": s == goal, "practiceReward": sample["reward"]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("postcard", type=Path)
    try:
        print(json.dumps(verify(json.loads(parser.parse_args().postcard.read_text()))))
    except (KeyError, TypeError, ValueError) as exc:
        raise SystemExit(f"Invalid postcard: {exc}") from None
