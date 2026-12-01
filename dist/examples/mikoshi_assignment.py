"""Mikoshi Ribbon Guild. Install numpy and scipy, then run this file.

The rows are jobs. A column is one worker who can accept one job.
None means the worker did not bid. The two objectives use the same bids.
Run with --crew for a working three-coroutine message exchange on the rain shift.
For a batch, pipe a JSON array of matrices to python mikoshi_assignment.py --json.
"""

import asyncio
import json
import sys

import numpy as np
from scipy.optimize import linear_sum_assignment


def assign(cost):
    """Return a full row-to-worker matching if all jobs can receive a worker."""
    if cost.shape[0] > cost.shape[1]:
        return None
    try:
        rows, cols = linear_sum_assignment(cost)
    except ValueError:
        return None
    return [int(worker) for worker in cols] if len(rows) == cost.shape[0] else None


def solve(bids):
    cost = np.array(
        [[np.inf if v is None else v for v in row] for row in bids], dtype=float
    )
    if cost.ndim != 2 or not cost.size or np.any(cost < 0) or np.any(np.isnan(cost)):
        raise ValueError(
            "Provide a nonempty rectangular matrix of nonnegative bids or null."
        )
    least_work = assign(cost)
    if least_work is None:
        return {"feasible": False}
    # At a time limit, remove every bid that would finish too late. The first
    # threshold with a full matching is the earliest possible last arrival.
    for limit in np.unique(cost[np.isfinite(cost)]):
        least_time = assign(np.where(cost <= limit, cost, np.inf))
        if least_time is not None:
            break
    return {
        "feasible": True,
        "work": float(sum(cost[i, j] for i, j in enumerate(least_work))),
        "last": float(limit),
        "work_order": least_work,
        "clock_order": least_time,
    }


async def crew_shift(board):
    """A manager and local worker coroutines exchange notices, bids, awards and receipts.

    The time fields use the supplied festival simulation clock. Each mailbox is a
    real asyncio queue, and each worker reads only its own bids and finish times.
    """
    bids = board["bids"]
    actual = board.get("observed", bids)
    workers = len(bids[0])
    inboxes = [asyncio.Queue() for _ in range(workers)]
    replies = asyncio.Queue()

    async def worker(w, inbox, prices, times):
        announcement = await inbox.get()
        await replies.put(
            {
                "worker": w,
                "kind": "bid",
                "offers": [
                    [j, prices[j]]
                    for j in announcement["jobs"]
                    if prices[j] is not None
                ],
            }
        )
        order = await inbox.get()
        if order["kind"] == "award":
            job = order["job"]
            if prices[job] is None:
                raise ValueError("Award given to a worker who did not bid")
            await replies.put(
                {"kind": "receipt", "worker": w, "job": job, "finish": times[job]}
            )

    tasks = [
        asyncio.create_task(
            worker(w, inboxes[w], [r[w] for r in bids], [r[w] for r in actual])
        )
        for w in range(workers)
    ]
    jobs = list(range(len(bids)))
    notice = {"kind": "announce", "jobs": jobs}
    for inbox in inboxes:
        await inbox.put(notice)
    offers = sorted([await replies.get() for _ in tasks], key=lambda r: r["worker"])
    received = [[None] * workers for _ in jobs]
    for bid in offers:
        for j, price in bid["offers"]:
            received[j][bid["worker"]] = price
    result = solve(received)
    order = result.get(
        "clock_order" if board.get("goal") == "peak" else "work_order", []
    )
    awards = [{"kind": "award", "job": j, "worker": w} for j, w in enumerate(order)]
    awarded = {a["worker"]: a for a in awards}
    for w, inbox in enumerate(inboxes):
        await inbox.put(awarded.get(w, {"kind": "release"}))
    await asyncio.gather(*tasks)
    receipts = sorted(
        [await replies.get() for _ in awards], key=lambda r: (r["finish"], r["job"])
    )
    return dict(notice=notice, bids=offers, awards=awards, receipts=receipts)


if __name__ == "__main__":
    if sys.argv[1:] == ["--json"]:
        print(json.dumps([solve(m) for m in json.load(sys.stdin)]))
    elif sys.argv[1:] == ["--crew-json"]:
        print(json.dumps([asyncio.run(crew_shift(b)) for b in json.load(sys.stdin)]))
    elif sys.argv[1:] == ["--crew"]:
        print(
            json.dumps(
                asyncio.run(
                    crew_shift(
                        {
                            "bids": [[2, 3, 8], [2, 12, 13], [9, 7, 2]],
                            "observed": [[2, 6, 8], [2, 12, 13], [9, 7, 2]],
                        }
                    )
                ),
                indent=2,
            )
        )
    else:
        demo = {
            "Three ribbons": [[2, 3, 8], [2, 12, 13], [9, 7, 2]],
            "Missing keeper": [[2, None, None], [3, None, None], [None, 4, 2]],
            "Two clocks": [[1, 4, 20], [20, 1, 4], [4, 20, 7]],
        }
        print("Worker columns: 0 Michi, 1 Koko, 2 Pip.")
        for name, matrix in demo.items():
            print(name, json.dumps(solve(matrix)))
