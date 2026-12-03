"""Record which parts of an agent's local context reach two actual SDK request bodies."""

import argparse
import asyncio
import json
from dataclasses import dataclass
from importlib.metadata import version
from pathlib import Path
from typing import Literal

import httpx
from agents import (
    Agent,
    OpenAIResponsesModel,
    RunConfig,
    RunContextWrapper,
    Runner,
    function_tool,
)
from openai import AsyncOpenAI


@dataclass
class NameTag:
    guest: str
    shelf: str


GUESTS = [NameTag("Koko", "ribbon-17"), NameTag("Michi", "ribbon-42")]
SHELVES = {
    "ribbon-17": {"mittens": "plum wool"},
    "ribbon-42": {"mittens": "sesame cotton"},
}


async def play(tag, show_guest):
    sent = []
    seen_by_tool = []

    @function_tool
    def read_drawer(
        ctx: RunContextWrapper[NameTag], compartment: Literal["mittens"]
    ) -> str:
        """Read the requested compartment on the guest's assigned shelf."""
        guest = ctx.context
        value = SHELVES[guest.shelf][compartment]
        seen_by_tool.append(
            {
                "guest": guest.guest,
                "shelf": guest.shelf,
                "compartment": compartment,
                "value": value,
            }
        )
        return value

    def instruction(ctx, _agent):
        text = "Help the guest find their mittens."
        return text + (" The guest is " + ctx.context.guest + "." if show_guest else "")

    def fixture(request):
        body = json.loads(request.content)
        sent.append(body)
        if len(sent) == 1:
            item = {
                "type": "function_call",
                "id": "fc_test",
                "status": "completed",
                "name": "read_drawer",
                "call_id": "slip-1",
                "arguments": json.dumps({"compartment": "mittens"}),
            }
        else:
            result = next(
                i["output"]
                for i in body["input"]
                if i.get("type") == "function_call_output"
            )
            item = {
                "type": "message",
                "id": "msg_test",
                "status": "completed",
                "role": "assistant",
                "content": [{"type": "output_text", "text": result, "annotations": []}],
            }
        return httpx.Response(
            200,
            json={
                "id": "receipt-" + str(len(sent)),
                "object": "response",
                "created_at": 0,
                "status": "completed",
                "model": "offline-parlor",
                "output": [item],
                "tools": [],
                "tool_choice": "auto",
                "parallel_tool_calls": False,
                "metadata": {},
                "error": None,
                "incomplete_details": None,
                "instructions": None,
                "temperature": None,
                "top_p": None,
            },
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(fixture)) as http:
        async with AsyncOpenAI(
            api_key="offline-fixture",
            base_url="https://fixture.invalid/v1",
            http_client=http,
        ) as client:
            model = OpenAIResponsesModel("offline-parlor", client)
            agent = Agent(
                name="Doorman",
                model=model,
                instructions=instruction,
                tools=[read_drawer],
            )
            result = await Runner.run(
                agent,
                "Which mittens are mine?",
                context=tag,
                run_config=RunConfig(tracing_disabled=True),
            )
    assert len(sent) == 2 and len(seen_by_tool) == 1
    schema = sent[0]["tools"][0]["parameters"]
    assert list(schema["properties"]) == ["compartment"]
    assert tag.shelf not in json.dumps(sent)
    assert (tag.guest in json.dumps(sent[0])) is show_guest
    assert result.final_output == SHELVES[tag.shelf]["mittens"]
    return {
        "badge": tag.__dict__,
        "display_guest": show_guest,
        "requests": sent,
        "tool": seen_by_tool[0],
        "answer": result.final_output,
    }


async def main(path):
    cases = [await play(tag, display) for display in [False, True] for tag in GUESTS]
    assert cases[0]["requests"][0] == cases[1]["requests"][0]
    assert cases[0]["answer"] != cases[1]["answer"]
    assert (
        cases[2]["requests"][0]["instructions"]
        != cases[3]["requests"][0]["instructions"]
    )
    path.write_text(
        json.dumps(
            {
                "openai-agents": version("openai-agents"),
                "openai": version("openai"),
                "httpx": version("httpx"),
                "cases": cases,
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n"
    )
    print(
        "Four SDK runs, eight HTTP bodies, four expected guest shelves, equal first requests for the two plain instructions."
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("output", type=Path)
    asyncio.run(main(p.parse_args().output))
