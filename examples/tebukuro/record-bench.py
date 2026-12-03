"""Exercise four real Agents SDK tool signatures on two orders from a new guest."""

import argparse
import asyncio
import json
from dataclasses import dataclass
from importlib.metadata import version
from pathlib import Path
from typing import Literal

from agents import RunContextWrapper, function_tool
from agents.tool_context import ToolContext

Compartment = Literal["mittens", "scarf"]
STOCK = {"snow-31": {"mittens": "cloud wool", "scarf": "maple silk"}}


@dataclass
class Claim:
    shelf: str


def lookup(shelf, compartment):
    return STOCK.get(shelf, {}).get(compartment, "no matching drawer")


def drawer_by_shelf(ctx: RunContextWrapper[Claim]):
    """Read the guest's assigned shelf, always choosing mittens."""
    return lookup(ctx.context.shelf, "mittens")


def drawer_by_order(ctx: RunContextWrapper[Claim], compartment: Compartment):
    """Read a chosen compartment on the assigned guest shelf."""
    return lookup(ctx.context.shelf, compartment)


def drawer_by_label(shelf: str):
    """Read mittens from the shelf named in the call."""
    return lookup(shelf, "mittens")


def drawer_by_both(shelf: str, compartment: Compartment):
    """Read a compartment and shelf both named in the call."""
    return lookup(shelf, compartment)


async def record():
    designs = {}
    for shelf_binding, compartment_binding, implementation in [
        ("tag", "fixed", drawer_by_shelf),
        ("tag", "order", drawer_by_order),
        ("call", "fixed", drawer_by_label),
        ("call", "order", drawer_by_both),
    ]:
        tool = function_tool(implementation, name_override="open_claim")
        schema = tool.params_json_schema
        trials = []
        for desired in ["mittens", "scarf"]:
            args = {}
            if "shelf" in schema["properties"]:
                # The caller only has a public platform label in these fixtures.
                args["shelf"] = "main platform"
            if "compartment" in schema["properties"]:
                args["compartment"] = desired
            ctx = ToolContext.from_agent_context(
                RunContextWrapper(Claim("snow-31")),
                "claim-call",
                tool_name=tool.name,
                tool_arguments=json.dumps(args),
            )
            result = await tool.on_invoke_tool(ctx, json.dumps(args))
            expected = STOCK["snow-31"][desired]
            trials.append(
                dict(
                    wanted=desired,
                    args=args,
                    result=result,
                    expected=expected,
                    correct=result == expected,
                )
            )
        designs[shelf_binding + "-" + compartment_binding] = dict(
            schema=schema, trials=trials
        )
    assert [sum(t["correct"] for t in r["trials"]) for r in designs.values()] == [
        1,
        2,
        0,
        0,
    ]
    assert sorted(designs["tag-order"]["schema"]["properties"]) == ["compartment"]
    return {
        "openai-agents": version("openai-agents"),
        "guest": "Yuki",
        "shelf": "snow-31",
        "designs": designs,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    target = parser.parse_args().output
    target.write_text(json.dumps(asyncio.run(record()), indent=2) + "\n")
    print(
        "Four SDK function tools, eight local calls. Only the per-guest shelf and variable compartment returned both requested items."
    )
