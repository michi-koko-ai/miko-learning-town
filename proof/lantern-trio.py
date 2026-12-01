"""Check real child lifetimes and output ordering in six deterministic rehearsals (Python 3.11+)."""
import asyncio
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "examples"))
from lantern_trio import POLICIES, TIMINGS, rehearse


async def check():
    for policy in POLICIES:
        for timing in TIMINGS:
            frames = await asyncio.wait_for(rehearse(policy, timing), timeout=5)
            fork, end = frames[-2:]
            expected = {"group": "group error", "gather": "first error", "collect": "results"}
            assert end["borrowed"] == [] and end["parent"] == expected[policy]
            assert end["scouts"]["gold"] == "failed" and end["scouts"]["red"] == "returned"
            assert end["scouts"]["blue"] == ("cancelled" if (policy, timing) == ("group", "late") else "returned")
            assert end["slips"] == (["red"] if (policy, timing) == ("group", "late") else ["red","blue"])
            if timing == "late" and policy != "group":
                assert fork["borrowed"] == ["blue"] and fork["scouts"]["blue"] == "waiting"
                assert fork["parent"] == ("first error" if policy == "gather" else "joining")
            if policy == "collect":
                assert end["items"] == ["red notice", "LookupError", "blue notice"]
            assert frames == await rehearse(policy,timing)
    print("PASS Six real asyncio rehearsals: sibling cancellation, early parent error, partial results, cleanup, preserved observations and deterministic cue order.")


asyncio.run(check())
