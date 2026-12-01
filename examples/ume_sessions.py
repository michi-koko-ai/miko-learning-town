"""Replay the plum cloakroom. Python 3.12, openai-agents==0.26.1, no API key.

The evening and morning run in separate interpreters. A scripted model reports
only what the real Runner passes to it. All guests and tickets are fictional.
"""

import asyncio
import json
import subprocess
import sys
import tempfile
from importlib.metadata import version
from pathlib import Path

from agents import (
    Agent,
    Model,
    ModelResponse,
    RunConfig,
    Runner,
    SessionSettings,
    SQLiteSession,
    Usage,
)
from openai.types.responses import ResponseOutputMessage, ResponseOutputText

VISITS = {"winter": ["Cedar 2", "Plum 7"], "spring": ["Iris 4", "Reed 9"]}
QUESTION = "Which hook is on my latest ticket?"
MISSING = "Please show me your ticket."
ACK = "Filed at the desk."
GREETING = "The buns smell lovely today."


def messages(items):
    """Normalize the two text formats used by this experiment."""
    rows = []
    for item in items:
        content = item["content"]
        line = (
            content
            if isinstance(content, str)
            else "".join(part["text"] for part in content)
        )
        rows.append({"role": item["role"], "text": line})
    return rows


class Clerk(Model):
    async def get_response(self, system_instructions, input, *args, **kwargs):
        self.seen = messages(input)
        slips = [
            r["text"]
            for r in self.seen
            if r["role"] == "user" and r["text"].startswith("Desk ticket · ")
        ]
        if self.seen[-1]["text"] == QUESTION:
            reply = slips[-1].removeprefix("Desk ticket · ") if slips else MISSING
        else:
            reply = ACK
        output = ResponseOutputMessage(
            type="message",
            id="desk-line",
            role="assistant",
            status="completed",
            content=[
                ResponseOutputText(type="output_text", text=reply, annotations=[])
            ],
        )
        return ModelResponse(output=[output], usage=Usage(), response_id=None)

    async def stream_response(self, *args, **kwargs):
        raise NotImplementedError("The cloakroom uses complete replies.")
        yield


async def file_visit(session, visit):
    agent = Agent(name="Michi", model=Clerk())
    for text in [*("Desk ticket · " + hook for hook in VISITS[visit]), GREETING]:
        await Runner.run(
            agent, text, session=session, run_config=RunConfig(tracing_disabled=True)
        )


async def read_ticket(session, frame, limit=2):
    clerk = Clerk()
    config = RunConfig(tracing_disabled=True)
    if frame == "tail":
        config.session_settings = SessionSettings(limit=limit)
    if frame in ("first", "latest"):

        def select_slip(history, new):
            tickets = [
                h
                for h in history
                if h.get("role") == "user"
                and str(h.get("content")).startswith("Desk ticket · ")
            ]
            return (tickets[:1] if frame == "first" else tickets[-1:]) + new

        config.session_input_callback = select_slip
    agent = Agent(name="Michi", model=clerk)
    stored = messages(await session.get_items())
    answer = await Runner.run(agent, QUESTION, session=session, run_config=config)
    assert clerk.seen[-1] == {"role": "user", "text": QUESTION}
    after = messages(await session.get_items())
    assert after[: len(stored)] == stored and len(after) == len(stored) + 2
    return {"stored": stored, "input": clerk.seen, "answer": answer.final_output}


async def evening(directory):
    warm = None
    for storage in ("paper", "slate"):
        for visit in VISITS:
            path = directory / "cloakroom.db" if storage == "paper" else ":memory:"
            session = SQLiteSession(visit, path)
            try:
                await file_visit(session, visit)
                if storage == "slate" and visit == "winter":
                    warm = await read_ticket(session, "all")
            finally:
                session.close()
    assert warm and warm["answer"] == "Plum 7"
    return warm


async def morning(directory):
    rows = []
    for storage in ("paper", "slate"):
        for visit in VISITS:
            for frame in ("all", "tail", "first", "latest"):
                # Each branch begins with the same evening file. Nothing from a
                # different hypothetical morning should reach this model call.
                if storage == "paper":
                    path = directory / f"{visit}-{frame}.db"
                    path.write_bytes((directory / "cloakroom.db").read_bytes())
                else:
                    path = ":memory:"
                session = SQLiteSession(visit, path)
                try:
                    record = await read_ticket(session, frame)
                finally:
                    session.close()
                count = 6 if storage == "paper" else 0
                history_count = (
                    {"all": 6, "tail": 2, "first": 1, "latest": 1}[frame]
                    if count
                    else 0
                )
                hooks = VISITS[visit]
                expected = (
                    MISSING
                    if not count or frame == "tail"
                    else hooks[0 if frame == "first" else -1]
                )
                assert len(record["stored"]) == count
                assert len(record["input"]) == history_count + 1
                assert record["answer"] == expected
                rows.append(dict(storage=storage, visit=visit, frame=frame, **record))
    windows = []
    for limit in range(1, 7):
        path = directory / f"window-{limit}.db"
        path.write_bytes((directory / "cloakroom.db").read_bytes())
        session = SQLiteSession("winter", path)
        try:
            record = await read_ticket(session, "tail", limit=limit)
        finally:
            session.close()
        assert record["input"][:-1] == record["stored"][-limit:]
        assert record["answer"] == ("Plum 7" if limit >= 4 else MISSING)
        windows.append(dict(limit=limit, **record))
    return {"runs": rows, "windows": windows}


def offline(event, args):
    if event in ("socket.connect", "socket.getaddrinfo"):
        raise RuntimeError("Offline cloakroom")


if __name__ == "__main__":
    sys.addaudithook(offline)
    if len(sys.argv) == 3 and sys.argv[1] in ("evening", "morning"):
        worker = evening if sys.argv[1] == "evening" else morning
        print(json.dumps(asyncio.run(worker(Path(sys.argv[2]))), ensure_ascii=False))
    else:
        import argparse

        parser = argparse.ArgumentParser(description=__doc__)
        parser.add_argument(
            "--limit",
            type=int,
            choices=range(1, 7),
            help="Print one measured winter history window.",
        )
        options = parser.parse_args()
        with tempfile.TemporaryDirectory() as directory:

            def shift(action):
                return json.loads(
                    subprocess.check_output(
                        [sys.executable, __file__, action, directory]
                    )
                )

            warm = shift("evening")
            morning_records = shift("morning")
        result = {"sdk": version("openai-agents"), "warm": warm, **morning_records}
        if options.limit:
            result = next(r for r in result["windows"] if r["limit"] == options.limit)
        print(
            json.dumps(
                result,
                ensure_ascii=False,
                indent=2,
            )
        )
