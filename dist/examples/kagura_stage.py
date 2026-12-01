"""Replay a two-turn mask fitting with real agent runners and offline model adapters.

Use Python 3.12 with openai-agents==0.26.1 and google-adk==2.15.1.
Run python kagura_stage.py to print the eight reproducible call sheets.
"""

import asyncio
import json
import sys
from contextvars import ContextVar
from importlib.metadata import version

from agents import Agent, Model, ModelResponse, RunConfig, Runner, Usage
from google.adk.agents import Agent as GoogleAgent
from google.adk.models.base_llm import BaseLlm
from google.adk.models.llm_response import LlmResponse
from google.adk.runners import InMemoryRunner
from google.genai import types
from openai.types.responses import (
    ResponseFunctionToolCall,
    ResponseOutputMessage,
    ResponseOutputText,
)

OPENING = "What is stitched on the indigo mask? My seat is Pine 8."
BRIEF = "Read the indigo mask."
FOLLOWUP = "Who will help me try it on?"
FINDING = "The indigo mask has a silver rabbit."
HOST_REPLY = "Koko read the label for me. " + FINDING
FITTING = {
    "Michi": "I am Michi, your host. I can arrange the fitting.",
    "Koko": "I am Koko, your mask fitter. Meet me at the mirror.",
}
events = ContextVar("stage_events")


def cue(actor, messages, sdk, mode):
    """The scripts have two lines each. Only the SDK decides which actor gets a turn."""
    seat_seen = "Pine 8" in messages
    seen = [s for s in (OPENING, BRIEF, FINDING, FOLLOWUP) if s in messages]
    event = {"actor": actor, "saw_seat": seat_seen, "cues_seen": seen}
    if FOLLOWUP in messages:
        decision = FITTING[actor]
    elif actor == "Koko":
        decision = FINDING
    elif FINDING in messages:
        decision = HOST_REPLY
    elif mode == "card":
        decision = (
            ("consult_koko", {"input": BRIEF})
            if sdk == "openai"
            else ("Koko", {"request": BRIEF})
        )
    elif sdk == "openai":
        decision = ("transfer_to_koko", {})
    else:
        decision = ("transfer_to_agent", {"agent_name": "Koko"})
    if isinstance(decision, tuple):
        event.update(tool=decision[0], arguments=decision[1])
    else:
        event["line"] = decision
    events.get().append(event)
    return decision


class OpenAIActor(Model):
    def __init__(self, actor, mode):
        self.actor, self.mode = actor, mode

    async def get_response(self, system_instructions, input, *args, **kwargs):
        line = cue(
            self.actor, json.dumps(input, ensure_ascii=False), "openai", self.mode
        )
        if isinstance(line, tuple):
            output = ResponseFunctionToolCall(
                type="function_call",
                call_id="stage-cue",
                name=line[0],
                arguments=json.dumps(line[1]),
            )
        else:
            output = ResponseOutputMessage(
                type="message",
                id="stage-line",
                role="assistant",
                status="completed",
                content=[
                    ResponseOutputText(type="output_text", text=line, annotations=[])
                ],
            )
        return ModelResponse(output=[output], usage=Usage(), response_id=None)

    async def stream_response(self, *args, **kwargs):
        raise NotImplementedError("This show uses completed turns.")
        yield


class GoogleActor(BaseLlm):
    model: str = "stage-script"
    actor: str
    mode: str

    async def generate_content_async(self, llm_request, stream=False):
        messages = json.dumps(
            [
                c.model_dump(mode="json", exclude_none=True)
                for c in llm_request.contents
            ],
            ensure_ascii=False,
        )
        line = cue(self.actor, messages, "adk", self.mode)
        if isinstance(line, tuple):
            part = types.Part(
                function_call=types.FunctionCall(
                    id="stage-cue", name=line[0], args=line[1]
                )
            )
        else:
            part = types.Part.from_text(text=line)
        yield LlmResponse(content=types.Content(role="model", parts=[part]))


async def openai_show(mode, continuation):
    koko = Agent(
        name="Koko",
        instructions="Read the mask label.",
        model=OpenAIActor("Koko", mode),
    )
    michi = Agent(
        name="Michi",
        instructions="Welcome the guest.",
        model=OpenAIActor("Michi", mode),
        tools=[
            koko.as_tool(
                tool_name="consult_koko", tool_description="Read one mask label."
            )
        ]
        if mode == "card"
        else [],
        handoffs=[koko] if mode == "mic" else [],
    )
    config = RunConfig(tracing_disabled=True, nest_handoff_history=False)
    events.set([])
    first = await Runner.run(michi, OPENING, run_config=config)
    first_turn = dict(
        calls=events.get(), speaker=first.last_agent.name, reply=first.final_output
    )
    # Keep the same conversation input in both variants. Change only the starting agent.
    history = first.to_input_list() + [{"role": "user", "content": FOLLOWUP}]
    events.set([])
    second = await Runner.run(
        first.last_agent if continuation == "keep" else michi,
        history,
        run_config=config,
    )
    return [
        first_turn,
        dict(
            calls=events.get(),
            speaker=second.last_agent.name,
            reply=second.final_output,
        ),
    ]


async def adk_show(mode, continuation):
    koko = GoogleAgent(
        name="Koko",
        description="Read one mask label.",
        mode="single_turn" if mode == "card" else "chat",
        model=GoogleActor(actor="Koko", mode=mode),
    )
    michi = GoogleAgent(
        name="Michi",
        instruction="Welcome the guest.",
        model=GoogleActor(actor="Michi", mode=mode),
        sub_agents=[koko],
    )
    runner = InMemoryRunner(agent=michi, app_name="mask_stage")
    try:

        async def new_session():
            return await runner.session_service.create_session(
                app_name="mask_stage", user_id="guest"
            )

        session = await new_session()
        turns = []
        for i, text in enumerate((OPENING, FOLLOWUP)):
            if i == 1 and continuation == "restart":
                session = await new_session()
            events.set([])
            final = None
            async for event in runner.run_async(
                user_id="guest",
                session_id=session.id,
                new_message=types.Content(
                    role="user", parts=[types.Part.from_text(text=text)]
                ),
            ):
                if event.content and event.is_final_response():
                    lines = [p.text for p in event.content.parts or [] if p.text]
                    if lines:
                        final = (event.author, "".join(lines))
            assert final is not None
            turns.append(dict(calls=events.get(), speaker=final[0], reply=final[1]))
        return turns
    finally:
        await runner.close()


async def main():
    plays = []
    for sdk, perform in (("openai", openai_show), ("adk", adk_show)):
        for mode in ("card", "mic"):
            for continuation in ("keep", "restart"):
                turns = await perform(mode, continuation)
                first, second = turns
                first_owner = "Michi" if mode == "card" else "Koko"
                second_owner = first_owner if continuation == "keep" else "Michi"
                assert (
                    first["speaker"] == first_owner
                    and second["speaker"] == second_owner
                ), (sdk, mode, turns)
                assert first["reply"] == (HOST_REPLY if mode == "card" else FINDING)
                assert second["reply"] == FITTING[second_owner]
                assert [call["actor"] for call in first["calls"]] == (
                    ["Michi", "Koko", "Michi"] if mode == "card" else ["Michi", "Koko"]
                )
                specialist = first["calls"][1]
                assert specialist["saw_seat"] == (mode == "mic")
                assert specialist["cues_seen"] == (
                    [BRIEF] if mode == "card" else [OPENING]
                )
                assert (
                    len(second["calls"]) == 1
                    and second["calls"][0]["actor"] == second_owner
                )
                assert second["calls"][0]["saw_seat"] == (
                    sdk == "openai" or continuation == "keep"
                )
                plays.append(
                    dict(sdk=sdk, mode=mode, continuation=continuation, turns=turns)
                )
    print(
        json.dumps(
            dict(
                versions={p: version(p) for p in ("openai-agents", "google-adk")},
                opening=OPENING,
                brief=BRIEF,
                followup=FOLLOWUP,
                plays=plays,
            ),
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":

    def offline(event, args):
        if event == "socket.connect":
            raise RuntimeError("The mask-stage experiment runs offline.")

    sys.addaudithook(offline)
    asyncio.run(main())
