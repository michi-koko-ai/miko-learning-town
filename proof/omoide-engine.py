"""Cross-check the SQLite policy and drawer behavior against independent expected actions."""

import itertools
import json
import sqlite3
import subprocess
import sys
import tempfile
import zipfile
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXAMPLES = ROOT / "examples"
TEAS = ("barley", "plum", "sencha")
with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    with zipfile.ZipFile(ROOT / "dist/examples/omoide-desk.zip") as archive:
        assert set(archive.namelist()) == {"omoide.sql", "omoide_lab.py"}
        for name in archive.namelist():
            assert archive.read(name) == (EXAMPLES / name).read_bytes()
        archive.extractall(work)
    subprocess.run(
        [
            sys.executable,
            str(work / "omoide_lab.py"),
            "--output",
            str(work / "out.json"),
        ],
        stdout=subprocess.DEVNULL,
        check=True,
    )
    receipt = json.loads((work / "out.json").read_text())
    assert receipt["before_checkout"] == {"tag": "plum"}
    assert receipt["after_checkout"] == 0
    assert receipt["chronicle"] == [["K08", "plum"], ["K22", "barley"]]
    assert receipt["usual"] == [["Koko", "sencha"]]
    assert receipt["next_breakfast"] == ["sencha", "ask"]
    assert {
        k
        for k, rows in receipt["practice_and_transfer"].items()
        if all(row[2] for row in rows)
    } == {"stay-ask"}

with closing(sqlite3.connect(":memory:")) as db:
    db.executescript((EXAMPLES / "omoide.sql").read_text())
    for slip in ("tag", "diary", "usual", "scroll"):
        db.execute(
            "INSERT INTO memory(slip,drawer) SELECT id,kind FROM slips WHERE id=?",
            (slip,),
        )
    assert db.execute(
        "SELECT id, tea FROM preferences WHERE guest=?", ("Koko",)
    ).fetchall() == [("usual", "barley")]
    assert not db.execute(
        "SELECT id FROM preferences WHERE guest=?", ("Sora",)
    ).fetchall()
    assert db.execute(
        "SELECT visit, tea FROM working WHERE guest=?", ("Koko",)
    ).fetchall() == [("K17", "plum")]
    assert db.execute(
        "SELECT visit, tea FROM records WHERE drawer='episodic' AND guest=?", ("Koko",)
    ).fetchall() == [("K08", "plum")]
    db.execute(
        "UPDATE visits SET profile_cut=(SELECT MAX(seq) FROM memory) WHERE id IN (SELECT visit FROM trials)"
    )
    baseline = db.execute(
        "SELECT recipe,visit,action FROM trial_results ORDER BY recipe,visit"
    ).fetchall()
    db.execute(
        "INSERT INTO memory(slip,drawer) SELECT id,kind FROM slips WHERE id='new-usual'"
    )
    assert (
        baseline
        == db.execute(
            "SELECT recipe,visit,action FROM trial_results ORDER BY recipe,visit"
        ).fetchall()
    )
    checks = 0
    for guest, request, mask in itertools.product(
        ("Koko", "Sora"), (None, *TEAS), range(8)
    ):
        stock = [t for n, t in enumerate(TEAS) if mask & (1 << n)]
        db.execute(
            "INSERT OR REPLACE INTO visits(id,guest,request) VALUES('PLAY',?,?)",
            (guest, request),
        )
        db.execute("DELETE FROM kettle WHERE visit='PLAY'")
        db.executemany("INSERT INTO kettle VALUES('PLAY',?)", [(tea,) for tea in stock])
        usual = "sencha" if guest == "Koko" else None
        for recipe, wanted, action in db.execute(
            "SELECT recipe,wanted,action FROM service_plan WHERE visit='PLAY'"
        ):
            prefix, fallback = recipe.split("-")
            choice = request or usual if prefix == "stay" else usual
            expected = (
                choice
                if choice in stock
                else "plum"
                if fallback == "pour" and "plum" in stock
                else "ask"
            )
            assert (wanted, action) == (choice, expected), (
                guest,
                request,
                stock,
                recipe,
                wanted,
                action,
            )
            checks += 1
    assert checks == 256
print(
    "PASS native close/reopen, four recipes across six fixtures, 256 guest/request/stock decisions, pinned historical expectations and byte-identical downloadable source."
)
