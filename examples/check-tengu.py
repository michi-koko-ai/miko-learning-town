"""Independently check a Tengu notebook against a SQLite festival ledger.
python3 check-tengu.py tengu-notebook.json
"""

import json
import sqlite3
import sys
from pathlib import Path

STALLS = ("plum", "willow", "moon", "shell")


def check(record, stamp=False):
    floor = record["config"]["floor"]
    assert type(floor) is int and 0 <= floor <= 2
    design = "cat" if floor == 2 else "fox"
    assert record["config"]["design"] == design
    db = sqlite3.connect(":memory:")
    try:
        db.execute(
            "CREATE TABLE ledger(stall TEXT, position INTEGER, design TEXT, qty INTEGER)"
        )
        for h, stall in enumerate(STALLS):
            db.executemany(
                "INSERT INTO ledger VALUES (?,?,?,?)",
                [
                    (
                        stall,
                        j + 1,
                        ("wave", "fox", "cat")[j % 3],
                        (j * 2 + h + 1) % 7 if floor == 2 else (j + h) % 5,
                    )
                    for j in range(24)
                ],
            )
        report = record["report"]
        missing = ["moon"] if floor == 2 and record["config"]["retry"] == "none" else []
        assert report["missing"] == missing
        assert report["status"] == ("partial" if missing else "complete")
        expected = []
        for stall in STALLS:
            if stall in missing:
                continue
            units = db.execute(
                "SELECT SUM(qty) FROM ledger WHERE stall=? AND design=?",
                (stall, design),
            ).fetchone()[0]
            slips = [
                f"{stall}-{pos}"
                for (pos,) in db.execute(
                    "SELECT position FROM ledger WHERE stall=? AND design=? ORDER BY position",
                    (stall, design),
                )
            ]
            expected.append(dict(stall=stall, units=units, slips=slips))
        assert report["total"] == sum(h["units"] for h in expected)
        if record["config"]["evidence"] == "slips":
            assert report["halls"] == expected
        else:
            assert "halls" not in report
        if stamp:
            assert report["status"] == "complete" and report.get("halls") == expected
    finally:
        db.close()


def main(path):
    notebook = json.loads(path.read_text())
    assert notebook["lab"] == "Tengu Ledger Dungeon"
    assert len(notebook["stamps"]) <= 3
    for floor, record in enumerate(notebook["stamps"]):
        assert record["config"]["floor"] == floor
        check(record, stamp=True)
    if notebook["last"]:
        check(notebook["last"])
    print(
        f"PASS SQLite verified the tallies, missing stalls and slip evidence for {len(notebook['stamps'])} stamps and the saved report."
    )


if __name__ == "__main__":
    main(Path(sys.argv[1]))
