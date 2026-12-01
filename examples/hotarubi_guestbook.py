"""Run with Python 3: print a repeatable SQLite and Bloom filter experiment as JSON."""

import hashlib
import json
import sqlite3

RECEIPTS = {"plum": "Michi", "sakura": "Koko", "matcha": "Michi", "koi": "Koko"}
VISITORS = list(RECEIPTS) + [f"ticket-{n:03}" for n in range(128)]


def positions(ticket, width):
    """Three hashes, drawn as one-based lantern positions. A hash may repeat."""
    return sorted(
        {
            1
            + int.from_bytes(
                hashlib.sha256(f"{salt}/{ticket}".encode()).digest()[:4], "big"
            )
            % width
            for salt in range(3)
        }
    )


def lit_lamps(keys, width):
    return sorted({position for key in keys for position in positions(key, width)})


def experiment():
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE receipts (id TEXT PRIMARY KEY, keeper TEXT NOT NULL)")
    db.executemany("INSERT INTO receipts VALUES (?, ?)", RECEIPTS.items())

    def lookup(ticket):
        row = db.execute(
            "SELECT keeper FROM receipts WHERE id = ?", (ticket,)
        ).fetchone()
        return row[0] if row else None

    sizes = []
    for width in (12, 24, 48):
        lamps = lit_lamps(RECEIPTS, width)
        reads = false_positives = 0
        for key in VISITORS:
            maybe = set(positions(key, width)).issubset(lamps)
            reads += int(maybe)
            answer = lookup(key) if maybe else None
            false_positives += int(maybe and answer is None)
            assert answer == RECEIPTS.get(key)
        sizes.append(
            dict(
                width=width,
                lit=lamps,
                requests=len(VISITORS),
                reads=reads,
                falsePositives=false_positives,
            )
        )
    width = 12
    lamps = set(sizes[0]["lit"])
    collision = next(k for k in VISITORS[4:] if set(positions(k, width)) <= lamps)
    miss = next(k for k in VISITORS[4:] if set(positions(k, width)) - lamps)
    cases = {
        k: {"positions": positions(k, width), "keeper": lookup(k)}
        for k in [*RECEIPTS, collision, miss]
    }
    db.execute("INSERT INTO receipts VALUES (?, ?)", (miss, "Koko"))
    late = dict(key=miss, filterRevision=1, ledgerRevision=2, keeper=lookup(miss))
    db.execute("DELETE FROM receipts WHERE id = ?", (miss,))
    db.execute("DELETE FROM receipts WHERE id = 'plum'")
    survivors = dict(db.execute("SELECT id, keeper FROM receipts ORDER BY id"))
    bad = lamps - set(positions("plum", width))
    rebuilt = lit_lamps(survivors, width)
    harmed = next(k for k in survivors if not set(positions(k, width)) <= bad)
    assert set(positions(harmed, width)) <= set(rebuilt)
    deleted = dict(
        removed="plum",
        unsafe=sorted(bad),
        rebuilt=rebuilt,
        harmed=harmed,
        keeper=lookup(harmed),
    )
    db.close()
    return dict(
        cases=cases,
        collision=collision,
        miss=miss,
        sizes=sizes,
        late=late,
        deleted=deleted,
    )


if __name__ == "__main__":
    print(json.dumps(experiment(), indent=2, ensure_ascii=False))
