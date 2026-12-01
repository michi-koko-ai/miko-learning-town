"""Produce independently executed SQLite checkpoints for the browser's two cleanup orders."""

import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "examples"))
from forget_me_not import finish_index_job, forget, greenhouse, sweep


def snapshot(db):
    ordering = {
        "facts": "id",
        "petals": "id",
        "summaries": "guest",
        "ingredients": "guest,fact",
        "jobs": "id",
    }
    return {
        table: [
            dict(row) for row in db.execute(f"SELECT * FROM {table} ORDER BY {key}")
        ]
        for table, key in ordering.items()
    }


if __name__ == "__main__":
    states = {}
    for first in ("worker", "sweep"):
        db = greenhouse()
        try:
            states["before"] = snapshot(db)
            forget(db, "Koko", "K-1")
            states["retired"] = snapshot(db)
            for i, step in enumerate(
                [first, "sweep" if first == "worker" else "worker"]
            ):
                if step == "worker":
                    finish_index_job(db)
                else:
                    sweep(db, "Koko")
                states[first if i == 0 else "final"] = snapshot(db)
        finally:
            db.close()
    print(json.dumps(states))
