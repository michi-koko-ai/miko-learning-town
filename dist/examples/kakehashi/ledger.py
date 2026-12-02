"""Reopen a local ticket issuer in fresh processes after a missing tool reply."""

import json
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path

ORDER = "P17"


def worker(path, step):
    with sqlite3.connect(path) as db:
        db.execute(
            "CREATE TABLE IF NOT EXISTS passes (id INTEGER PRIMARY KEY, order_id TEXT NOT NULL, operation_key TEXT NOT NULL UNIQUE)"
        )

        def issue(key):
            db.execute(
                "INSERT INTO passes(order_id,operation_key) VALUES(?,?) ON CONFLICT(operation_key) DO NOTHING",
                (ORDER, key),
            )
            return db.execute(
                "SELECT id FROM passes WHERE operation_key=?", (key,)
            ).fetchone()[0]

        before = [
            row[0]
            for row in db.execute(
                "SELECT id FROM passes WHERE order_id=? ORDER BY id", (ORDER,)
            )
        ]
        receipt = None
        if step in ("issued", "same-key"):
            receipt = issue("issue:" + ORDER)
        elif step == "fresh-key":
            receipt = issue("retry:" + ORDER)
        elif step == "inspect":
            receipt = before[0] if before else issue("issue:" + ORDER)
        elif step not in ("unissued", "assume"):
            raise ValueError(step)
        after = [
            row[0]
            for row in db.execute(
                "SELECT id FROM passes WHERE order_id=? ORDER BY id", (ORDER,)
            )
        ]
        return {"before": before, "after": after, "receipt": receipt}


def run():
    rows = {}
    with tempfile.TemporaryDirectory() as directory:
        for world in ("issued", "unissued"):
            rows[world] = {}
            for strategy in ("assume", "fresh-key", "same-key", "inspect"):
                db = Path(directory) / (world + "-" + strategy + ".sqlite")

                def process(step):
                    return json.loads(
                        subprocess.check_output(
                            [sys.executable, __file__, "--worker", str(db), step],
                            text=True,
                        )
                    )

                process(world)
                reopened = process(strategy)
                assert len(reopened["after"]) == (
                    2
                    if world == "issued" and strategy == "fresh-key"
                    else 0
                    if world == "unissued" and strategy == "assume"
                    else 1
                )
                rows[world][strategy] = reopened
    return rows


if __name__ == "__main__":
    if sys.argv[1:2] == ["--worker"]:
        print(json.dumps(worker(sys.argv[2], sys.argv[3])))
    else:
        out = (
            Path(sys.argv[1])
            if len(sys.argv) > 1
            else Path(__file__).with_name("ledger.json")
        )
        out.write_text(json.dumps(run(), indent=2) + "\n")
        print("PASS eight SQLite reopenings in sixteen separate processes.")
