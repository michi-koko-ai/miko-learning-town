"""Compare native JSONL outputs with every recorded bakery trace."""

import json
from pathlib import Path
import sys

if len(sys.argv) != 3:
    raise SystemExit("Usage: python compare.py pi.jsonl openai.jsonl")
recorded = json.loads(Path(__file__).with_name("traces.json").read_text())
for name, file, count in zip(("pi", "openai"), sys.argv[1:], (19, 20)):
    rows = [json.loads(line) for line in Path(file).read_text().splitlines()]
    if rows != recorded[name] or len(rows) != count:
        raise SystemExit(f"Mismatch in {name} receipts")
    print(f"PASS {count} native {name} traces")
