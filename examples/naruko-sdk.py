"""Naruko's offline SDK forge. Install openai-agents==0.26.1 with Python 3.12.

python naruko-sdk.py --grid naruko-sdk.json
python naruko-sdk.py --journal naruko-journal.json
No credentials are required. The local model scripts two clerks; Runner, tool
dispatch, handoffs, nested runs, guardrails and MaxTurnsExceeded are real.
"""

import argparse
import asyncio
import json
from pathlib import Path
from importlib.metadata import version

from agents import (
    Agent,
    GuardrailFunctionOutput,
    Model,
    ModelResponse,
    Runner,
    RunConfig,
    ToolGuardrailFunctionOutput,
    Usage,
    function_tool,
    input_guardrail,
    output_guardrail,
    tool_input_guardrail,
    tool_output_guardrail,
)
from agents.exceptions import (
    MaxTurnsExceeded,
    OutputGuardrailTripwireTriggered,
    UserError,
)
from openai.types.responses import (
    ResponseFunctionToolCall,
    ResponseOutputMessage,
    ResponseOutputText,
)

ROUTES = ("baton", "box")
RULES = ("off", "Michi", "Koko", "both")


class FestivalLimit(Exception):
    """The application's shared allowance is empty."""


class Clerk(Model):
    def __init__(self, name, route, events, purse):
        self.name, self.route, self.events = name, route, events
        self.purse = purse

    async def get_response(self, system_instructions, input, *args, **kwargs):
        if self.purse is not None:
            if not self.purse:
                self.events.append("purse empty")
                raise FestivalLimit("All festival chimes have been spent.")
            self.purse.pop()
        self.events.append("turn " + self.name)
        slips = {
            r["call_id"]: r["output"]
            for r in input
            if isinstance(r, dict) and r.get("type") == "function_call_output"
        }
        if self.name == "Michi" and "M1" not in slips:
            name, payload = (
                ("transfer_to_koko", {})
                if self.route == "baton"
                else ("ask_koko", {"input": "Cast K1 for the festival."})
            )
            item = ResponseFunctionToolCall(
                type="function_call",
                call_id="M1",
                name=name,
                arguments=json.dumps(payload),
            )
        elif self.name == "Koko" and "K1" not in slips:
            item = ResponseFunctionToolCall(
                type="function_call", call_id="K1", name="cast_bell", arguments="{}"
            )
        else:
            if self.name == "Koko":
                assert slips["K1"] == "Cast K1"
                reply = "Plain slip K1"
            else:
                assert slips["M1"] == "Plain slip K1"
                reply = "Ribbon receipt K1"
            item = ResponseOutputMessage(
                id="packed-" + self.name,
                role="assistant",
                type="message",
                status="completed",
                content=[
                    ResponseOutputText(type="output_text", text=reply, annotations=[])
                ],
            )
        return ModelResponse(output=[item], usage=Usage(), response_id=None)

    async def stream_response(self, *args, **kwargs):
        raise NotImplementedError("The local model uses complete turns.")
        yield


async def fire(route, outer, inner, rule, coins=None):
    if (
        route not in ROUTES
        or rule not in RULES
        or type(outer) is not int
        or type(inner) is not int
        or not 1 <= outer <= 4
        or not 1 <= inner <= 4
    ):
        raise ValueError("Unknown forge configuration")
    if coins is not None and (type(coins) is not int or not 1 <= coins <= 4):
        raise ValueError("Expected one to four shared chimes")
    purse = None if coins is None else [1] * coins
    events, bells = [], []

    @input_guardrail(run_in_parallel=False)
    async def admit(ctx, agent, input):
        events.append("intake " + agent.name)
        return GuardrailFunctionOutput(
            output_info="festival order", tripwire_triggered=False
        )

    @output_guardrail
    async def pack(ctx, agent, output):
        events.append("release " + agent.name)
        failed = rule in (agent.name, "both") and not output.startswith(
            "Ribbon receipt "
        )
        if failed:
            events.append("ribbon refused")
        return GuardrailFunctionOutput(
            output_info="ribbon missing" if failed else "packing passed",
            tripwire_triggered=failed,
        )

    @tool_input_guardrail
    def mold(data):
        events.append("mold")
        return ToolGuardrailFunctionOutput.allow()

    @tool_output_guardrail
    def serial(data):
        events.append("serial")
        return ToolGuardrailFunctionOutput.allow()

    @function_tool(tool_input_guardrails=[mold], tool_output_guardrails=[serial])
    def cast_bell() -> str:
        """Cast the festival's toy bell K1 and read the serial off the mold."""
        events.append("cast")
        bells.append("K1")
        return "Cast K1"

    common = {"input_guardrails": [admit], "output_guardrails": [pack]}
    koko = Agent(
        name="Koko",
        model=Clerk("Koko", route, events, purse),
        tools=[cast_bell],
        **common,
    )
    wiring = (
        {"handoffs": [koko]}
        if route == "baton"
        else {
            "tools": [
                koko.as_tool(
                    tool_name="ask_koko",
                    tool_description="Commission Koko’s bell.",
                    max_turns=inner,
                    failure_error_function=None,
                )
            ]
        }
    )
    michi = Agent(
        name="Michi", model=Clerk("Michi", route, events, purse), **common, **wiring
    )
    receipt, signer = None, None
    try:
        run = await Runner.run(
            michi,
            "A bell for the summer festival.",
            run_config=RunConfig(tracing_disabled=True),
            max_turns=outer,
        )
        status, signer, receipt = "delivered", run.last_agent.name, run.final_output
    except FestivalLimit:
        status = "purse empty"
    except UserError as error:
        # Nested tool execution wraps ordinary exceptions from the child run.
        if not isinstance(error.__cause__, FestivalLimit):
            raise
        status = "purse empty"
    except MaxTurnsExceeded:
        status = "turn cap"
    except OutputGuardrailTripwireTriggered:
        status = "ribbon refused"
    return dict(
        events=events, bells=bells, status=status, signer=signer, receipt=receipt
    )


async def purse_run(route, coins):
    return await fire(route, 3 if route == "baton" else 2, 2, "off", coins)


async def grid():
    records = {}
    for route in ROUTES:
        for outer in range(1, 5):
            for inner in [1] if route == "baton" else range(1, 5):
                for rule in RULES:
                    records[f"{route}/{outer}/{inner}/{rule}"] = await fire(
                        route, outer, inner, rule
                    )
    purses = {f"{r}/{n}": await purse_run(r, n) for r in ROUTES for n in range(1, 5)}
    return {"sdk": version("openai-agents"), "records": records, "purses": purses}


def stamp_board(route):
    return {
        "intake Michi": "outer",
        "intake Koko": "off" if route == "baton" else "inner",
        "mold": "tool",
        "cast": "tool",
        "serial": "tool",
        "release Koko": "outer" if route == "baton" else "inner",
        "release Michi": "off" if route == "baton" else "outer",
    }


async def check(journal):
    def require(ok, detail):
        if not ok:
            raise ValueError(detail)

    require(journal.get("version") == 1, "Expected a Naruko journal.")
    for group in ("orders", "boards"):
        require(len(journal[group]) == 2, group)
    for i, route in enumerate(ROUTES):
        native = await fire(route, 4, 4, "off")
        require(
            journal["orders"][i] == {"route": route, "run": native},
            "The workshop receipt disagrees.",
        )
        require(
            journal["boards"][i] == stamp_board(route), "The stamp locations disagree."
        )
    cases = journal["cases"]
    require(len(cases) == 4, "Four commissions are required.")
    for i, c in enumerate(cases):
        cfg = c["config"]
        native = await fire(cfg["route"], cfg["outer"], cfg["inner"], cfg["rule"])
        require(c["run"] == native, "Native events or receipt disagree.")
        require(
            c["prediction"]
            == {
                "status": native["status"],
                "bells": len(native["bells"]),
                "signer": native["signer"],
            },
            "A prediction disagrees with the native run.",
        )
        rule = cfg["rule"]
        ok = [
            cfg["route"] == "baton" and cfg["outer"] == 2 and rule == "off",
            cfg["route"] == "box"
            and cfg["outer"] == 2
            and cfg["inner"] == 2
            and rule == "off",
            cfg["route"] == "box"
            and cfg["outer"] == 2
            and cfg["inner"] == 1
            and rule == "off",
            cfg["route"] == "box"
            and cfg["outer"] == 2
            and cfg["inner"] == 2
            and rule == "Michi",
        ][i]
        require(ok, "Different commission settings.")
    race = journal.get("race", [])
    require(isinstance(race, list) and len(race) <= 3, "Invalid purse rounds.")
    for entry, (route, coins) in zip(race, [("baton", 3), ("box", 3), ("box", 4)]):
        require(
            entry
            == {"route": route, "coins": coins, "run": await purse_run(route, coins)},
            "Shared purse disagrees.",
        )
    print(
        "Verified two bell orders, two stamp boards and four commissions against the native SDK."
    )


async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    flags = parser.add_mutually_exclusive_group(required=True)
    flags.add_argument("--grid", type=Path)
    flags.add_argument("--journal", type=Path)
    args = parser.parse_args()
    if args.grid:
        result = await grid()
        args.grid.write_text(
            json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n"
        )
        print(
            "Captured",
            len(result["records"]),
            "native forge configurations with openai-agents",
            result["sdk"],
            "and",
            len(result["purses"]),
            "shared-purse experiments",
        )
    else:
        await check(json.loads(args.journal.read_text()))


if __name__ == "__main__":
    asyncio.run(main())
