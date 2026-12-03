"""Observe the actual ADK model adapter input for a scripted cloakroom clerk."""

import argparse
import asyncio
import json
from pathlib import Path
from importlib.metadata import version

from google.adk.agents import Agent
from google.adk.models.base_llm import BaseLlm
from google.adk.models.llm_response import LlmResponse
from google.adk.runners import InMemoryRunner
from google.genai import types


class Recorder(BaseLlm):
    model: str = "cloakroom-recorder"
    observed: list[dict]

    async def generate_content_async(self, llm_request, stream=False):
        self.observed.append(
            {
                "instruction": llm_request.config.system_instruction,
                "messages": [
                    {"role": c.role, "parts": [p.text for p in c.parts or [] if p.text]}
                    for c in llm_request.contents
                ],
            }
        )
        yield LlmResponse(
            content=types.Content(
                role="model", parts=[types.Part(text="Ticket inspected.")]
            )
        )


async def capture(flavor, template):
    recorder = Recorder(observed=[])
    agent = Agent(name="cloakroom_clerk", model=recorder, instruction=template)
    runner = InMemoryRunner(agent=agent, app_name="cloakroom")
    state = {"app:closing_bell": "six bells"}
    if flavor is not None:
        state["user:flavor"] = flavor
    try:
        await runner.session_service.create_session(
            app_name="cloakroom", user_id="guest", session_id="order", state=state
        )
        async for _ in runner.run_async(
            user_id="guest",
            session_id="order",
            new_message=types.Content(
                role="user", parts=[types.Part(text="What should I pack?")]
            ),
        ):
            pass
    finally:
        await runner.close()
    assert len(recorder.observed) == 1
    return {"stored": state, "template": template, **recorder.observed[0]}


async def main(output):
    plain = "Help the guest pack."
    labeled = "Help the guest pack. Recorded flavor [{user:flavor?}]. Closing bell [{app:closing_bell}]."
    records = [
        await capture("plum", plain),
        await capture("plum", labeled),
        await capture(None, labeled),
    ]
    assert "plum" not in json.dumps([records[0]["instruction"], records[0]["messages"]])
    assert "Recorded flavor [plum]" in records[1]["instruction"]
    assert "Recorded flavor []" in records[2]["instruction"]
    for r in records[1:]:
        assert "Closing bell [six bells]" in r["instruction"]
    output.write_text(
        json.dumps({"adk": version("google-adk"), "records": records}, indent=2) + "\n"
    )
    print("Three actual ADK Runner requests captured with a local model adapter.")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("output", type=Path)
    asyncio.run(main(p.parse_args().output))
