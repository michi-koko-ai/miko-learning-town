"""Record scoped state in Google ADK on two local backends with fictional guests."""

import argparse
import asyncio
import json
import tempfile
from importlib.metadata import version
from pathlib import Path

from google.adk.events import Event, EventActions
from google.adk.sessions import DatabaseSessionService, InMemorySessionService

KEYS = ("parcel", "user:flavor", "app:closing_bell", "temp:chalk")
DELTA = dict(zip(KEYS, ("ribbon box", "plum", "six bells", "peg seven")))
CASES = {
    "same-order": ("bakery", "koko", "morning"),
    "new-order": ("bakery", "koko", "evening"),
    "other-guest": ("bakery", "michi", "morning"),
    "other-house": ("ferry", "koko", "morning"),
}


def lookup(args):
    app, user, session = args
    return dict(app_name=app, user_id=user, session_id=session)


def visible(state):
    return {key: state[key] for key in KEYS if key in state}


async def snapshot(service):
    out = {}
    for name, case in CASES.items():
        case_session = await service.get_session(**lookup(case))
        out[name] = None if case_session is None else visible(case_session.state)
    return out


async def measure(make_service):
    service = make_service()
    for case in CASES.values():
        await service.create_session(**lookup(case))
    ticket = await service.get_session(**lookup(CASES["same-order"]))
    proposal = Event(
        author="clerk",
        invocation_id="shift",
        partial=True,
        actions=EventActions(state_delta=DELTA.copy()),
    )
    await service.append_event(ticket, proposal)
    after_partial = await snapshot(service)
    event = Event(
        author="clerk",
        invocation_id="shift",
        actions=EventActions(state_delta=DELTA.copy()),
    )
    await service.append_event(ticket, event)
    active = visible(ticket.state)
    after_commit = await snapshot(service)
    stored = await service.get_session(**lookup(CASES["same-order"]))
    receipt = [visible(e.actions.state_delta or {}) for e in stored.events]
    assert after_partial == {name: {} for name in CASES}
    assert active == DELTA
    assert after_commit == {
        "same-order": {k: v for k, v in DELTA.items() if not k.startswith("temp:")},
        "new-order": {k: DELTA[k] for k in ("user:flavor", "app:closing_bell")},
        "other-guest": {"app:closing_bell": "six bells"},
        "other-house": {},
    }, after_commit
    assert receipt == [after_commit["same-order"]]
    if hasattr(service, "close"):
        await service.close()
    reopened = make_service()
    after_restart = await snapshot(reopened)
    if hasattr(reopened, "close"):
        await reopened.close()
    return dict(
        afterPartial=after_partial,
        activeTurn=active,
        afterCommit=after_commit,
        storedEventDeltas=receipt,
        afterRestart=after_restart,
    )


async def main(output):
    with tempfile.TemporaryDirectory(prefix="azukari-db-") as folder:
        db_url = "sqlite+aiosqlite:///" + str(Path(folder) / "cloakroom.sqlite")
        memory = await measure(InMemorySessionService)
        disk = await measure(lambda: DatabaseSessionService(db_url=db_url))
        assert memory["afterRestart"] == {name: None for name in CASES}
        assert disk["afterRestart"] == disk["afterCommit"]
        output.write_text(
            json.dumps(
                dict(
                    adk=version("google-adk"),
                    sqlalchemy=version("sqlalchemy"),
                    aiosqlite=version("aiosqlite"),
                    writes=DELTA,
                    memory=memory,
                    sqlite=disk,
                ),
                indent=2,
            )
            + "\n"
        )
        print(
            "Partial event, active temporary state, four guest views, stored event, new service instances on both backends verified."
        )


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("output", type=Path)
    asyncio.run(main(p.parse_args().output))
