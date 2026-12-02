"""Check the exported teahouse SQLite database and the player's stamped tickets.
Usage: python3 koyomi-check.py koyomi.sqlite3 koyomi-tickets.json
No third-party packages or hosted services are required.
"""

import json
import sqlite3
import sys
from contextlib import closing
from pathlib import Path

BASE = [
    ("A", "barley", 1, 1, 8),
    ("B", "plum", 2, 6, 8),
    ("C", "yuzu", 4, 3, 6),
    ("D", "barley", 5, 3, 4),
]
QUESTS = [[(2, 2), (6, 2), (1, 0)], [(3, 3), (3, 4), (3, 5), (4, 5)]]
TEAS = ("barley", "yuzu", "plum")


def grid(notes):
    # Apply amendments in arrival order. Each snapshot keeps its older answers.
    current = [(None, None)] * 8
    result = []
    for known in range(8):
        for source, tea, logged, start, end in notes:
            if logged == known:
                for date in range(start, end):
                    current[date] = (source, tea)
        result.append(current.copy())
    return result


def check(file, record):
    if record["format"] != "koyomi-tea/1":
        raise ValueError("Unknown ticket format.")
    with closing(
        sqlite3.connect(Path(file).resolve().as_uri() + "?mode=ro", uri=True)
    ) as db:
        db.execute("PRAGMA trusted_schema=OFF")
        rows = db.execute(
            "SELECT id,tea,logged,begins,ends FROM letters ORDER BY seq"
        ).fetchall()
        if rows[:4] != BASE or len(rows) != 4 + len(record["amendments"]):
            raise ValueError("The saved mail and the database disagree.")
        for i, card in enumerate(record["amendments"]):
            tea, start, end = card["tea"], card["begin"], card["end"]
            if (
                tea not in TEAS
                or type(start) is not int
                or type(end) is not int
                or not 1 <= start < end <= 8
            ):
                raise ValueError("Invalid amendment.")
            if rows[4 + i] != (f"E{i + 1}", tea, 7, start, end):
                raise ValueError("An amendment differs from the actual ledger.")
            before, after = grid(rows[: 4 + i]), grid(rows[: 5 + i])
            changed = sum(a[1] != b[1] for a, b in zip(before[7], after[7]))
            if (
                type(card["changed"]) is not int
                or card["changed"] != changed
                or before[:7] != after[:7]
            ):
                raise ValueError(
                    "The predicted number of changed teas or the earlier history is incorrect."
                )
        snapshots = grid(rows)
        for known, row in enumerate(snapshots):
            for day, wanted in enumerate(row):
                actual = db.execute(
                    "SELECT id,tea FROM letters WHERE logged<=? AND begins<=? AND ends>? ORDER BY logged DESC,seq DESC LIMIT 1",
                    (known, day, day),
                ).fetchone()
                if (actual or (None, None)) != wanted:
                    raise ValueError("SQLite disagrees with the calendar replay.")
        tickets = record["tickets"]
        if not isinstance(tickets, list) or len(tickets) != 2:
            raise ValueError("Expected two sets of order tickets.")
        done = 0
        for batch, stops in zip(tickets, QUESTS):
            if not isinstance(batch, list) or len(batch) > len(stops):
                raise ValueError("Unexpected order ticket.")
            for ticket, (day, known) in zip(batch, stops):
                source, tea = snapshots[known][day]
                if ticket != {"day": day, "known": known, "id": source, "tea": tea}:
                    raise ValueError("A served order or its evidence is incorrect.")
                done += 1
        replay = record.get("replay")
        if replay is not None:
            args = replay["call"]["arguments"]
            if replay["call"]["name"] != "lookup_tea" or args.get("service_day") != 3:
                raise ValueError("Unknown model proposal.")
            if "known_by" not in args:
                expected = {
                    "status": "clarify",
                    "message": "Which mailbox day should Koko use?",
                }
            else:
                cutoff = args["known_by"]
                if type(cutoff) is not int or cutoff not in (3, 4, 7):
                    raise ValueError("Invalid replay cutoff.")
                source, tea = snapshots[cutoff][3]
                expected = {"status": "observed", "tea": tea, "source": source}
            if replay["result"] != expected:
                raise ValueError("Agent replay disagrees with the original mailbox.")
        view = record["inspection"]
        day, known = view["day"], view["known"]
        if any(type(x) is not int or x not in range(8) for x in (day, known)):
            raise ValueError("Unknown date.")
        if (view["id"], view["tea"]) != snapshots[known][day]:
            raise ValueError("The selected calendar cell disagrees with the ledger.")
        return f"Verified {done}/7 served tickets, {len(rows)} immutable letters, {len(rows) - 4} amendments and all 64 calendar cells."


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    try:
        print(check(sys.argv[1], json.loads(Path(sys.argv[2]).read_text())))
    except (ValueError, KeyError, TypeError, OSError, sqlite3.Error) as error:
        sys.exit(str(error))
