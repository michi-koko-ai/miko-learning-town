"""Run the clockwork courier against eight local SQLite tickets.

python3 karakuri_courier.py        prints every receipt with the selected gears
python3 karakuri_courier.py --all  compares all sixteen configurations
"""

import argparse
from itertools import product
import json
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory

SETTINGS = None
OPTIONS = {
    "model": ("lookup", "old"),
    "dispatch": ("run", "echo"),
    "memory": ("save", "drop"),
    "verify": ("tag", "paint"),
}
STANDARD = {key: values[0] for key, values in OPTIONS.items()}
# ticket, wanted serial, paint, previous drawer, today's register, drawer contents, shift
TICKETS = {
    "fan": (
        "A12",
        "F12",
        "red",
        "Plum",
        "Pine",
        [("Pine", "F12", "red"), ("Plum", "F02", "white")],
        False,
    ),
    "mask": (
        "B31",
        "M31",
        "white",
        "Pine",
        "Willow",
        [("Willow", "M31", "white")],
        False,
    ),
    "bell": ("C07", "B07", "gold", "Plum", "Plum", [("Plum", "B07", "gold")], False),
    "drum": ("D22", "D22", "red", "Pine", "Willow", [("Willow", "D22", "red")], True),
    "kite": ("E18", "K18", "green", "Willow", "Pine", [("Pine", "K18", "green")], True),
    "twin": ("F16", "F16", "red", "Plum", "Plum", [("Plum", "F61", "red")], False),
    "lamp": ("G44", "L44", "gold", "Pine", "Willow", [("Willow", "L24", "gold")], True),
    "blank": ("H03", "H03", "blue", "Pine", None, [], False),
}


def deliver(path, ticket_id, serial, paint, old, restart, gears):
    db = sqlite3.connect(path)
    try:
        drawer = old
        if gears["model"] == "lookup":
            if gears["dispatch"] == "echo":
                return "handoff", "no-read"
            (drawer,) = db.execute(
                "select drawer from register where ticket=?", (ticket_id,)
            ).fetchone()
            if drawer is None:
                return "handoff", "unlisted"
        if restart:
            db.execute(
                "insert into cases values(?,?)",
                (ticket_id, drawer if gears["memory"] == "save" else None),
            )
            db.commit()
            db.close()
            db = sqlite3.connect(path)
            (drawer,) = db.execute(
                "select drawer from cases where ticket=?", (ticket_id,)
            ).fetchone()
            if drawer is None:
                return "handoff", "lost-clue"
        item = db.execute(
            "select tag, paint from drawers where name=?", (drawer,)
        ).fetchone()
        if item is None:
            return "handoff", "empty"
        tag, colour = item
        matches = tag == serial if gears["verify"] == "tag" else colour == paint
        if not matches:
            return "handoff", "mismatch"
        db.execute("insert into receipts values(?,?)", (ticket_id, tag))
        db.commit()
        return "returned", tag
    finally:
        db.close()


def audit(gears):
    results = {}
    for name, (
        ticket_id,
        serial,
        paint,
        old,
        current,
        items,
        restart,
    ) in TICKETS.items():
        with TemporaryDirectory() as directory:
            path = Path(directory, "shop.db")
            db = sqlite3.connect(path)
            try:
                db.executescript(
                    "create table register(ticket text primary key, drawer text);"
                    "create table drawers(name text primary key, tag text, paint text);"
                    "create table cases(ticket text primary key, drawer text);"
                    "create table receipts(ticket text primary key, tag text);"
                )
                db.execute("insert into register values(?,?)", (ticket_id, current))
                db.executemany("insert into drawers values(?,?,?)", items)
                db.commit()
                status, reason = deliver(
                    path, ticket_id, serial, paint, old, restart, gears
                )
                receipt = db.execute(
                    "select tag from receipts where ticket=?", (ticket_id,)
                ).fetchone()
                actual = (
                    {"status": "returned", "value": receipt[0]}
                    if receipt
                    else {
                        "status": "handoff",
                        "value": reason if status == "handoff" else "missing-receipt",
                    }
                )
                expected_tag = db.execute(
                    "select d.tag from drawers d join register r on d.name=r.drawer where r.ticket=? and d.tag=?",
                    (ticket_id, serial),
                ).fetchone()
                expected = (
                    {"status": "returned", "value": expected_tag[0]}
                    if expected_tag
                    else {
                        "status": "handoff",
                        "value": "unlisted" if current is None else "mismatch",
                    }
                )
                results[name] = {
                    "world": actual,
                    "goal": expected,
                    "pass": actual == expected,
                }
            finally:
                db.close()
    return {"policy": gears, "tickets": results}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true")
    args = parser.parse_args()
    configs = [dict(zip(OPTIONS, row)) for row in product(*OPTIONS.values())]
    print(
        json.dumps(
            [audit(p) for p in configs] if args.all else audit(SETTINGS or STANDARD),
            indent=2,
        )
    )
