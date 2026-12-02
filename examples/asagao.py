"""Reproduce the nursery beds with Python 3. Download the pinned source once, or
pass --source forget_memory.py. No package installation or model is needed.
"""

import argparse
import ast
import hashlib
import json
import math
import urllib.request
from pathlib import Path

REVISION = "3869efcc2c5847e78353b4c53056903f5d1730a6"
URL = (
    "https://raw.githubusercontent.com/zhongwanjun/MemoryBank-SiliconFriend/"
    + REVISION
    + "/memory_bank/memory_retrieval/forget_memory.py"
)
DIGEST = "d9b6d689fbaa4cb14b65f67f36e38cbafb70475e870f4c6a6f9cbc33ae5d55d0"


def published_curve(data):
    if hashlib.sha256(data).hexdigest() != DIGEST:
        raise ValueError("Source bytes differ from the recorded revision.")
    tree = ast.parse(data)
    fn = next(
        node
        for node in tree.body
        if isinstance(node, ast.FunctionDef) and node.name == "forgetting_curve"
    )
    # Only the verified pure function runs. The upstream file also imports a vector database.
    namespace = {"math": math, "__builtins__": {}}
    module = ast.Module(body=[fn], type_ignores=[])
    exec(compile(module, "pinned:forget_memory.py", "exec"), namespace)
    return namespace[fn.name]


def sample(source):
    snapshot = published_curve(source)
    rows = []
    for age in range(7):
        for strength in (1, 2, 3):
            paper = math.exp(-age / strength)
            pinned = snapshot(age, strength)
            rows.append(dict(age=age, strength=strength, paper=paper, pinned=pinned))
    witnesses = []
    for age in range(7):
        for draw in range(100):
            outcomes = [
                [draw / 100 <= f(age, s) for s in (1, 3)]
                for f in (lambda t, s: math.exp(-t / s), snapshot)
            ]
            if outcomes == [[False, True], [True, False]]:
                witnesses.append([age, draw])
    nightly = True
    visits = []
    for day, draw in enumerate((30, 20, 4), start=1):
        keep = draw / 100 <= math.exp(-day)
        visits.append(
            dict(
                day=day,
                draw=draw,
                inspected=nightly,
                swept=nightly and keep,
                finalOnly=keep if day == 3 else True,
            )
        )
        nightly = nightly and keep
    return dict(
        revision=REVISION,
        sourceSha256=DIGEST,
        rows=rows,
        witnesses=witnesses,
        moth=visits,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    if args.source:
        data = args.source.read_bytes()
    else:
        with urllib.request.urlopen(URL, timeout=25) as response:
            data = response.read()
    report = json.dumps(sample(data), indent=2) + "\n"
    if args.out:
        args.out.write_text(report, encoding="utf-8")
    else:
        print(report, end="")


if __name__ == "__main__":
    main()
