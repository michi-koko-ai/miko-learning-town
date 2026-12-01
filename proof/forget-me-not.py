"""Replay a guest-scoped forgetting request with both possible cleanup orders."""

from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "examples"))
from forget_me_not import (
    find_petal,
    finish_index_job,
    forget,
    greenhouse,
    summary,
    sweep,
)


def check(order, deliver_first):
    db = greenhouse()
    try:
        assert find_petal(db, "Koko", "Bean") == ["Nickname: Bean."]
        assert forget(db, "Fig", "K-1") is None
        if deliver_first:
            assert finish_index_job(db) == "indexed"
        assert forget(db, "Koko", "K-1") == 2
        assert forget(db, "Koko", "K-1") == 2
        assert find_petal(db, "Koko", "Bean") == []
        assert find_petal(db, "Koko", "Bean", guarded=False) == ["Nickname: Bean."]
        assert summary(db, "Koko") is None
        assert find_petal(db, "Koko", "plum") == ["Favorite tea: plum."]
        assert summary(db, "Fig") == "Her rabbit is named Bean."
        for action in order:
            if action == "worker":
                assert finish_index_job(db) == (
                    "no pending job" if deliver_first else "discarded stale revision"
                )
            else:
                assert sweep(db, "Koko") == 1
            assert find_petal(db, "Koko", "Bean") == []
        assert find_petal(db, "Koko", "Bean", guarded=False) == []
        assert summary(db, "Koko") == "Favorite tea: plum."
        assert find_petal(db, "Fig", "Bean") == ["Her rabbit is named Bean."]
        assert db.execute("SELECT count(*) FROM jobs").fetchone()[0] == 0
        assert sweep(db, "Koko") == 0
        assert finish_index_job(db) == "no pending job"
    finally:
        db.close()


for first in (False, True):
    for order in (("worker", "sweep"), ("sweep", "worker")):
        check(order, first)
print(
    "PASS Four SQLite replays: scoped request, stable retired revision, guarded search, stale search copy, suppressed and rebuilt summary, unrelated facts and delayed worker checks."
)
