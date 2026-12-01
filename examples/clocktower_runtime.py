"""A deterministic, SQLite-backed, one-job agent runtime. Run with --help for controls."""
import argparse
from contextlib import contextmanager
import json
import sqlite3

LEASE = 3
ORDER = "matinee-bell"

SCHEMA = """
CREATE TABLE IF NOT EXISTS job (
    id INTEGER PRIMARY KEY CHECK (id=1), tick INTEGER NOT NULL DEFAULT 0,
    epoch INTEGER NOT NULL DEFAULT 0, worker TEXT, deadline INTEGER NOT NULL DEFAULT 0,
    done INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS keeper (
    id INTEGER PRIMARY KEY CHECK (id=1), highest INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS chime (
    request_id TEXT PRIMARY KEY, tone TEXT NOT NULL, receipt TEXT NOT NULL UNIQUE
);
INSERT OR IGNORE INTO job(id) VALUES (1);
INSERT OR IGNORE INTO keeper(id) VALUES (1);
"""


def connect(path):
    db = sqlite3.connect(path, timeout=8, isolation_level=None)
    db.row_factory = sqlite3.Row
    db.executescript(SCHEMA)
    return db


@contextmanager
def transaction(db, write=True):
    db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
    try:
        yield
        db.commit()
    except BaseException:
        db.rollback()
        raise


def snapshot(db):
    with transaction(db, write=False):
        job = dict(db.execute("SELECT * FROM job").fetchone())
        keeper = db.execute("SELECT highest FROM keeper").fetchone()[0]
        notes = [dict(row) for row in db.execute("SELECT * FROM chime ORDER BY request_id")]
        return {"job": job, "highest_seen_by_bell": keeper, "chimes": notes}


def perform(db, action, *, worker=None, epoch=None, tone="plum", ticks=1):
    with transaction(db):
        job = db.execute("SELECT * FROM job").fetchone()
        now = job["tick"]
        if action == "tick":
            if not isinstance(ticks, int) or ticks < 1:
                return {"status": "invalid_tick"}
            db.execute("UPDATE job SET tick=tick+?", (ticks,))
            return {"status": "advanced", "now": now + ticks}
        if action == "claim":
            if worker not in ("michi", "koko"):
                return {"status": "unknown_worker"}
            if job["done"]:
                return {"status": "complete"}
            if job["worker"] and now < job["deadline"]:
                return {"status": "busy"}
            db.execute("UPDATE job SET epoch=epoch+1, worker=?, deadline=?", (worker, now + LEASE))
            return {"status": "claimed", "epoch": job["epoch"] + 1, "until": now + LEASE}
        if action in ("renew", "ack"):
            if job["done"] or not job["worker"] or job["worker"] != worker or job["epoch"] != epoch or now >= job["deadline"]:
                return {"status": "no_live_lease"}
            if action == "renew":
                db.execute("UPDATE job SET deadline=?", (now + LEASE,))
                return {"status": "renewed", "until": now + LEASE}
            original = db.execute("SELECT receipt, tone FROM chime WHERE request_id=?", (ORDER,)).fetchone()
            if not original or original["tone"] != tone:
                return {"status": "missing_matching_receipt"}
            db.execute("UPDATE job SET done=1 WHERE id=1")
            return {"status": "acked", "receipt": original["receipt"]}
        if action not in ("fence", "deliver"):
            raise ValueError("Unknown action: " + str(action))
        # The exercise transports only tokens issued by this queue. A real service authenticates them.
        if not isinstance(epoch, int) or not 1 <= epoch <= job["epoch"]:
            return {"status": "unknown_epoch"}
        highest = db.execute("SELECT highest FROM keeper").fetchone()[0]
        if epoch < highest:
            return {"status": "stale_epoch", "highest": highest}
        db.execute("UPDATE keeper SET highest=?", (epoch,))
        if action == "fence":
            return {"status": "fenced", "highest": epoch}
        prior = db.execute("SELECT tone, receipt FROM chime WHERE request_id=?", (ORDER,)).fetchone()
        if prior:
            if prior["tone"] != tone:
                return {"status": "intent_conflict"}
            return {"status": "replayed", "receipt": prior["receipt"]}
        receipt = "CHIME-1"
        db.execute("INSERT INTO chime(request_id,tone,receipt) VALUES (?,?,?)", (ORDER, tone, receipt))
        return {"status": "rang", "receipt": receipt}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("db", help="A local SQLite practice file")
    parser.add_argument("action", choices=("show", "claim", "tick", "renew", "fence", "deliver", "ack"))
    parser.add_argument("--worker", choices=("michi","koko"))
    parser.add_argument("--epoch", type=int)
    parser.add_argument("--ticks", type=int, default=1)
    parser.add_argument("--tone", choices=("plum","amber"), default="plum")
    opts = parser.parse_args()
    db = connect(opts.db)
    try:
        result = snapshot(db) if opts.action == "show" else perform(
            db, opts.action, worker=opts.worker, epoch=opts.epoch, tone=opts.tone, ticks=opts.ticks
        )
        print(json.dumps(result, ensure_ascii=False))
    finally:
        db.close()


if __name__ == "__main__":
    main()
