"""Replay Moonseal Memory Vault in disposable Git worktrees with Python 3, Git and Node 18+."""

import argparse
import hashlib
import itertools
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time

BASE = """function recall(events, guest, topic) {
  const entry = events.find(e => e.guest === guest && e.topic === topic);
  return entry?.value ?? null;
}
"""
ENV = {
    **os.environ,
    "GIT_CONFIG_GLOBAL": os.devnull,
    "GIT_CONFIG_NOSYSTEM": "1",
    "LC_ALL": "C",
    "GIT_AUTHOR_NAME": "Michi",
    "GIT_COMMITTER_NAME": "Koko",
    "GIT_AUTHOR_EMAIL": "michi@example.invalid",
    "GIT_COMMITTER_EMAIL": "koko@example.invalid",
    "GIT_AUTHOR_DATE": "2001-01-01T00:00:00Z",
    "GIT_COMMITTER_DATE": "2001-01-01T00:00:00Z",
}


def git(place, *args):
    return subprocess.run(
        ["git", "-c", "core.hooksPath=/dev/null", "-c", "commit.gpgSign=false", *args],
        cwd=place,
        env=ENV,
        check=True,
        text=True,
        capture_output=True,
    ).stdout


def compact(data):
    return json.dumps(data, separators=(",", ":"), ensure_ascii=False)


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()


def event(guest, topic, revision, seq, value):
    return dict(guest=guest, topic=topic, revision=revision, seq=seq, value=value)


def case(key, name, events, guest, topic, expected, lesson):
    return dict(
        id=key,
        name=name,
        events=events,
        guest=guest,
        topic=topic,
        expected=expected,
        lesson=lesson,
    )


def fixtures():
    def k(rev, seq, value, topic="snack"):
        return event("Koko", topic, rev, seq, value)

    def a(rev, seq, value, topic="ribbon"):
        return event("Aoi", topic, rev, seq, value)

    return {
        "gate": [
            case(
                "first",
                "Koko changes her snack",
                [k(1, 1, "plum"), k(2, 2, "peach")],
                "Koko",
                "snack",
                "peach",
                "revision",
            ),
            case("empty", "Empty visitor card", [], "Michi", "song", None, "scope"),
        ],
        "shelves": [
            case(
                "erased",
                "The erased plum",
                [k(1, 1, "plum"), k(2, 2, None)],
                "Koko",
                "snack",
                None,
                "erase",
            ),
            case(
                "late",
                "A late cart of old pages",
                [k(3, 4, "pear"), k(1, 1, "plum")],
                "Koko",
                "snack",
                "pear",
                "revision",
            ),
            case(
                "topic",
                "Two shelves for one cat",
                [k(2, 1, "plum"), k(8, 2, "blue", "ribbon")],
                "Koko",
                "snack",
                "plum",
                "scope",
            ),
            case(
                "tie",
                "Two marks on revision four",
                [k(4, 1, "plum"), k(4, 2, "melon")],
                "Koko",
                "snack",
                "melon",
                "tie",
            ),
            case(
                "again",
                "A preference after deletion",
                [k(2, 1, None), k(3, 2, "rice")],
                "Koko",
                "snack",
                "rice",
                "erase",
            ),
        ],
        "seal": [
            case(
                "forget",
                "Aoi retires her ribbon",
                [a(5, 8, None), a(4, 2, "green")],
                "Aoi",
                "ribbon",
                None,
                "erase",
            ),
            case(
                "restore",
                "Aoi changes her mind",
                [a(5, 8, None), a(8, 2, "white"), a(1, 1, "red")],
                "Aoi",
                "ribbon",
                "white",
                "revision",
            ),
            case(
                "tie-drop",
                "The later mark erases",
                [a(3, 8, "blue"), a(3, 9, None)],
                "Aoi",
                "ribbon",
                None,
                "tie",
            ),
            case(
                "mix",
                "Separate guests and topics",
                [a(3, 3, "teal"), k(8, 4, "gold", "ribbon"), a(9, 5, "miso", "soup")],
                "Aoi",
                "ribbon",
                "teal",
                "scope",
            ),
            case(
                "absent",
                "Another guest visits",
                [a(3, 5, "white")],
                "Michi",
                "ribbon",
                None,
                "scope",
            ),
        ],
    }


def compose(scope, erase, order):
    condition = "e.guest === guest" + (
        " && e.topic === topic" if scope == "shelf" else ""
    )
    if erase == "skip":
        condition += " && e.value !== null"
    choose = {
        "arrival": "  const entry = matching.at(-1);",
        "revision": "  matching.sort((a, b) => b.revision - a.revision);\n  const entry = matching[0];",
        "sequence": "  matching.sort((a, b) => b.revision - a.revision || b.seq - a.seq);\n  const entry = matching[0];",
    }[order]
    return (
        "function recall(events, guest, topic) {\n  const matching = events.filter(e => "
        + condition
        + ");\n"
        + choose
        + "\n  return entry?.value ?? null;\n}\n"
    )


# Load the candidate file as written. The evaluator and its expected answers live outside its worktree.
TEST = """
const fs = require('node:fs'), vm = require('node:vm');
const source = fs.readFileSync('reader.js','utf8'), cases = JSON.parse(fs.readFileSync(0,'utf8'));
const start = process.hrtime.bigint(), cpu = process.cpuUsage();
const context = vm.createContext({});
new vm.Script(source).runInContext(context,{timeout:1000});
const result = cases.map(c=>{
  context.input = JSON.parse(JSON.stringify(c.events)); context.guest = c.guest; context.topic = c.topic;
  const actual = new vm.Script('recall(input, guest, topic)').runInContext(context,{timeout:1000});
  return {id:c.id, actual:actual===undefined ? {type:'undefined'} : actual, pass:actual===c.expected};
});
const elapsed=Number(process.hrtime.bigint()-start)/1e6, used=process.cpuUsage(cpu);
console.log(JSON.stringify({result, elapsed, cpuMs:(used.user+used.system)/1000}));
"""


def snapshot(base, tree, ident, source, suites):
    git(base, "worktree", "add", "--quiet", "--detach", str(tree), "HEAD")
    (tree / "reader.js").write_text(source)
    git(tree, "add", "reader.js")
    git(tree, "commit", "--quiet", "--allow-empty", "-m", "Repair " + ident)
    revision = git(tree, "rev-parse", "HEAD").strip()
    blob = git(tree, "rev-parse", "HEAD:reader.js").strip()
    receipts = {}
    for name, cases in suites.items():
        raw = compact(cases)
        start = time.perf_counter_ns()
        run = subprocess.run(
            ["node", "-e", TEST],
            cwd=tree,
            text=True,
            input=raw,
            capture_output=True,
            check=True,
            timeout=10,
        )
        wall = (time.perf_counter_ns() - start) / 1e6
        measured = json.loads(run.stdout)
        receipts[name] = dict(
            revision=revision,
            sourceSha=digest(source),
            suiteSha=digest(raw),
            results=measured["result"],
            wallMs=round(wall, 3),
            cpuMs=measured["cpuMs"],
        )
    if git(tree, "status", "--porcelain"):
        raise RuntimeError("Candidate changed while it was being verified.")
    return dict(
        id=ident,
        revision=revision,
        blob=blob,
        tree=git(tree, "rev-parse", "HEAD^{tree}").strip(),
        commitText=git(tree, "cat-file", "commit", "HEAD"),
        source=source,
        sourceSha=digest(source),
        diff=git(tree, "diff", "--no-color", "HEAD^", "HEAD", "--", "reader.js"),
        receipts=receipts,
    )


def run_lab(custom=None):
    suites = fixtures()
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        base = root / "library"
        base.mkdir()
        git(base, "init", "--quiet", "--object-format=sha1")
        (base / "reader.js").write_text(BASE)
        git(base, "add", "reader.js")
        git(base, "commit", "--quiet", "-m", "Open the Moonseal Memory Vault")
        parent = git(base, "rev-parse", "HEAD").strip()
        candidates = {}
        for settings in itertools.product(
            ("guest", "shelf"), ("skip", "keep"), ("arrival", "revision", "sequence")
        ):
            key = "-".join(settings)
            candidates[key] = snapshot(
                base, root / key, key, compose(*settings), suites
            )
        if custom:
            candidates["my-patch"] = snapshot(
                base, root / "my-patch", "my-patch", custom.read_text(), suites
            )
        return dict(parent=parent, suites=suites, candidates=candidates)


def deterministic(book):
    for c in book["candidates"].values():
        for receipt in c["receipts"].values():
            receipt.pop("wallMs")
            receipt.pop("cpuMs")
    return book


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--record", type=Path, help="Write the measured lab JSON")
    parser.add_argument(
        "--check",
        type=Path,
        help="Compare reproducible identities and outcomes to a prior run",
    )
    parser.add_argument(
        "--patch",
        type=Path,
        help="Also test your own reader.js defining recall(events,guest,topic)",
    )
    args = parser.parse_args()
    book = run_lab(args.patch)
    if args.record:
        args.record.write_text(json.dumps(book, indent=2, ensure_ascii=False) + "\n")
    for k, c in book["candidates"].items():
        outcomes = [
            sum(r["pass"] for r in x["results"]) for x in c["receipts"].values()
        ]
        print(
            k,
            c["revision"][:10],
            *outcomes,
            round(sum(x["wallMs"] for x in c["receipts"].values()), 2),
            "ms",
        )
    if args.check:
        if deterministic(book) != deterministic(json.loads(args.check.read_text())):
            raise SystemExit("Revision, source, test suite or outcome changed.")
        print(
            "PASS reproduced all Git identities, cases and outcomes. Timings were measured again."
        )
