"""An agent's live memory, text-search projection, derived summaries and pending indexing jobs.

Run with Python 3 and SQLite FTS5: python3 examples/forget_me_not.py
All records are fictional. This exercise measures what the live application can return.
"""

import sqlite3


def greenhouse():
    db = sqlite3.connect(":memory:")
    db.row_factory = sqlite3.Row
    db.executescript("""
        CREATE TABLE facts(id TEXT PRIMARY KEY, guest TEXT, revision INTEGER, body TEXT);
        CREATE VIRTUAL TABLE petals USING fts5(id UNINDEXED, guest UNINDEXED, revision UNINDEXED, body);
        CREATE TABLE summaries(guest TEXT PRIMARY KEY, body TEXT, dirty INTEGER);
        CREATE TABLE ingredients(guest TEXT, fact TEXT, revision INTEGER, PRIMARY KEY(guest, fact));
        CREATE TABLE jobs(id INTEGER PRIMARY KEY, fact TEXT, guest TEXT, revision INTEGER, body TEXT);
    """)
    rows = [
        ("K-1", "Koko", 1, "Nickname: Bean."),
        ("K-2", "Koko", 1, "Favorite tea: plum."),
        ("F-1", "Fig", 1, "Her rabbit is named Bean."),
    ]
    with db:
        db.executemany("INSERT INTO facts VALUES(?,?,?,?)", rows)
        db.executemany("INSERT INTO petals VALUES(?,?,?,?)", rows)
        for guest in ("Koko", "Fig"):
            rebuild_summary(db, guest)
        db.execute(
            "INSERT INTO jobs(fact,guest,revision,body) SELECT id,guest,revision,body FROM facts WHERE id='K-1'"
        )
    return db


def rebuild_summary(db, guest):
    """Recompute from currently live ingredients and keep their individual revisions."""
    rows = db.execute(
        "SELECT * FROM facts WHERE guest=? AND body IS NOT NULL ORDER BY id", (guest,)
    ).fetchall()
    db.execute("DELETE FROM ingredients WHERE guest=?", (guest,))
    db.executemany(
        "INSERT INTO ingredients VALUES(?,?,?)",
        [(guest, r["id"], r["revision"]) for r in rows],
    )
    db.execute(
        "INSERT OR REPLACE INTO summaries VALUES(?,?,0)",
        (guest, " ".join(r["body"] for r in rows)),
    )


def forget(db, guest, fact):
    """Retire the authoritative fact and suppress summaries that used it, in one transaction."""
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute(
            "SELECT * FROM facts WHERE guest=? AND id=?", (guest, fact)
        ).fetchone()
        if row is None:
            return None
        if row["body"] is not None:
            db.execute(
                "UPDATE facts SET body=NULL,revision=revision+1 WHERE id=?", (fact,)
            )
            db.execute(
                "UPDATE summaries SET dirty=1 WHERE guest IN (SELECT guest FROM ingredients WHERE fact=?)",
                (fact,),
            )
        return db.execute("SELECT revision FROM facts WHERE id=?", (fact,)).fetchone()[
            0
        ]


def find_petal(db, guest, word, *, guarded=True):
    """Show both the index on its own and the application's version-checked search."""
    terms = '"' + word.replace('"', '""') + '"'
    if guarded:
        sql = """SELECT f.body FROM petals JOIN facts f ON f.id=petals.id AND f.guest=petals.guest
                 WHERE petals MATCH ? AND f.guest=? AND f.body IS NOT NULL AND f.revision=petals.revision"""
    else:
        sql = "SELECT body FROM petals WHERE petals MATCH ? AND guest=?"
    return [r[0] for r in db.execute(sql, (terms, guest))]


def summary(db, guest):
    row = db.execute(
        "SELECT body FROM summaries WHERE guest=? AND dirty=0", (guest,)
    ).fetchone()
    return row[0] if row else None


def finish_index_job(db, job=1):
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT * FROM jobs WHERE id=?", (job,)).fetchone()
        if row is None:
            return "no pending job"
        live = db.execute(
            "SELECT 1 FROM facts WHERE id=? AND guest=? AND revision=? AND body IS NOT NULL",
            (row["fact"], row["guest"], row["revision"]),
        ).fetchone()
        if live:
            db.execute(
                "DELETE FROM petals WHERE id=? AND guest=?", (row["fact"], row["guest"])
            )
            db.execute(
                "INSERT INTO petals VALUES(?,?,?,?)",
                (row["fact"], row["guest"], row["revision"], row["body"]),
            )
        db.execute("DELETE FROM jobs WHERE id=?", (job,))
        return "indexed" if live else "discarded stale revision"


def sweep(db, guest):
    with db:
        db.execute("BEGIN IMMEDIATE")
        stale = db.execute(
            """SELECT rowid FROM petals WHERE guest=? AND NOT EXISTS
                           (SELECT 1 FROM facts f WHERE f.id=petals.id AND f.guest=petals.guest
                            AND f.revision=petals.revision AND f.body IS NOT NULL)""",
            (guest,),
        ).fetchall()
        db.executemany("DELETE FROM petals WHERE rowid=?", stale)
        rebuild_summary(db, guest)
    return len(stale)


if __name__ == "__main__":
    db = greenhouse()
    try:
        print("Before the request:", summary(db, "Koko"))
        print("Retired K-1 at revision", forget(db, "Koko", "K-1"))
        print("Index probe:", find_petal(db, "Koko", "Bean", guarded=False))
        print(
            "Application result:",
            find_petal(db, "Koko", "Bean"),
            "summary:",
            summary(db, "Koko"),
        )
        print("Removed index petals:", sweep(db, "Koko"))
        print("Delayed worker:", finish_index_job(db))
        print("After rebuilding:", summary(db, "Koko"))
        print("Fig's separate record:", find_petal(db, "Fig", "Bean"))
    finally:
        db.close()
