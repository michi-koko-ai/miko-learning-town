"""Check the public Tanabata cases against fresh SDK processes and the paper shop."""

import argparse
import json
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "examples"))
from tanabata_workshop import collect, prepare_shop, read_shop, stamp  # noqa: E402

parser = argparse.ArgumentParser()
parser.add_argument("--graph-python", default=sys.executable)
parser.add_argument("--sdk-python", default=sys.executable)
args = parser.parse_args()
actual = collect(args.graph_python, args.sdk_python)
assert actual == json.loads((root / "dist/examples/tanabata-receipts.json").read_text())
assert actual == json.loads((root / "src/tanabata/receipts.json").read_text())
assert (root / "dist/examples/tanabata_workshop.py").read_bytes() == (
    root / "examples/tanabata_workshop.py"
).read_bytes()
for case, expected in {
    "graph-early-decline": [1, 2],
    "graph-early-approve": [1, 2],
    "graph-guarded-decline": [0, 0],
    "graph-guarded-approve": [0, 1],
    "sdk-plain-decline": [0, 0],
    "sdk-plain-approve": [0, 1, 2],
    "sdk-keyed-decline": [0, 0],
    "sdk-keyed-approve": [0, 1, 1],
}.items():
    series = actual[case]
    assert [len(s["receipts"]) for s in series] == expected
    assert [s["paused"] for s in series] == [True] + [False] * (len(series) - 1)
    if case.startswith("graph"):
        assert series[-1]["events"].count("enter window") == 2
    else:
        assert series[0]["request"] == {
            "tool": "stamp_star",
            "call": "call-7",
            "arguments": {"guest": "Koko"},
        }
    print("PASS", case, expected)
with tempfile.TemporaryDirectory() as temp:
    folder = Path(temp)
    prepare_shop(folder, True)
    with ThreadPoolExecutor(max_workers=2) as workers:
        futures = [workers.submit(stamp, folder, "Koko", True) for _ in range(2)]
        assert [f.result() for f in futures] == ["S-1", "S-1"]
    try:
        stamp(folder, "Michi", True)
    except ValueError:
        pass
    else:
        raise AssertionError("Reused wish key accepted another guest")
    assert read_shop(folder)["receipts"] == ["S-1"]
print(
    "PASS 18 worker processes matched the published receipts. Two concurrent requests shared one receipt. A changed guest was refused."
)
