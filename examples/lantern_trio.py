"""Three read-only scouts return market notices to one agent coordinator.

Run with Python 3.11 or newer:
    python3.11 examples/lantern_trio.py --policy group --timing late
    python3.11 examples/lantern_trio.py --policy gather --timing late
    python3.11 examples/lantern_trio.py --policy collect --timing early

The director releases asyncio.Event gates. The six replays have no wall-clock races.
"""
import argparse
import asyncio
import json


NAMES = ("red", "gold", "blue")
POLICIES = ("group", "gather", "collect")
TIMINGS = ("early", "late")


async def rehearse(policy, timing):
    if policy not in POLICIES or timing not in TIMINGS:
        raise ValueError("Choose a rehearsal policy and a timing.")
    gates = {n: asyncio.Event() for n in NAMES}
    ready = {n: asyncio.Event() for n in NAMES}
    settled = {n: asyncio.Event() for n in NAMES}
    parent_done = asyncio.Event()
    states = {n: "waiting" for n in NAMES}
    lamps = set()
    slips = []
    parent = {"state": "joining", "items": []}
    tasks, frames = [], []

    async def scout(name):
        lamps.add(name)
        ready[name].set()
        try:
            await gates[name].wait()
            if name == "gold":
                states[name] = "failed"
                raise LookupError("gold notice missing")
            states[name] = "returned"
            slips.append(name)
            return name + " notice"
        except asyncio.CancelledError:
            states[name] = "cancelled"
            raise
        finally:
            lamps.remove(name)
            settled[name].set()

    async def coordinate():
        try:
            if policy == "group":
                async with asyncio.TaskGroup() as group:
                    tasks.extend(group.create_task(scout(n)) for n in NAMES)
            else:
                tasks.extend(asyncio.create_task(scout(n)) for n in NAMES)
                results = await asyncio.gather(*tasks, return_exceptions=policy == "collect")
                parent["items"] = [type(x).__name__ if isinstance(x, Exception) else x for x in results]
                parent["state"] = "results"
        except LookupError:
            parent["state"] = "first error"
        except ExceptionGroup as group:
            if not all(isinstance(error, LookupError) for error in group.exceptions):
                raise
            parent["state"] = "group error"
        finally:
            parent_done.set()

    def frame(beat):
        frames.append({"beat": beat, "scouts": states.copy(), "borrowed": sorted(lamps),
                       "slips": slips.copy(), "parent": parent["state"], "items": parent["items"].copy()})

    async def cue(name):
        gates[name].set()
        await settled[name].wait()

    owner = asyncio.create_task(coordinate())
    try:
        await asyncio.gather(*(event.wait() for event in ready.values()))
        frame("crew ready")
        await cue("red")
        frame("red returns")
        if timing == "early":
            await cue("blue")
            frame("blue returns early")
        await cue("gold")
        # A collecting parent still needs blue's result. The two error policies can finish now.
        if policy != "collect" or timing == "early":
            await parent_done.wait()
        frame("gold fails")
        gates["blue"].set()
        await owner
        await asyncio.gather(*tasks, return_exceptions=True)
        frame("all scouts settled")
    finally:
        for task in [owner, *tasks]:
            if not task.done():
                task.cancel()
        await asyncio.gather(owner, *tasks, return_exceptions=True)
    return frames


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--policy", choices=POLICIES, default="group")
    cli.add_argument("--timing", choices=TIMINGS, default="late")
    args = cli.parse_args()
    print(json.dumps(asyncio.run(rehearse(args.policy, args.timing)), indent=2))
