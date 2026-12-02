"""Fit a three-digit ticket reader, calibrate its cutoff and test a paper shutter.

Run with Python 3: python3 suzune_reader.py
For a local archive: python3 suzune_reader.py --archive optdigits.zip
Write the browser model and metrics with --output suzune-reader.json.
Data: E. Alpaydin and C. Kaynak, UCI Optical Recognition of Handwritten Digits,
https://doi.org/10.24432/C50P49, CC BY 4.0. The paper shutter is a town transform.
"""

import argparse
import csv
import hashlib
import io
import json
import math
import random
import urllib.request
import zipfile
from pathlib import Path

URL = "https://archive.ics.uci.edu/static/public/80/optical+recognition+of+handwritten+digits.zip"
ARCHIVE_HASH = "0d7b054fea010270e9b3f06411c654c5e59547732ad626381980baffe0a23fb0"
TEMPERATURE = 8
WIDTHS = [0, 2, 4, 6]


def load(archive):
    if hashlib.sha256(archive).hexdigest() != ARCHIVE_HASH:
        raise ValueError("UCI archive differs from the recorded release")
    with zipfile.ZipFile(io.BytesIO(archive)) as z:
        lines = z.read("optdigits.tra").decode("ascii").splitlines()
    tickets = []
    for i, row in enumerate(csv.reader(lines)):
        label = int(row[-1])
        if label < 3:
            tickets.append((i + 1, list(map(int, row[:-1])), label))
    random.Random(134).shuffle(tickets)
    return tickets


def fit(training):
    centers = []
    for digit in range(3):
        members = [pixels for _, pixels, y in training if y == digit]
        centers.append([sum(col) / len(members) for col in zip(*members)])
    return centers


def scores(pixels, centers, width):
    visible = [0 if i % 8 < width else x for i, x in enumerate(pixels)]
    weights = [
        math.exp(
            -sum((a - b) ** 2 for a, b in zip(visible, center)) / (64 * TEMPERATURE)
        )
        for center in centers
    ]
    return [math.floor(1000 * w / sum(weights)) for w in weights]


def experiment(tickets):
    split1, split2 = len(tickets) * 3 // 5, len(tickets) * 4 // 5
    train, cal, test = tickets[:split1], tickets[split1:split2], tickets[split2:]
    centers = fit(train)
    misses = sorted(1000 - scores(x, centers, 0)[y] for _, x, y in cal)
    rank = (len(cal) + 1) * 80
    rank = (rank + 99) // 100
    cutoff = 1000 - misses[rank - 1] if rank <= len(cal) else 0
    totals = []
    examples = {}
    for width in WIDTHS:
        stats = dict(width=width, covered=0, solo=0, wrongSolo=0, ask=0, clerk=0)
        for row, pixels, label in test:
            points = scores(pixels, centers, width)
            marked = [i for i, p in enumerate(points) if p >= cutoff]
            stats["covered"] += label in marked
            if len(marked) == 1:
                stats["solo"] += 1
                stats["wrongSolo"] += label not in marked
            else:
                stats["ask" if marked else "clerk"] += 1
            if width == 4 and label not in examples and label not in marked:
                clean = scores(pixels, centers, 0)
                if clean[label] >= cutoff:
                    examples[label] = dict(
                        row=row,
                        label=label,
                        pixels=pixels,
                        scores=[scores(pixels, centers, w) for w in WIDTHS],
                    )
        totals.append(stats)
    if len(examples) != 3:
        raise ValueError(
            "Recorded illustrations require a changed example for each digit"
        )
    return dict(
        dataset="Alpaydin & Kaynak (1998), UCI Optical Recognition of Handwritten Digits",
        source="https://doi.org/10.24432/C50P49",
        license="CC BY 4.0",
        split=[len(train), len(cal), len(test)],
        rank=rank,
        cutoff=cutoff,
        temperature=TEMPERATURE,
        centers=centers,
        totals=totals,
        samples=[examples[i] for i in range(3)],
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.archive:
        raw = args.archive.read_bytes()
    else:
        with urllib.request.urlopen(URL, timeout=45) as response:
            raw = response.read()
    result = experiment(load(raw))
    print("Fit, calibration, test:", result["split"])
    print(
        "80% target, rank", result["rank"], "minimum score", result["cutoff"], "/ 1000"
    )
    for stats in result["totals"]:
        print(stats)
    if args.output:
        args.output.write_text(
            json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n"
        )
