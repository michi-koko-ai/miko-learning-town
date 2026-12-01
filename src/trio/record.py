"""Refresh the public replay fixtures with Python 3.11+. --check compares the real runtime with the fixture."""
import argparse
import asyncio
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "examples"))
from lantern_trio import POLICIES, TIMINGS, rehearse


async def record():
    return {policy: {timing: await rehearse(policy, timing) for timing in TIMINGS}
            for policy in POLICIES}


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    data = json.dumps(asyncio.run(record()), ensure_ascii=False, separators=(",",":"))
    content = "/* Recorded by src/trio/record.py using real Python asyncio tasks. */\nconst TrioCues = " + data + ";\nif(typeof module!=='undefined' && module.exports)module.exports=TrioCues;\n"
    output = ROOT / "dist" / "trio-cues.js"
    if args.check:
        if output.read_text() != content:
            raise SystemExit("Trio cue sheet differs from the Python rehearsal.")
        print("PASS Browser cue sheet matches six fresh asyncio runs.")
    else:
        output.write_text(content)
