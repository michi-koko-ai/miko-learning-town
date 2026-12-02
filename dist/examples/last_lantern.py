"""Play both last-lantern races against Temporal. Python 3.12, temporalio==1.37.0.
Run python last_lantern.py [--out evidence.json]. The first run downloads the
official development server. The ephemeral server listens only on localhost.
"""
import argparse
import asyncio
import json
import tempfile
from pathlib import Path

from temporalio import workflow
from temporalio.api.enums.v1 import EventType
from temporalio.client import WorkflowUpdateFailedError, WorkflowUpdateStage
from temporalio.exceptions import ApplicationError
from temporalio.testing import WorkflowEnvironment
from temporalio.worker import UnsandboxedWorkflowRunner, Worker


@workflow.defn
class LanternOffice:
    def __init__(self):
        self.ribbon = "blue"
        self.owner = ""
        self.receipt = ""
        self.ribbons_seen = 0
        self.ink_ready = False
        self.closed = False

    @workflow.run
    async def run(self) -> str:
        await workflow.wait_condition(lambda: self.closed and workflow.all_handlers_finished())
        return self.receipt

    @workflow.query
    def board(self) -> dict:
        return {"ribbon": self.ribbon, "available": int(not self.owner),
                "owner": self.owner, "receipt": self.receipt}

    @workflow.query
    def ribbon_count(self) -> int:
        return self.ribbons_seen

    @workflow.query
    def ink_status(self) -> bool:
        return self.ink_ready

    @workflow.signal
    def hang_ribbon(self, color: str):
        self.ribbon = color
        self.ribbons_seen += 1

    @workflow.signal
    def deliver_ink(self):
        self.ink_ready = True

    @workflow.signal
    def close(self):
        self.closed = True

    @workflow.update
    async def reserve(self, guest: str) -> str:
        if self.owner:
            raise ApplicationError("Another handler already holds the lantern.")
        self.owner = guest  # Reserve before yielding to another handler.
        await workflow.wait_condition(lambda: self.ink_ready)
        self.receipt = "STAR-1/" + guest
        return self.receipt

    @reserve.validator
    def validate_reservation(self, guest: str):
        if self.owner:
            raise ValueError("The lantern is already held.")
        if guest not in ("Michi", "Koko"):
            raise ValueError("Unknown guest.")


async def message_history(handle):
    history = await handle.fetch_history()
    events = []
    for event in history.events:
        name = EventType.Name(event.event_type)
        if name.endswith("_EXECUTION_SIGNALED"):
            events.append("Signal/" + event.workflow_execution_signaled_event_attributes.signal_name)
        elif name.endswith("_EXECUTION_UPDATE_ACCEPTED"):
            events.append("Accepted/" + event.workflow_execution_update_accepted_event_attributes.protocol_instance_id)
        elif name.endswith("_EXECUTION_UPDATE_COMPLETED"):
            events.append("Completed/" + event.workflow_execution_update_completed_event_attributes.meta.update_id)
    return events


async def evening(env, guest):
    other = "Koko" if guest == "Michi" else "Michi"
    queue = "lantern-" + guest
    first_id, second_id = "ticket-" + guest, "ticket-" + other

    def worker():
        return Worker(env.client, task_queue=queue, workflows=[LanternOffice],
                      workflow_runner=UnsandboxedWorkflowRunner())

    async with worker():
        handle = await env.client.start_workflow(LanternOffice.run, id=queue, task_queue=queue)
        opened = await handle.query(LanternOffice.board)
        assert opened == {"ribbon": "blue", "available": 1, "owner": "", "receipt": ""}
        assert await message_history(handle) == []

    await handle.signal(LanternOffice.hang_ribbon, "coral")
    asleep = await message_history(handle)
    assert asleep == ["Signal/hang_ribbon"]

    async with worker():
        async with asyncio.timeout(12):
            while (awake := await handle.query(LanternOffice.board))["ribbon"] != "coral":
                await asyncio.sleep(0.02)
        assert await message_history(handle) == asleep
        reservation = await handle.start_update(LanternOffice.reserve, guest, id=first_id,
                                               wait_for_stage=WorkflowUpdateStage.ACCEPTED)
        pending = await handle.query(LanternOffice.board)
        accepted = await message_history(handle)
        assert pending["owner"] == guest and pending["available"] == 0 and pending["receipt"] == ""
        assert accepted == asleep + ["Accepted/" + first_id]
        try:
            await handle.execute_update(LanternOffice.reserve, other, id=second_id)
        except WorkflowUpdateFailedError as error:
            assert "already held" in str(error.cause)
        else:
            raise AssertionError("The competing claim should fail validation.")
        rejected = await message_history(handle)
        assert rejected == accepted
        await handle.signal(LanternOffice.deliver_ink)
        result = await reservation.result()
        complete = await message_history(handle)
        assert complete == accepted + ["Signal/deliver_ink", "Completed/" + first_id]
        repeated = await handle.execute_update(LanternOffice.reserve, guest, id=first_id)
        repeated_history = await message_history(handle)
        assert result == repeated == "STAR-1/" + guest and repeated_history == complete
        final = await handle.query(LanternOffice.board)
        await handle.signal(LanternOffice.close)
        assert await handle.result() == result
    return {"first": guest, "second": other, "openingQuery": opened,
            "afterOfflineSignal": asleep, "afterWakeQuery": awake,
            "afterAcceptance": {"board": pending, "events": accepted},
            "afterRejectedClaim": rejected, "afterCompletion": complete,
            "retryResult": repeated, "afterSameIdRetry": repeated_history, "final": final}


async def mirror_shift(env):
    queue = "mirror-window"

    def worker():
        return Worker(env.client, task_queue=queue, workflows=[LanternOffice],
                      workflow_runner=UnsandboxedWorkflowRunner())

    async with worker():
        handle = await env.client.start_workflow(LanternOffice.run, id=queue, task_queue=queue)
        opening = await handle.query(LanternOffice.board)
    for color in ("coral", "blue"):
        await handle.signal(LanternOffice.hang_ribbon, color)
    queued = await message_history(handle)
    assert queued == ["Signal/hang_ribbon", "Signal/hang_ribbon"]
    async with worker():
        async with asyncio.timeout(12):
            while await handle.query(LanternOffice.ribbon_count) != 2:
                await asyncio.sleep(0.02)
        restored = await handle.query(LanternOffice.board)
        assert opening == restored
        await handle.signal(LanternOffice.deliver_ink)
        async with asyncio.timeout(12):
            while not await handle.query(LanternOffice.ink_status):
                await asyncio.sleep(0.02)
        result = await handle.execute_update(LanternOffice.reserve, "Koko", id="ticket-Koko")
        history = await message_history(handle)
        assert history == queued + ["Signal/deliver_ink", "Accepted/ticket-Koko",
                                    "Completed/ticket-Koko"]
        await handle.signal(LanternOffice.close)
        assert await handle.result() == result
    return {"openingBoard": opening, "restoredBoard": restored, "ribbonInputs": ["coral", "blue"],
            "whileAsleep": queued, "events": history, "receipt": result}


async def main(path):
    cache = Path(tempfile.gettempdir()) / "miko-hoshi-temporal-server"
    cache.mkdir(exist_ok=True)
    async with await WorkflowEnvironment.start_local(ip="127.0.0.1", ui=False,
                download_dest_dir=str(cache), dev_server_log_level="error") as env:
        async with asyncio.timeout(90):
            races = [await evening(env, guest) for guest in ("Michi", "Koko")]
            results = {"races": races, "mirror": await mirror_shift(env)}
    body = json.dumps(results, ensure_ascii=False, indent=2) + "\n"
    if path:
        path.write_text(body)
    else:
        print(body)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path)
    asyncio.run(main(parser.parse_args().out))
