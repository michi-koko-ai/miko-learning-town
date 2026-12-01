"""Run the shrine with Python 3 and SQLite. Use --all for the 162 route/binding combinations."""
import argparse
import itertools
import json
import sqlite3
import tempfile
from contextlib import closing
from pathlib import Path
from statistics import mean

FLOORS = None
CHOICES = None
MODES = ("shared", "family", "layered")


def read(db, family, cue):
    row = db.execute(
        "SELECT scope, move FROM notes WHERE cue=? AND scope IN (?, 'town') "
        "ORDER BY (scope=?) DESC LIMIT 1", (cue, family, family)).fetchone()
    return row[1] if row else "bell"


def teach(db, floor, mode):
    for item in floor["lessons"]:
        cue, move = item["cue"], item["move"]
        scope = floor["id"] if mode == "family" else "town"
        if mode == "layered":
            shared = db.execute("SELECT move FROM notes WHERE scope='town' AND cue=?", (cue,)).fetchone()
            if shared and shared[0] == move:
                continue
            if shared:
                scope = floor["id"]
        db.execute("INSERT INTO notes VALUES (?,?,?) ON CONFLICT(scope,cue) DO UPDATE SET move=excluded.move",
                   (scope, cue, move))


def probe(db, floors):
    return [sum(read(db, f["id"], cue) == f["rule"][cue] for _, cue in f["watch"]) for f in floors]


def journey(floors, order, plan):
    by_id = {f["id"]: f for f in floors}
    ordered = [by_id[i] for i in order]
    with tempfile.TemporaryDirectory() as work:
        path = Path(work, "notebook.sqlite")
        with closing(sqlite3.connect(path)) as db:
            db.execute("CREATE TABLE notes(scope TEXT, cue TEXT, move TEXT, PRIMARY KEY(scope,cue))")
            matrix = [probe(db, ordered)]
        for floor, mode in zip(ordered, plan):
            with closing(sqlite3.connect(path)) as db, db:
                teach(db, floor, mode)
            # Each newly opened worker reads only committed memory. Probes cannot write.
            with closing(sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)) as db:
                matrix.append(probe(db, ordered))
        with closing(sqlite3.connect(path)) as db:
            notes = [dict(scope=s, cue=c, move=m) for s, c, m in db.execute(
                "SELECT scope,cue,move FROM notes ORDER BY rowid")]
    result = dict(order=list(order), plan=list(plan), matrix=matrix, notes=notes)
    if len(plan) == len(order):
        counts = [len(f["watch"]) for f in ordered]
        last = matrix[-1]
        old = [(last[j] - matrix[j+1][j]) / counts[j] for j in range(len(order)-1)]
        ahead = [(matrix[j][j] - matrix[0][j]) / counts[j] for j in range(1, len(order))]
        result["metrics"] = dict(accuracy=mean(v/n for v, n in zip(last, counts)),
                                 backward=mean(old), forward=mean(ahead), old=old, ahead=ahead)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true")
    args = parser.parse_args()
    floors = FLOORS or json.loads(Path(__file__).with_name("kasane-floors.json").read_text())["floors"]
    ids = [f["id"] for f in floors]
    if args.all:
        output = [journey(floors, seq, plan) for seq in itertools.permutations(ids)
                  for plan in itertools.product(MODES, repeat=len(ids))]
    else:
        order, plan = CHOICES or [ids, ["layered"] * len(ids)]
        output = journey(floors, order, plan)
    print(json.dumps(output, indent=2))
