"""Observe Google ADK's local memory search before and after indexing event text."""

import argparse
import asyncio
import json
from pathlib import Path
from importlib.metadata import version

from google.adk.events import Event, EventActions
from google.adk.memory import InMemoryMemoryService
from google.adk.sessions import InMemorySessionService
from google.genai import types


async def main(output):
    sessions = InMemorySessionService()
    memory = InMemoryMemoryService()
    key = {"app_name": "bakery", "user_id": "koko", "session_id": "order"}
    session = await sessions.create_session(**key)
    await sessions.append_event(
        session,
        Event(
            id="state-change",
            author="clerk",
            invocation_id="visit",
            actions=EventActions(state_delta={"user:flavor": "plum"}),
        ),
    )

    async def hits(word, user="koko", app="bakery"):
        result = await memory.search_memory(app_name=app, user_id=user, query=word)
        return [
            [part.text for part in row.content.parts or [] if part.text]
            for row in result.memories
        ]

    await memory.add_session_to_memory(await sessions.get_session(**key))
    state_only = await hits("plum")
    await sessions.append_event(
        session,
        Event(
            id="spoken",
            author="user",
            invocation_id="visit",
            content=types.Content(
                role="user", parts=[types.Part(text="Pack the silver thimble.")]
            ),
        ),
    )
    before = await hits("thimble")
    await memory.add_session_to_memory(await sessions.get_session(**key))
    after = await hits("thimble")
    await memory.add_session_to_memory(await sessions.get_session(**key))
    repeated = await hits("thimble")
    report = {
        "stateOnly": state_only,
        "beforeIndex": before,
        "afterIndex": after,
        "repeatIndex": repeated,
        "differentGuest": await hits("thimble", "michi"),
        "differentHouse": await hits("thimble", app="ferry"),
        "stateWordAfterIndex": await hits("plum"),
    }
    for name in [
        "stateOnly",
        "beforeIndex",
        "differentGuest",
        "differentHouse",
        "stateWordAfterIndex",
    ]:
        assert report[name] == [], report
    assert after == repeated == [["Pack the silver thimble."]], report
    output.write_text(
        json.dumps({"adk": version("google-adk"), "queries": report}, indent=2) + "\n"
    )
    print(
        "State alone, before indexing, after indexing, repeat indexing, other guest and other house checked."
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("output", type=Path)
    asyncio.run(main(p.parse_args().output))
