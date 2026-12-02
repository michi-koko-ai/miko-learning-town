"""Chidori Tide Bridges. Python 3 and SQLite, no model key or dependencies.

python chidori.py --atlas chidori-atlas.json
python chidori.py --journal chidori-journal.json --database my-tides.sqlite
python chidori.py --read my-tides.sqlite
"""

import argparse
import json
import sqlite3
import tempfile
from contextlib import closing
from pathlib import Path

ISLANDS = ("Bakery", "Reed", "Plum", "Bell", "Pond", "Pier")
BRIDGES = ((0, 1), (0, 2), (1, 3), (2, 3), (3, 4), (4, 3), (4, 5))
WALKS = [127, 123, 115]
LABS = [
    (63, {"old", "neighbor"}, 5),
    (115, {"neighbor", "root"}, 3),
    (123, {"root"}, 2),
]
JOBS = [(127, 123, 5), (123, 115, 5), (123, 121, 1)]
SCHEMA = """
CREATE TABLE shift(id INTEGER PRIMARY KEY, guest TEXT, destination TEXT);
CREATE TABLE bridge_report(shift_id INTEGER, bridge INTEGER, start TEXT, finish TEXT, is_open INTEGER,
 PRIMARY KEY(shift_id,bridge));
CREATE VIEW grounded AS
 WITH RECURSIVE lit(shift_id,island) AS (
 SELECT id,'Bakery' FROM shift
 UNION
 SELECT lit.shift_id,bridge_report.finish FROM lit JOIN bridge_report
 ON bridge_report.shift_id=lit.shift_id AND bridge_report.start=lit.island AND bridge_report.is_open=1
 ) SELECT shift_id,island FROM lit;
CREATE TABLE memory(shift_id INTEGER, island TEXT, PRIMARY KEY(shift_id,island));
CREATE TABLE receipt(shift_id INTEGER PRIMARY KEY, action TEXT, destination TEXT);
"""


def need(condition, reason):
    if not condition:
        raise ValueError(reason)


def bits(values):
    return sum(1 << i for i in set(values))


def valid_number(value, upper):
    return type(value) is int and 0 <= value < upper


def edges(mask):
    return {edge for i, edge in enumerate(BRIDGES) if mask & (1 << i)}


def extend(lit, lanes):
    return {b for a, b in lanes if a in lit}


def reach(start, lanes):
    known = set(start)
    while True:
        new = extend(known, lanes) - known
        if not new:
            return known
        known.update(new)


def reports(db, mask, guest, target):
    shift = db.execute(
        "INSERT INTO shift(guest,destination) VALUES (?,?)", (guest, ISLANDS[target])
    ).lastrowid
    db.executemany(
        "INSERT INTO bridge_report VALUES (?,?,?,?,?)",
        [
            (shift, i, ISLANDS[a], ISLANDS[b], int(bool(mask & (1 << i))))
            for i, (a, b) in enumerate(BRIDGES)
        ],
    )
    return shift


def sql_facts(db, shift):
    return {
        ISLANDS.index(row[0])
        for row in db.execute("SELECT island FROM grounded WHERE shift_id=?", (shift,))
    }


def damaged(before, after, old):
    return reach(extend(old, edges(before) - edges(after)), edges(before))


def local_signs(old, lanes):
    guessed = old.copy()
    while True:
        live = {0} | extend(guessed, lanes)
        if live == guessed:
            return live
        guessed = live


def atlas():
    with closing(sqlite3.connect(":memory:")) as db:
        db.executescript(SCHEMA)
        states = [sql_facts(db, reports(db, m, "atlas", 5)) for m in range(128)]
    totals = {"changes": 0, "unsupported": 0}
    for before, old in enumerate(states):
        for after, expected in enumerate(states):
            if after & ~before:
                continue
            lanes = edges(after)
            suspect = damaged(before, after, old)
            repaired = reach(old - suspect | {0}, lanes)
            need(repaired == expected, "Repair diverged from SQLite")
            totals["changes"] += 1
            totals["unsupported"] += local_signs(old, lanes) != expected
    return {**totals, "names": ISLANDS, "grounded": [bits(s) for s in states]}


def commit_memory(db, shift, lit, target):
    need(
        lit == sql_facts(db, shift),
        "Grounded memory disagrees with the current direct reports",
    )
    db.executemany(
        "INSERT INTO memory VALUES (?,?)", [(shift, ISLANDS[i]) for i in sorted(lit)]
    )
    db.execute(
        """INSERT INTO receipt SELECT id,
      CASE WHEN EXISTS(SELECT 1 FROM memory m WHERE m.shift_id=shift.id AND m.island=shift.destination)
      THEN 'dispatch' ELSE 'hold' END,destination FROM shift WHERE id=?""",
        (shift,),
    )
    return db.execute(
        "SELECT action FROM receipt WHERE shift_id=?", (shift,)
    ).fetchone()[0]


def repair(db, record, guest, job=None):
    before, after, target = (record[k] for k in ("before", "after", "target"))
    need(
        valid_number(before, 128)
        and valid_number(after, 128)
        and valid_number(target, 6)
        and after & ~before == 0,
        "Invalid tide settings",
    )
    need(job is None or job == (before, after, target), "Wrong commission")
    old = sql_facts(db, reports(db, before, guest + " · old tide", target))
    shift = reports(db, after, guest, target)
    suspect = damaged(before, after, old)
    need(
        type(record["suspect"]) is int and record["suspect"] == bits(suspect),
        "Wrong affected islands",
    )
    lit = old - suspect | {0}
    lanes = edges(after)
    need(isinstance(record["relit"], list), "Missing relighting sequence")
    for island in record["relit"]:
        need(
            valid_number(island, 6)
            and island not in lit
            and island in extend(lit, lanes),
            "Unproved lantern",
        )
        lit.add(island)
    need(
        record["tool"] == commit_memory(db, shift, lit, target), "Wrong dispatch action"
    )


def replay(j, db):
    need(j.get("format") == "chidori-tides-1", "Unknown journal format")
    need(
        all(
            isinstance(j.get(k), list) and len(j[k]) == 3
            for k in ("walks", "labs", "repairs")
        ),
        "Incomplete commissions",
    )
    db.executescript(SCHEMA)
    with db:
        for i, (record, mask) in enumerate(zip(j["walks"], WALKS)):
            trail = record["trail"]
            need(
                isinstance(trail, list)
                and trail
                and trail[0] == 0
                and all(valid_number(n, 6) for n in trail)
                and all(pair in edges(mask) for pair in zip(trail, trail[1:])),
                "Impossible physical crossing",
            )
            shift = reports(db, mask, "Walk " + str(i + 1), 5)
            action = commit_memory(db, shift, sql_facts(db, shift), 5)
            need(
                record["tool"] == action and (action == "hold" or trail[-1] == 5),
                "Wrong handoff",
            )
        for record, (mask, lenses, witness) in zip(j["labs"], LABS):
            seen = record["lenses"]
            need(
                record["after"] == mask
                and record["witness"] == witness
                and isinstance(seen, list)
                and set(seen) <= {"old", "neighbor", "root"}
                and lenses <= set(seen),
                "Wrong lantern evidence",
            )
        for i, (r, job) in enumerate(zip(j["repairs"], JOBS)):
            repair(db, r, "Commission " + str(i + 1), job)
        if j.get("studio") is not None:
            repair(db, j["studio"], "Tide keeper’s custom map")
        if j.get("trip") is not None:
            custom, trip = j.get("studio"), j["trip"]
            need(isinstance(custom, dict), "Missing custom tide")
            trail = trip["trail"]
            need(
                isinstance(trail, list)
                and trail
                and all(valid_number(n, 6) for n in trail)
                and trail[0] == 0
                and all(
                    pair in edges(custom["after"]) for pair in zip(trail, trail[1:])
                ),
                "Impossible field walk",
            )
            need(
                trip["tool"] == custom["tool"]
                and (trip["tool"] == "hold" or trail[-1] == custom["target"]),
                "Unobserved delivery",
            )
            shift = reports(
                db, custom["after"], "Courier field observation", custom["target"]
            )
            need(
                commit_memory(db, shift, sql_facts(db, shift), custom["target"])
                == trip["tool"],
                "Field decision diverged",
            )


def receipts(path):
    with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)) as db:
        return list(
            db.execute("""SELECT guest,action,receipt.destination FROM receipt
          JOIN shift ON shift.id=receipt.shift_id ORDER BY shift_id""")
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--atlas", type=Path)
    mode.add_argument("--journal", type=Path)
    mode.add_argument("--read", type=Path)
    parser.add_argument(
        "--database", type=Path, help="Save the replayed journal to a new SQLite file."
    )
    args = parser.parse_args()
    if args.database and not args.journal:
        parser.error("--database needs a journal")
    if args.read:
        print(json.dumps(receipts(args.read), ensure_ascii=False, indent=2))
    elif args.atlas:
        data = atlas()
        args.atlas.write_text(
            json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
        )
        print(
            "Verified",
            len(data["grounded"]),
            "SQL maps and",
            data["changes"],
            "tides;",
            data["unsupported"],
            "local-support disagreements.",
        )
    else:
        with tempfile.TemporaryDirectory() as tmp:
            dbpath = Path(tmp) / "tide.sqlite"
            with closing(sqlite3.connect(dbpath)) as db:
                replay(json.loads(args.journal.read_text()), db)
            result = receipts(dbpath)
            if args.database:
                with args.database.open("xb") as saved:
                    saved.write(dbpath.read_bytes())
            print(
                "Reopened",
                len(result),
                "SQLite dispatch receipts.",
                json.dumps(result, ensure_ascii=False),
            )


if __name__ == "__main__":
    main()
