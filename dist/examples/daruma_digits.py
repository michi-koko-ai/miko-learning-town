"""Prepare the Daruma Stamp Dojo dataset from UCI, using only Python's standard library."""

import argparse
import csv
import hashlib
import io
import json
import random
import urllib.request
import zipfile
from pathlib import Path

ARCHIVE = "https://archive.ics.uci.edu/static/public/80/optical+recognition+of+handwritten+digits.zip"
SHA256 = "0d7b054fea010270e9b3f06411c654c5e59547732ad626381980baffe0a23fb0"


def groups(archive, member):
    rows = [[] for _ in range(4)]
    with archive.open(member) as handle:
        for index, row in enumerate(csv.reader(io.TextIOWrapper(handle)), 1):
            label = int(row[-1])
            if label >= 4:
                continue
            pixels = list(map(int, row[:-1]))
            if len(pixels) != 64 or any(p not in range(17) for p in pixels):
                raise ValueError(f"Invalid stamp on {member} row {index}")
            rows[label].append([index, "".join(chr(65 + p) for p in pixels)])
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, help="Optional local copy of the UCI ZIP")
    parser.add_argument("--out", type=Path, default=Path("daruma-digits.json"))
    args = parser.parse_args()
    if args.archive:
        raw = args.archive.read_bytes()
    else:
        with urllib.request.urlopen(ARCHIVE, timeout=60) as response:
            raw = response.read()
    if hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError("The source archive differs from the pinned UCI release")
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        training = groups(archive, "optdigits.tra")
        test = groups(archive, "optdigits.tes")
    for label, stamps in enumerate(training):
        random.Random(4100 + label).shuffle(stamps)
    result = {
        "attribution": "Adapted from E. Alpaydin and C. Kaynak (1998), Optical Recognition of Handwritten Digits, UCI, DOI 10.24432/C50P49. CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).",
        "format": "Four class buckets per split. Each pair is the one-based row in its source file and 64 cell intensities encoded A=0 through Q=16.",
        "train": [g[:96] for g in training],
        "practice": [g[96:128] for g in training],
        "exam": test,
    }
    args.out.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    for name in ("train", "practice", "exam"):
        print(name, [len(bucket) for bucket in result[name]])


if __name__ == "__main__":
    main()
