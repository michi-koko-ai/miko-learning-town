"""Read the print house's seven cases through SQLite. Python standard library."""

import json
import sqlite3
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

CASES = [
    ("Sparrow at the gate", "P17", "interrupted", True, [], True, "empty"),
    ("Ink before the bell", "P17", "interrupted", True, ["P17"], True, "printed"),
    ("Press still humming", "P17", "stopping", False, [], True, "pending"),
    ("Two cards for Koko", "P17", "interrupted", True, ["P18"], True, "empty"),
    (
        "Lantern desk’s closed drawer",
        "P18",
        "interrupted",
        True,
        ["P18"],
        False,
        "unknown",
    ),
    ("Early signed card", "P18", "stopping", False, ["P18"], True, "printed"),
    ("Fox’s quiet rack", "P18", "interrupted", True, ["P17"], True, "empty"),
]


def exercise_commits(file):
    # A reader and writer share an actual on-disk ledger. Only this disposable
    # game database is used. The worker may fail after the transaction commits.
    with sqlite3.connect(file) as writer, sqlite3.connect(file) as reader:
        writer.execute("CREATE TABLE cards (job TEXT PRIMARY KEY)")
        writer.execute("INSERT INTO cards VALUES ('P17')")
        before = reader.execute("SELECT count(*) FROM cards").fetchone()[0]
        writer.commit()
        try:
            raise InterruptedError("Tool stopped before sending its reply")
        except InterruptedError:
            writer.rollback()
        after = reader.execute("SELECT count(*) FROM cards").fetchone()[0]
        assert (before, after) == (0, 1)
        return before, after


def night(rule):
    keys = {"checkTray", "matchOrder", "waitIdle"}
    if set(rule) != keys or any(type(rule[k]) is not bool for k in keys):
        raise ValueError("Invalid desk rule")
    results = []
    with sqlite3.connect(":memory:") as db:
        db.execute("CREATE TABLE tray (job TEXT PRIMARY KEY)")
        for name, target, turn, idle, prints, online, expected in CASES:
            with db:
                db.execute("DELETE FROM tray")
                db.executemany(
                    "INSERT INTO tray VALUES (?)", [(job,) for job in prints]
                )
            if not rule["checkTray"]:
                answer = "empty" if turn == "interrupted" else "pending"
                read = "Turn status only"
            elif not online:
                answer, read = "unknown", "Tray lookup unavailable"
            else:
                sql = "SELECT job FROM tray"
                if rule["matchOrder"]:
                    found = db.execute(sql + " WHERE job = ?", (target,)).fetchall()
                else:
                    found = db.execute(sql).fetchall()
                if found:
                    answer = "printed"
                    read = "Tray returned " + ", ".join(
                        "INK-" + job for (job,) in found
                    )
                else:
                    answer = "pending" if rule["waitIdle"] and not idle else "empty"
                    read = "No matching receipt. Tool " + (
                        "idle." if idle else "still active."
                    )
            results.append(
                dict(
                    job=name,
                    order=target,
                    answer=answer,
                    read=read,
                    correct=answer == expected,
                )
            )
    return results


if __name__ == "__main__":
    with TemporaryDirectory() as tmp:
        before, after = exercise_commits(Path(tmp) / "tray.db")
        print(
            f"Independent reader saw {before} cards before commit and {after} after the interrupted reply."
        )
    if len(sys.argv) > 1:
        shift = json.loads(Path(sys.argv[1]).read_text())
        if shift["version"] != 1 or shift["results"] != night(shift["rule"]):
            raise ValueError("Changed night-shift results")
        print("SQLite independently reproduced the seven service reports.")
