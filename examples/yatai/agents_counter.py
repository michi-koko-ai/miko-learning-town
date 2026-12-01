"""Run with Python 3.12 and openai-agents==0.26.1. The model adapter is offline."""
import asyncio
import json
from importlib.metadata import version

from agents import (
    Agent, Model, ModelResponse, RunConfig, Runner, ToolGuardrailFunctionOutput,
    Usage, function_tool, tool_input_guardrail, tool_output_guardrail,
)
from openai.types.responses import ResponseFunctionToolCall, ResponseOutputMessage, ResponseOutputText


class StallClerk(Model):
    def __init__(self, guest, quantity):
        self.call_id = "plate-" + guest
        self.quantity = quantity
        self.observed = []

    async def get_response(self, system_instructions, input, *args, **kwargs):
        result = next((row for row in reversed(input) if isinstance(row, dict)
                       and row.get("type") == "function_call_output"
                       and row.get("call_id") == self.call_id), None)
        if result:
            self.observed.append(result["output"])
            output = ResponseOutputMessage(type="message", role="assistant", id="clerk-end",
                                           status="completed", content=[ResponseOutputText(
                                               type="output_text", text="End shift", annotations=[])])
        else:
            output = ResponseFunctionToolCall(type="function_call", call_id=self.call_id,
                                              name="plate", arguments=json.dumps({"quantity": self.quantity}))
        return ModelResponse(output=[output], usage=Usage(), response_id=None)

    async def stream_response(self, *args, **kwargs):
        raise NotImplementedError("This fixture uses completed turns.")
        yield


async def run(guest, quantity, capacity, plan, ledger, barrier=None):
    events = []

    def note(where, text):
        events.append(dict(where=where, text=text))

    @tool_input_guardrail
    def check(data):
        count = json.loads(data.context.tool_arguments)["quantity"]
        left = capacity - sum(row["count"] for row in ledger)
        note("gate", f"Saw {count} on the ticket and {left} places free")
        if count > left:
            return ToolGuardrailFunctionOutput.reject_content("Hold for a larger tray")
        return ToolGuardrailFunctionOutput.allow()

    @tool_output_guardrail
    def print_slip(data):
        note("result", str(data.output))
        if "paper" in plan and json.loads(data.context.tool_arguments)["quantity"] > capacity:
            note("paper", "Reprinted the slip after serving")
            return ToolGuardrailFunctionOutput.reject_content("Hold for a larger tray")
        return ToolGuardrailFunctionOutput.allow()

    @function_tool(tool_input_guardrails=[check] if "gate" in plan else [],
                   tool_output_guardrails=[print_slip])
    async def plate(quantity: int) -> str:
        """Put the requested number of pretend dumplings on the shared tray."""
        if barrier:
            await asyncio.wait_for(barrier.wait(), timeout=10)
        # The check and append run without yielding in one event loop.
        used = sum(row["count"] for row in ledger)
        if "reserve" in plan and used + quantity > capacity:
            text = "Hold for a larger tray"
        else:
            ledger.append(dict(guest=guest, count=quantity))
            text = f"Plated {quantity} pieces"
        note("kitchen", text)
        return text

    clerk = StallClerk(guest, quantity)
    agent = Agent(name="Stall clerk", instructions="Serve the guest.", tools=[plate], model=clerk)
    await Runner.run(agent, "Serve this guest’s order.", max_turns=3,
                     run_config=RunConfig(tracing_disabled=True))
    if len(clerk.observed) != 1:
        raise ValueError(f"Expected exactly one model observation: {clerk.observed}")
    return dict(name=guest, proposed=dict(quantity=quantity, unit="pieces"),
                events=events, reply=clerk.observed[0])


async def main():
    result = {"provider": "OpenAI Agents SDK " + version("openai-agents"), "counter": {}, "rush": {}}
    for kind in ["plain", "gate", "paper"]:
        for count in [2, 3]:
            ledger = []
            record = await run("Michi", count, 2, [kind], ledger)
            result["counter"][f"{kind}-{count}"] = dict(capacity=2, ledger=ledger, runs=[record])
    for kind in ["gate", "reserve"]:
        ledger = []
        barrier = asyncio.Barrier(2)
        plan = ["gate", "reserve"] if kind == "reserve" else ["gate"]
        runs = await asyncio.gather(*(run(guest, 2, 3, plan, ledger, barrier)
                                      for guest in ["Michi", "Koko"]))
        result["rush"][kind] = dict(capacity=3, ledger=ledger, runs=runs)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
