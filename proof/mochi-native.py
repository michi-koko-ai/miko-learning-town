"""Regrade the browser's runnable Node lab and independently enumerate the coin bowl."""
import itertools
import json
import math
import statistics
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]
report = json.loads(subprocess.check_output(["node", root / "dist" / "mochi-jury.mjs"]))
flavors = ["matcha", "plum", "sesame", "yuzu"]


def standard_error(values):
    return statistics.stdev(values) / math.sqrt(len(values))


for fair, (wins, losses) in {"blossom": (6, 0), "lantern": (10, 4)}.items():
    result = report[fair]
    differences = []
    for number, row in enumerate(result["rows"]):
        order = f"{fair[0].upper()}-{number + 1:02d}"
        required = flavors[(number + 1) % 4]
        assert row["id"] == order and row["wanted"] == required
        grades = []
        for helper in ("paper", "ribbon"):
            delivery = row[helper]
            observed, packed = delivery["trace"]
            assert observed["tool"] == "read_order" and observed["source"] == helper
            assert packed["tool"] == "pack" and packed["order"] == order
            assert packed["flavor"] == observed["flavor"] == delivery["box"]["flavor"]
            assert packed["flavor"] == flavors[(number + observed["revision"] - 1) % 4]
            grades.append(delivery["box"]["order"] == order and packed["flavor"] == required)
        assert grades == [row["oldPass"], row["newPass"]]
        differences.append(int(grades[1]) - int(grades[0]))
        assert row["difference"] == differences[-1]
    assert len(differences) == 20 and differences.count(1) == wins and differences.count(-1) == losses
    stats = result["results"]
    assert stats["paper"] == 10 and stats["ribbon"] == 16 and stats["net"] == 6
    assert math.isclose(statistics.mean(differences), stats["gain"])
    assert math.isclose(standard_error(differences), stats["se"])
    tail = sum(abs(sum(p)) >= abs(sum(differences)) for p in itertools.product([-1, 1], repeat=wins + losses))
    assert math.isclose(tail / 2 ** (wins + losses), stats["p"])
    echo = result["fourSlips"]
    assert echo["slips"] == 80 and echo["customers"] == 20
    assert math.isclose(standard_error(differences * 4), echo["naiveSE"])
    assert math.isclose(standard_error(differences), echo["orderSE"])
    assert result["pilotOpens"] == (fair == "blossom")
    print(f"PASS {fair}: twenty signed requests and forty boxes, {wins} improved, {losses} regressed, "
          f"paired SE {stats['se']:.8f}, exact two-sided tail {tail}/{2 ** (wins + losses)}.")

sweep = report["timingSweep"]
assert {s["row"]["id"] for s in sweep} == {"L-07"}
for s in sweep:
    for helper in ("paper", "ribbon"):
        expected = "yuzu" if s[helper + "Arrival"] <= 100 else "sesame"
        assert s["row"][helper]["box"]["flavor"] == expected
assert [s["row"]["difference"] for s in sweep] == [-1, 0, 1, -1]
print("PASS Four timing schedules, eight freshly packed boxes, one customer and a mean difference of -0.25.")

for name, result, correct, reads in [
    ("blossom", report["sealedExample"]["blossom"], 16, 24),
    ("lantern", report["sealedExample"]["lantern"], 20, 24),
    ("rain", report["rainTransfer"], 7, 14),
]:
    observed_reads = 0
    correct_boxes = 0
    for i, row in enumerate(result["rows"]):
        trace = row["delivery"]["trace"]
        assert trace[0]["source"] == "ribbon"
        assert len(trace) == (3 if trace[0]["revision"] == 1 else 2)
        if len(trace) == 3:
            assert trace[1]["source"] == "paper"
        observed_reads += len(trace) - 1
        newest = max(trace[:-1], key=lambda event: event["revision"])
        assert row["delivery"]["box"]["flavor"] == newest["flavor"]
        correct_boxes += row["delivery"]["box"]["flavor"] == flavors[(i + 1) % 4]
    assert correct_boxes == correct == result["filled"]
    assert observed_reads == reads == result["reads"]
    print(f"PASS {name} sealed recipe: {correct} verified boxes, {reads} actual lookups.")
