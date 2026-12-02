"""One primary, two delayed replicas, independent log sequences per book."""

import json
import sqlite3
import sys
from itertools import permutations
from pathlib import Path


def open_boat():
    db = sqlite3.connect(":memory:")
    db.execute(
        "create table page(book text, seq integer, note text, primary key(book,seq))"
    )
    return db


def last(db, book):
    return db.execute(
        "select seq,note from page where book=? order by seq desc limit 1", (book,)
    ).fetchone() or (0, None)


class Canal:
    def __init__(self):
        self.dbs = {name: open_boat() for name in ("desk", "east", "west")}
        self.wrote = {}
        self.saw = {}
        self.events = []

    def append(self, book, note, own=False):
        db = self.dbs["desk"]
        seq = last(db, book)[0] + 1
        with db:
            db.execute("insert into page values(?,?,?)", (book, seq, note))
        if own:
            self.wrote[book] = seq
        self.events.append(("write", book, seq, "Koko" if own else "another clerk"))
        return seq

    def carry(self, name, book, limit):
        assert name in ("east", "west")
        boat = self.dbs[name]
        old = last(boat, book)[0]
        rows = (
            self.dbs["desk"]
            .execute(
                "select book,seq,note from page where book=? and seq>? order by seq limit ?",
                (book, old, limit),
            )
            .fetchall()
        )
        with boat:
            boat.executemany("insert into page values(?,?,?)", rows)
        self.events.append(("copy", book, name, len(rows)))

    def read(self, book, name, ryw=False, monotone=False, fallback=False):
        minimum = max(
            self.wrote.get(book, 0) if ryw else 0,
            self.saw.get(book, 0) if monotone else 0,
        )
        source = name
        seen, note = last(self.dbs[name], book)
        if seen < minimum:
            if not fallback:
                self.events.append(("wait", book, name, minimum))
                return ("pending", minimum, None)
            source = "desk"
            seen, note = last(self.dbs[source], book)
        self.saw[book] = max(self.saw.get(book, 0), seen)
        self.events.append(("read", book, source, seen, note))
        return (source, seen, note)


def morning(ryw, monotone):
    c = Canal()
    c.append("route", "Willow")
    c.carry("west", "route", 1)
    c.carry("east", "route", 1)
    c.append("route", "Maple", own=True)
    own = c.read("route", "west", ryw, monotone, True)
    c.carry("west", "route", 1)
    c.append("route", "Lotus")
    c.carry("east", "route", 3)
    east = c.read("route", "east", ryw, monotone, True)
    west = c.read("route", "west", ryw, monotone, True)
    c.append("route", "Pine")
    older_allowed = c.read("route", "east", ryw, monotone, True)
    assert older_allowed[1:] == (3, "Lotus") and last(c.dbs["desk"], "route") == (
        4,
        "Pine",
    )
    assert (own[1] >= 2) == ryw and (west[1] >= east[1]) == monotone
    for db in c.dbs.values():
        db.close()
    return (own, east, west, older_allowed, c.events)


DEPENDENCY = {"route": None, "label": "route", "stub": "label", "poem": None}


def unload(policy, tape):
    if not isinstance(policy, dict) or any(
        type(policy.get(k)) is not bool for k in ("label", "stub")
    ):
        raise ValueError("Both dock rules must be boolean.")
    if (
        not isinstance(tape, list)
        or len(tape) > 20
        or any(k not in DEPENDENCY for k in tape)
    ):
        raise ValueError("Unknown packet or oversized tape.")
    visible, pending, errors, frames = [], [], [], []
    for arrival in tape:
        if arrival not in visible and arrival not in pending:
            pending.append(arrival)
        released = []
        while pending:
            ready = next(
                (
                    key
                    for key in pending
                    if not policy.get(key) or DEPENDENCY[key] in visible
                ),
                None,
            )
            if ready is None:
                break
            if DEPENDENCY[ready] and DEPENDENCY[ready] not in visible:
                errors.append(ready)
            pending.remove(ready)
            visible.append(ready)
            released.append(ready)
        frames.append(
            dict(
                arrived=arrival,
                visible=visible.copy(),
                pending=pending.copy(),
                released=released,
            )
        )
    return dict(visible=visible, pending=pending, errors=errors, frames=frames)


def race(policy):
    rows = []
    for order in permutations(DEPENDENCY):
        result = unload(policy, list(order))
        rows.append(
            dict(
                order=list(order),
                errors=result["errors"],
                complete=len(result["visible"]) == 4,
            )
        )
    return rows


def check_ticket(path):
    shift = json.loads(Path(path).read_text())
    if (
        shift.get("version") != 1
        or shift["quay"] != unload(shift["policy"], shift["tape"])
        or shift["regatta"] != race(shift["policy"])
    ):
        raise ValueError(
            "The packet frames or race results differ from independent replay."
        )
    print("PASS independent packet replay and all 24 arrival orders.")


if __name__ == "__main__":
    for w in (False, True):
        for r in (False, True):
            own, east, west, allowed, _ = morning(w, r)
            print(
                "own/observed protections",
                w,
                r,
                "first read",
                own,
                "then",
                east,
                west,
                "later allowed",
                allowed,
            )
    c = Canal()
    c.append("letter", "Moon", own=True)
    assert c.read("letter", "west", True, True) == ("pending", 1, None)
    assert c.read("ribbon", "west", True, True) == ("west", 0, None)
    c.carry("west", "letter", 1)
    assert c.read("letter", "west", True, True) == ("west", 1, "Moon")
    for db in c.dbs.values():
        db.close()
    if len(sys.argv) > 1:
        check_ticket(sys.argv[1])
    print(
        "PASS empty and delayed copies, two scopes, four session policies and a later unseen change"
    )
