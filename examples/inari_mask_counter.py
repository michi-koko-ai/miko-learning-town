"""Run the Inari Mask Atelier locally with Python 3.12 and mcp==2.3.0.

The SDK uses an in-memory transport. Every ticket starts with a new counter.
Run python inari_mask_counter.py to print all sixty trials as JSON.
"""

import asyncio
import json
from typing import Literal
from importlib.metadata import version
from pydantic import BaseModel
from mcp import types
from mcp.client import Client
from mcp.server.mcpserver import Context, MCPServer


class Pickup(BaseModel):
    desk: Literal["River", "Hill"]


async def run(
    reply,
    wanted,
    supplied=None,
    open_desks=("River", "Hill"),
    flexible=False,
    *,
    mode="legacy",
    punch="commit",
):
    server = MCPServer("Inari Mask Atelier")
    reservations = []
    questions = []
    invocations = []
    vouchers = []
    trace = []

    @server.tool()
    async def reserve_mask(
        ctx: Context, desk: str | None = None, any_open: bool = False
    ):
        invocations.append("entered tool")
        trace.append("enter")
        if punch == "entry":
            vouchers.append("entry")
        if not open_desks:
            return "sold out"
        if desk is None and any_open:
            # This authored ticket explicitly accepts any open desk.
            desk = open_desks[0]
        if desk is None:
            question = "Which desk would you like to collect the fox mask from?"
            if mode == "legacy":
                trace.append("nested form")
                answer = await ctx.elicit(question, Pickup)
                trace.append("answer " + answer.action)
                if punch == "answer":
                    vouchers.append("answer")
                if answer.action != "accept":
                    return answer.action
                desk = answer.data.desk
            elif not ctx.input_responses:
                trace.append("input required")
                return types.InputRequiredResult(
                    input_requests={
                        "pickup": types.ElicitRequest(
                            params=types.ElicitRequestFormParams(
                                message=question,
                                requested_schema=Pickup.model_json_schema(),
                            )
                        )
                    }
                )
            else:
                answer = ctx.input_responses["pickup"]
                trace.append("answer " + answer.action)
                if punch == "answer":
                    vouchers.append("answer")
                if answer.action != "accept":
                    return answer.action
                desk = Pickup.model_validate(answer.content).desk
        if desk not in open_desks:
            return "unavailable"
        if punch == "commit":
            vouchers.append("commit")
        trace.append("reserve " + desk)
        reservations.append(desk)
        return "reserved " + desk

    async def answer(context, params):
        questions.append(params.message)
        trace.append("guest " + reply)
        if reply == "accept":
            return types.ElicitResult(action="accept", content={"desk": wanted})
        return types.ElicitResult(action=reply)

    async with Client(server, mode=mode, elicitation_callback=answer) as client:
        protocol = client.protocol_version
        args = {"any_open": flexible}
        if supplied is not None:
            args["desk"] = supplied
        result = await client.call_tool("reserve_mask", args)
    assert not result.is_error
    return {
        "mode": mode,
        "protocol": protocol,
        "tool_entries": len(invocations),
        "punch": punch,
        "vouchers": vouchers,
        "trace": trace,
        "action": reply,
        "intended": wanted,
        "supplied": supplied,
        "open": list(open_desks),
        "explicitly_flexible": flexible,
        "questions": questions,
        "receipts": reservations,
        "response": result.content[0].text,
    }


async def main():
    cases = [
        ("accept", "River", None, ("River", "Hill")),
        ("accept", "Hill", None, ("River", "Hill")),
        ("decline", "River", None, ("River", "Hill")),
        ("cancel", "River", None, ("River", "Hill")),
        ("accept", "River", "River", ("River", "Hill")),
        ("accept", "Hill", None, ("Hill",), True),
        ("accept", "River", None, ()),
        ("accept", "Hill", "Hill", ("River",)),
        ("accept", "River", None, ("Hill",)),
        ("accept", "Hill", None, ("Hill",)),
    ]
    rows = [await run(*case) for case in cases]
    assert [len(r["questions"]) for r in rows] == [1, 1, 1, 1, 0, 0, 0, 0, 1, 1]
    assert [r["receipts"] for r in rows] == [
        ["River"],
        ["Hill"],
        [],
        [],
        ["River"],
        ["Hill"],
        [],
        [],
        [],
        ["Hill"],
    ]
    assert [r["response"] for r in rows] == [
        "reserved River",
        "reserved Hill",
        "decline",
        "cancel",
        "reserved River",
        "reserved Hill",
        "sold out",
        "unavailable",
        "unavailable",
        "reserved Hill",
    ]
    modern = [await run(*case, mode="auto") for case in cases]
    for old, new in zip(rows, modern):
        assert all(old[k] == new[k] for k in ("questions", "receipts", "response"))
    fixtures = rows + modern
    for punch in ("entry", "answer"):
        for mode in ("legacy", "auto"):
            fixtures.extend(
                [await run(*case, mode=mode, punch=punch) for case in cases]
            )
    assert len(fixtures) == 60
    print(json.dumps({"mcp": version("mcp"), "rows": fixtures}, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
