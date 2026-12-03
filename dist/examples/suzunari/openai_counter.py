"""Run the Suzunari read-only bakery fixtures with openai-agents==0.26.1."""

import asyncio
from importlib.metadata import version
import json
from typing import Literal

from agents import Agent, Model, ModelResponse, RunConfig, Runner, Usage, function_tool
from agents.exceptions import ModelBehaviorError, UserError
from openai.types.responses import (
    ResponseFunctionToolCall,
    ResponseOutputMessage,
    ResponseOutputText,
)


class BellClerk(Model):
    """A repeatable policy. The SDK executes, validates and returns each tool call."""

    def __init__(self, fault, budget):
        self.fault = fault
        self.budget = budget
        self.turns = 0
        self.calls = []
        self.results = []

    async def get_response(self, system_instructions, input, *args, **kwargs):
        self.turns += 1
        last = input[-1]
        receipt = None
        if isinstance(last, dict) and last.get("type") == "function_call_output":
            text = last["output"]
            try:
                receipt = json.loads(text)
            except json.JSONDecodeError:
                pass
            self.results.append({"error": receipt is None, "text": text})
        if receipt is None and len(self.calls) < self.budget:
            first = not self.calls
            tool = "findTray" if first and self.fault == "unknown" else "readTray"
            bun = "plums" if first and self.fault == "argument" else "plum"
            self.calls.append(f"{tool}({bun})")
            output = ResponseFunctionToolCall(
                type="function_call",
                name=tool,
                call_id=f"ticket{self.turns}",
                arguments=json.dumps({"bun": bun}),
            )
        else:
            final = (
                "unknown"
                if receipt is None
                else "one bun"
                if receipt["stock"]
                else "sold out"
            )
            output = ResponseOutputMessage(
                type="message",
                role="assistant",
                id="answer",
                status="completed",
                content=[
                    ResponseOutputText(type="output_text", text=final, annotations=[])
                ],
            )
        return ModelResponse(output=[output], usage=Usage(), response_id=None)

    async def stream_response(self, *args, **kwargs):
        raise NotImplementedError("This experiment uses completed turns.")
        yield


async def run(fault, budget, policy):
    executions = 0

    def read_tray(bun: Literal["plum"]) -> str:
        """Read the current stock and price of the plum bun."""
        nonlocal executions
        executions += 1
        if fault == "offline" and executions == 1:
            raise RuntimeError("Reader offline. Retry the same read once.")
        return json.dumps({"stock": 0 if fault == "empty" else 1, "price": 2})

    options = {"failure_error_function": None} if policy == "raise" else {}
    tool = function_tool(read_tray, name_override="readTray", **options)
    clerk = BellClerk(fault, budget)
    agent = Agent(name="Michi", model=clerk, tools=[tool])
    stopped = None
    try:
        result = await Runner.run(
            agent, "Is there a plum bun?", run_config=RunConfig(tracing_disabled=True)
        )
        final = result.final_output
    except (ModelBehaviorError, UserError) as err:
        stopped = {"name": type(err).__name__, "text": str(err)}
        final = "run stopped"
    return dict(
        fault=fault,
        budget=budget,
        policy=policy,
        turns=clerk.turns,
        calls=clerk.calls,
        executions=executions,
        results=clerk.results,
        final=final,
        stopped=stopped,
    )


async def main():
    assert version("openai-agents") == "0.26.1"
    for policy in ("default", "raise"):
        for fault in ("normal", "unknown", "argument", "offline", "empty"):
            for budget in (1, 2):
                print(json.dumps(await run(fault, budget, policy)))


if __name__ == "__main__":
    asyncio.run(main())
