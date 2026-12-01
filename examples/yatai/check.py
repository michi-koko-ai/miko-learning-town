"""Check fresh captures: python check.py pi.json openai.json."""
import json
import sys
from pathlib import Path


def count(record):
    return sum(row["count"] for row in record["ledger"])


def verify(native):
    counter = native["counter"]
    for method in ("plain", "gate", "paper"):
        assert count(counter[method + "-2"]) == 2
    assert count(counter["plain-3"]) == count(counter["paper-3"]) == 3
    assert count(counter["gate-3"]) == 0
    assert counter["paper-3"]["runs"][0]["reply"] == counter["gate-3"]["runs"][0]["reply"]
    assert all(e["where"] != "kitchen" for e in counter["gate-3"]["runs"][0]["events"])
    for method, total in [("gate", 4), ("reserve", 2)]:
        record = native["rush"][method]
        assert count(record) == total
        assert {r["name"] for r in record["runs"]} == {"Michi", "Koko"}
        for run in record["runs"]:
            assert run["events"][0]["text"].endswith("3 places free")
            served = any(row["guest"] == run["name"] for row in record["ledger"])
            assert run["reply"] == ("Plated 2 pieces" if served else "Hold for a larger tray")
    if "fold" in native:
        for order in ["fold-first", "check-first"]:
            assert count(native["fold"][order + "-1-baskets"]) == 2
            assert count(native["fold"][order + "-2-pieces"]) == 2
        assert count(native["fold"]["fold-first-2-baskets"]) == 0
        assert count(native["fold"]["check-first-2-baskets"]) == 4
    print("PASS", native["provider"], "tool observations, effects, overlapping calls and capacity")


if __name__ == "__main__":
    for arg in sys.argv[1:]:
        verify(json.loads(Path(arg).read_text()))
