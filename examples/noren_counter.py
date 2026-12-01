"""Replay the Noren carousel tool experiment with Python 3 and SQLite."""
import argparse
import itertools
import json
import sqlite3
from pathlib import Path

CASES = None
CONFIG = None
DEFAULT = {"mark": False, "ref": False, "memo": False, "tie": "first", "clip": "slot"}
FIELDS = ("mark", "ref", "memo")


def run_case(ticket, config):
    db = sqlite3.connect(":memory:")
    db.row_factory = sqlite3.Row
    try:
        db.executescript("""
            CREATE TABLE box(ref TEXT PRIMARY KEY, wrap TEXT, mark TEXT, memo TEXT, slot INTEGER UNIQUE);
            CREATE TABLE staging(receipt INTEGER PRIMARY KEY, box_ref TEXT NOT NULL);
        """)
        db.executemany("INSERT INTO box VALUES(:ref,:wrap,:mark,:memo,:slot)",
                       [dict(box, slot=i) for i, box in enumerate(ticket["boxes"], 1)])
        columns = ["slot", "wrap"] + [f for f in FIELDS if config[f]]
        rows = [dict(row) for row in db.execute("SELECT " + ", ".join(columns) + " FROM box ORDER BY slot")]
        size = len(json.dumps(rows, separators=(",", ":"), ensure_ascii=False).encode())
        claim = ticket["claim"]
        matches = [r for r in rows if r["wrap"] == claim["wrap"] and r.get("mark", claim["mark"]) == claim["mark"]]
        selected = None
        questions = 0
        if len(matches) == 1 or (matches and config["tie"] == "first"):
            selected = matches[0]
        elif len(matches) > 1 and config["tie"] == "ask" and config["ref"]:
            questions = 1
            selected = next((r for r in matches if r["ref"] == ticket["counterfoil"]), None)
        # The belt changes after the search response, before staging the chosen box.
        db.execute("UPDATE box SET slot=NULL")
        for slot, ref in enumerate(ticket["after"], 1):
            if ref is not None:
                db.execute("UPDATE box SET slot=? WHERE ref=?", (slot, ref))
        clip = config["clip"]
        status = "hold"
        if selected:
            if clip not in selected:
                status = "no-reference"
            else:
                db.execute("INSERT INTO staging(box_ref) SELECT ref FROM box "
                           "WHERE slot IS NOT NULL AND " + clip + "=?", (selected[clip],))
                status = "staged" if db.execute("SELECT COUNT(*) FROM staging").fetchone()[0] else "absent"
        receipt = db.execute("SELECT box_ref FROM staging").fetchone()
        ref = receipt[0] if receipt else None
        if status == "no-reference":
            result = "tool error"
        elif ref is None:
            result = "safe hold" if ticket["expected"] is None else "missed box"
        else:
            result = "correct box" if ref == ticket["expected"] else "wrong box"
        return dict(id=ticket["id"], rows=rows, matches=[r["slot"] for r in matches], questions=questions,
                    selected=selected["slot"] if selected else None, clip=clip, receipt=dict(status=status, ref=ref),
                    grade=result, bytes=size)
    finally:
        db.close()


def score(tickets, config):
    runs = [run_case(ticket, config) for ticket in tickets]
    counts = dict.fromkeys(("correct box", "safe hold", "wrong box", "missed box", "tool error", "bytes", "questions"), 0)
    for run in runs:
        counts[run["grade"]] += 1
        counts["bytes"] += run["bytes"]
        counts["questions"] += run["questions"]
    return dict(policy=config, counts=counts, runs=runs)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true", help="Compare all 48 policies")
    args = parser.parse_args()
    cases = CASES or json.loads(Path(__file__).with_name("noren-cases.json").read_text())
    config = CONFIG or DEFAULT
    if args.all:
        result = [score(cases["audit"], dict(zip((*FIELDS, "tie", "clip"), values)))
                  for values in itertools.product([False, True], [False, True], [False, True],
                                                  ["first", "hold", "ask"], ["slot", "ref"])]
    else:
        result = score(cases["audit"], config)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
