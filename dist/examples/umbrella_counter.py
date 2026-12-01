"""Run python3 umbrella_counter.py. Each worker opens a new SQLite connection.

The loan ledger is local to this database. A real external rental service would
need its own operation identity, acknowledgement and reconciliation protocol.
"""
from contextlib import closing
import json
import sqlite3
import tempfile
from pathlib import Path


def connect(path):
    db = sqlite3.connect(path, isolation_level=None)
    db.row_factory = sqlite3.Row
    return db


def open_ticket(path):
    with closing(connect(path)) as db:
        db.executescript("""
          CREATE TABLE IF NOT EXISTS tickets (
            id TEXT PRIMARY KEY, question TEXT, reply TEXT, status TEXT NOT NULL);
          CREATE TABLE IF NOT EXISTS loans (
            ticket TEXT PRIMARY KEY, canopy TEXT NOT NULL);
        """)
        db.execute("INSERT OR IGNORE INTO tickets VALUES(?, ?, NULL, 'waiting')",
                   ("UM-12", "outing-1"))


def collect(path, ticket, question, answer):
    choices = {"gate": "Moonfold", "pair": "Maplewing", "unknown": None}
    if answer not in choices:
        raise ValueError("Unrecognized guest reply")
    db = connect(path)
    try:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT * FROM tickets WHERE id=?", (ticket,)).fetchone()
        if row is None or row["question"] != question:
            raise ValueError("Reply belongs to another question")
        if row["reply"] is not None and row["reply"] != answer:
            raise ValueError("Conflicting reply to a settled question")
        if row["reply"] is None:
            if choices[answer]:
                db.execute("INSERT INTO loans VALUES(?,?)", (ticket, choices[answer]))
            db.execute("UPDATE tickets SET reply=?,status=? WHERE id=?",
                       (answer, "loaned" if choices[answer] else "parked", ticket))
        db.commit()
        return snapshot(db, ticket)
    finally:
        db.close()


def snapshot(db, ticket):
    row = db.execute("SELECT id,question,reply,status FROM tickets WHERE id=?", (ticket,)).fetchone()
    loans = db.execute("SELECT canopy FROM loans WHERE ticket=?", (ticket,)).fetchall()
    return {**dict(row), "loans": [loan[0] for loan in loans]}


def demo(directory):
    path = directory / "counter.sqlite"
    open_ticket(path)
    with closing(connect(path)) as db:
        waiting = snapshot(db, "UM-12")
    try:
        collect(path, "UM-12", "outing-2", "pair")
    except ValueError as error:
        rejected = str(error)
    first = collect(path, "UM-12", "outing-1", "pair")
    replay = collect(path, "UM-12", "outing-1", "pair")
    assert first == replay and replay["loans"] == ["Maplewing"]
    second_path = directory / "fog.sqlite"
    open_ticket(second_path)
    parked = collect(second_path, "UM-12", "outing-1", "unknown")
    assert waiting["loans"] == parked["loans"] == [] and parked["status"] == "parked"
    return dict(waiting=waiting, rejected=rejected, first=first, replay=replay, fog=parked)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        print(json.dumps(demo(Path(tmp)), indent=2))
