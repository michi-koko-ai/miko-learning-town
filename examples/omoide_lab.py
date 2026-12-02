"""Run with Python 3 beside omoide.sql. The lab uses the standard sqlite3 module."""

from contextlib import closing
import argparse
import json
import sqlite3
import tempfile
from pathlib import Path

SCHEMA = Path(__file__).with_name("omoide.sql")


def experiment(path):
    db = sqlite3.connect(path)
    try:
        db.executescript(SCHEMA.read_text())
        with db:
            db.executemany(
                "INSERT INTO memory(slip,drawer) SELECT id,kind FROM slips WHERE id=?",
                [(s,) for s in ("tag", "diary", "usual", "scroll")],
            )
        before = dict(db.execute("SELECT id,tea FROM working"))
        with db:
            db.execute(
                "UPDATE visits SET profile_cut=(SELECT max(seq) FROM memory) WHERE id IN (SELECT visit FROM trials)"
            )
            db.execute("UPDATE visits SET open=0 WHERE id='K17'")
        outcomes = {}
        for (name,) in db.execute("SELECT id FROM recipes ORDER BY id"):
            rows = db.execute(
                "SELECT visit,action,passed FROM trial_results WHERE recipe=? ORDER BY visit",
                (name,),
            ).fetchall()
            outcomes[name] = rows
        assert all(row[2] for row in outcomes["stay-ask"])
        with db:
            db.execute("UPDATE house SET recipe='stay-ask' WHERE singleton=1")
            for slip in ("sunday", "new-usual"):
                db.execute(
                    "INSERT INTO memory(slip,drawer) SELECT id,kind FROM slips WHERE id=?",
                    (slip,),
                )
    finally:
        db.close()
    with closing(sqlite3.connect(path)) as reopened:
        receipt = {
            "before_checkout": before,
            "after_checkout": reopened.execute(
                "SELECT count(*) FROM working"
            ).fetchone()[0],
            "practice_and_transfer": outcomes,
            "chronicle": reopened.execute(
                "SELECT visit,tea FROM records WHERE drawer='episodic' ORDER BY seq"
            ).fetchall(),
            "usual": reopened.execute("SELECT guest,tea FROM preferences").fetchall(),
            "next_breakfast": reopened.execute(
                "SELECT wanted,action FROM service_plan JOIN house ON service_plan.recipe=house.recipe WHERE visit='NEXT'"
            ).fetchone(),
        }
    return receipt


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, help="Save the JSON receipt")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as work:
        result = experiment(Path(work) / "tea.sqlite3")
    text = json.dumps(result, ensure_ascii=False, indent=2)
    if args.output:
        args.output.write_text(text + "\n")
    print(text)
