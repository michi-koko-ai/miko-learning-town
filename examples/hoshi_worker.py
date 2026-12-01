"""Run with Python 3.12 and temporalio==1.37.0.

The first run downloads the official local Temporal development server.
All clients connect to an ephemeral server on this machine. Pass --out runs.json
to store just the JSON alongside the development server’s startup messages.
"""
import argparse
import asyncio
import json
import sqlite3
import tempfile
from contextlib import closing
from datetime import timedelta
from pathlib import Path

from temporalio import activity, workflow
from temporalio.api.enums.v1 import EventType
from temporalio.testing import WorkflowEnvironment
from temporalio.worker import UnsandboxedWorkflowRunner, Worker


class Stall:
    def __init__(self, path):
        self.path = path
        with closing(sqlite3.connect(path)) as db:
            db.execute("CREATE TABLE receipts(wish TEXT PRIMARY KEY, effect TEXT NOT NULL)")
            db.commit()

    @activity.defn
    async def stamp(self, slip: list[str]) -> str:
        with closing(sqlite3.connect(self.path)) as db:
            db.execute("INSERT OR IGNORE INTO receipts VALUES(?, ?)", slip)
            receipt = db.execute("SELECT effect FROM receipts WHERE wish=?", slip[:1]).fetchone()[0]
            if receipt != slip[1]:
                raise ValueError("Conflicting effect for the same wish")
            db.commit()
        return receipt


@workflow.defn
class Wish:
    def __init__(self):
        self.pier = "Willow"
        self.ready = False
        self.cancelled = False
        self.phase = "starting"

    @workflow.signal
    def observe(self, notice: list[str]):
        kind, pier = notice
        if kind == "amend":
            self.pier = pier
            self.ready = False
        elif kind == "cancel":
            self.cancelled = True
        elif kind == "dock" and pier == self.pier:
            self.ready = True

    @workflow.query
    def state(self) -> str:
        return self.phase

    @workflow.run
    async def run(self, mode: str) -> str:
        self.phase = "armed"
        if mode == "timer":
            await workflow.sleep(timedelta(seconds=2))
            effect = "Pack Mugi’s gift"
        else:
            await workflow.wait_condition(lambda: self.ready or self.cancelled)
            effect = "Ring Koko’s bell at " + self.pier
        if self.cancelled:
            return "withdrawn"
        return await workflow.execute_activity(Stall.stamp,
            [workflow.info().workflow_id, effect],
            start_to_close_timeout=timedelta(seconds=5))


async def run_case(env, stall, mode, notices):
    queue = "stall-" + mode

    def worker():
        return Worker(env.client, task_queue=queue, workflows=[Wish],
                      activities=[stall.stamp], workflow_runner=UnsandboxedWorkflowRunner())

    async with worker():
        handle = await env.client.start_workflow(Wish.run, mode, id=mode, task_queue=queue)
        assert await handle.query(Wish.state) == "armed"
    # The service keeps history while no worker is polling this queue.
    for message in notices:
        await handle.signal(Wish.observe, message)
    async def events_so_far():
        history = await handle.fetch_history()
        return [EventType.Name(e.event_type).removeprefix("EVENT_TYPE_") for e in history.events]

    async with asyncio.timeout(12):
        while True:
            before = await events_so_far()
            if mode != "timer" or "TIMER_FIRED" in before:
                break
            await asyncio.sleep(0.1)
    with closing(sqlite3.connect(stall.path)) as db:
        receipt_count = db.execute("SELECT count(*) FROM receipts WHERE wish=?", (mode,)).fetchone()[0]
    paused = {"signalsAccepted": before.count("WORKFLOW_EXECUTION_SIGNALED"),
              "timersFired": before.count("TIMER_FIRED"),
              "activitiesCompleted": before.count("ACTIVITY_TASK_COMPLETED"),
              "receipts": receipt_count}
    assert paused == {"signalsAccepted": len(notices), "timersFired": int(mode == "timer"),
                      "activitiesCompleted": 0, "receipts": 0}
    async with worker():
        result = await asyncio.wait_for(handle.result(), timeout=30)
    events = await events_so_far()
    fields = ["WORKFLOW_EXECUTION_SIGNALED", "TIMER_STARTED", "TIMER_FIRED",
              "ACTIVITY_TASK_COMPLETED", "WORKFLOW_EXECUTION_COMPLETED"]
    counts = {name: events.count(name) for name in fields}
    assert counts["WORKFLOW_EXECUTION_SIGNALED"] == len(notices)
    assert counts["WORKFLOW_EXECUTION_COMPLETED"] == 1
    assert counts["ACTIVITY_TASK_COMPLETED"] == (mode != "withdraw")
    if mode == "timer":
        assert counts["TIMER_STARTED"] == counts["TIMER_FIRED"] == 1
    with closing(sqlite3.connect(stall.path)) as db:
        receipts = [r[0] for r in db.execute("SELECT effect FROM receipts WHERE wish=?", (mode,))]
    return {"case": mode, "signalsWhileWorkerStopped": notices,
            "whileStopped": paused, "result": result, "history": counts, "receipts": receipts}


async def main(output):
    cache = Path(tempfile.gettempdir()) / "miko-hoshi-temporal-server"
    cache.mkdir(exist_ok=True)
    async with await WorkflowEnvironment.start_local(ip="127.0.0.1", ui=False,
                download_dest_dir=str(cache), dev_server_log_level="error") as env:
        with tempfile.TemporaryDirectory() as tmp:
            stall = Stall(Path(tmp) / "receipts.sqlite")
            cases = [
                await run_case(env, stall, "event", [["poster", "Willow"], ["amend", "Plum"],
                               ["dock", "Willow"], ["dock", "Plum"], ["dock", "Plum"]]),
                await run_case(env, stall, "timer", []),
                await run_case(env, stall, "withdraw", [["cancel", ""], ["dock", "Willow"]])]
            assert [c["receipts"] for c in cases] == [
                ["Ring Koko’s bell at Plum"], ["Pack Mugi’s gift"], []]
            content = json.dumps(cases, indent=2) + "\n"
            if output:
                output.write_text(content, encoding="utf-8")
            else:
                print(content, end="")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path)
    asyncio.run(main(parser.parse_args().out))
