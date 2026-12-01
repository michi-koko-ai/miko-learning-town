"""Replay two agent runners, each driving a small local post-office tool.

Install openai-agents==0.26.1 and google-adk==2.15.1 under Python 3.12.
Run python run_parcel_counters.py to print the twelve evidence slips as JSON.
The scripted adapters never call a hosted model. Dates and boards are fixtures.
"""

import asyncio
import json
import sys
from importlib.metadata import version

from agents import Agent, Model, ModelResponse, RunConfig, Runner, Usage, function_tool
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

QUESTION = "Where should Michi route Koko’s parcel on today’s collection board?"
CALL_ID = "parcel-7"
BOARDS = {
    "morning": {"day": "today", "revision": 1, "open": True, "box": "Maple"},
    "afternoon": {"day": "today", "revision": 2, "open": True, "box": "Cedar"},
    "rain": {"day": "today", "revision": 3, "open": False, "box": None},
}


def route(receipt):
    return receipt["box"] if receipt["open"] else "Hold"


def make_reader(board, calls):
    def read_postbox(day: str) -> dict:
        """Read today's parcel collection board for the requested service day."""
        if day != board["day"]:
            raise ValueError("Unknown service day")
        calls.append(day)
        return dict(board)

    return read_postbox


def proposed_route(receipt, policy):
    return "Maple" if policy == "postcard" else route(receipt)


class OpenAIPaperModel(Model):
    def __init__(self, policy, inputs):
        self.policy = policy
        self.inputs = inputs

    async def get_response(self, system_instructions, input, *args, **kwargs):
        results = [
            m
            for m in input
            if isinstance(m, dict) and m.get("type") == "function_call_output"
        ]
        if results:
            item = results[-1]
            receipt = json.loads(item["output"])
            self.inputs.append({"call_id": item["call_id"], "receipt": receipt})
            answer = proposed_route(receipt, self.policy)
            output = ResponseOutputMessage(
                type="message",
                role="assistant",
                id="paper-answer",
                status="completed",
                content=[
                    ResponseOutputText(type="output_text", text=answer, annotations=[])
                ],
            )
        else:
            self.inputs.append({"available_receipts": 0})
            output = ResponseFunctionToolCall(
                type="function_call",
                call_id=CALL_ID,
                name="read_postbox",
                arguments=json.dumps({"day": "today"}),
            )
        return ModelResponse(output=[output], usage=Usage(), response_id=None)

    async def stream_response(self, *args, **kwargs):
        raise NotImplementedError("This fixture uses completed turns.")
        yield


class GooglePaperModel(BaseLlm):
    model: str = "paper-clerk"
    policy: str
    observed: list[dict]

    async def generate_content_async(self, llm_request, stream=False):
        results = [
            part.function_response
            for content in llm_request.contents
            for part in (content.parts or [])
            if part.function_response
        ]
        if results:
            item = results[-1]
            receipt = dict(item.response)
            self.observed.append({"call_id": item.id, "receipt": receipt})
            part = types.Part.from_text(text=proposed_route(receipt, self.policy))
        else:
            self.observed.append({"available_receipts": 0})
            part = types.Part(
                function_call=types.FunctionCall(
                    id=CALL_ID, name="read_postbox", args={"day": "today"}
                )
            )
        yield LlmResponse(content=types.Content(role="model", parts=[part]))


async def openai_counter(board, policy):
    calls, inputs = [], []
    reader = make_reader(board, calls)

    def read_postbox(day: str) -> str:
        """Read today's parcel collection board for the requested service day."""
        return json.dumps(reader(day))

    agent = Agent(
        name="Michi",
        instructions="Consult the current board.",
        model=OpenAIPaperModel(policy, inputs),
        tools=[function_tool(read_postbox)],
    )
    result = await Runner.run(
        agent, QUESTION, run_config=RunConfig(tracing_disabled=True)
    )
    call, observed, message = result.new_items
    records = [
        {
            "kind": call.type,
            "call_id": call.call_id,
            "tool": call.tool_name,
            "args": json.loads(call.raw_item.arguments),
        },
        {
            "kind": observed.type,
            "call_id": observed.raw_item["call_id"],
            "receipt": json.loads(observed.raw_item["output"]),
        },
        {"kind": message.type, "answer": message.raw_item.content[0].text},
    ]
    assert result.final_output == records[-1]["answer"]
    return records, inputs, calls


async def google_counter(board, policy):
    calls = []
    model = GooglePaperModel(policy=policy, observed=[])
    agent = GoogleAgent(
        name="Koko",
        instruction="Consult the current board.",
        model=model,
        tools=[make_reader(board, calls)],
    )
    runner = InMemoryRunner(agent=agent, app_name="parcel_counter")
    records = []
    try:
        session = await runner.session_service.create_session(
            app_name="parcel_counter", user_id="town"
        )
        async for event in runner.run_async(
            user_id="town",
            session_id=session.id,
            new_message=types.Content(
                role="user", parts=[types.Part.from_text(text=QUESTION)]
            ),
        ):
            for part in (event.content.parts if event.content else []):
                if part.function_call:
                    c = part.function_call
                    records.append(
                        {
                            "kind": "function_call",
                            "call_id": c.id,
                            "tool": c.name,
                            "args": dict(c.args),
                        }
                    )
                elif part.function_response:
                    r = part.function_response
                    records.append(
                        {
                            "kind": "function_response",
                            "call_id": r.id,
                            "receipt": dict(r.response),
                        }
                    )
                elif part.text:
                    records.append({"kind": "text", "answer": part.text})
    finally:
        await runner.close()
    return records, model.observed, calls


async def main():
    traces = []
    for shift, board in BOARDS.items():
        for policy in ("board", "postcard"):
            for sdk, run in (("openai", openai_counter), ("adk", google_counter)):
                records, inputs, calls = await run(board, policy)
                request, response, final = records
                assert calls == ["today"] and request["args"] == {"day": "today"}
                assert request["call_id"] == response["call_id"] == CALL_ID
                assert response["receipt"] == board
                assert inputs == [
                    {"available_receipts": 0},
                    {"call_id": CALL_ID, "receipt": board},
                ]
                assert final["answer"] == proposed_route(board, policy)
                traces.append(
                    {
                        "sdk": sdk,
                        "shift": shift,
                        "policy": policy,
                        "records": records,
                        "model_turns": len(inputs),
                        "next_model_input": inputs[1],
                        "tool_calls": len(calls),
                    }
                )
    print(
        json.dumps(
            {
                "versions": {p: version(p) for p in ("openai-agents", "google-adk")},
                "question": QUESTION,
                "traces": traces,
            },
            indent=2,
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":

    def disallow_connections(event, args):
        if event == "socket.connect":
            raise RuntimeError("This experiment runs offline.")

    sys.addaudithook(disallow_connections)
    asyncio.run(main())
