"""Run a local MCP ticket press. Python 3.12, mcp==2.3.0 and jsonschema==4.26.0."""

import asyncio
import inspect
import json
import sys
from copy import deepcopy
from importlib.metadata import version
from itertools import product
from pathlib import Path
from typing import Literal

from jsonschema import Draft202012Validator
from mcp.client.session import ClientSession
from mcp.client.stdio import StdioServerParameters, stdio_client
from mcp.server.mcpserver import MCPServer
from pydantic import ConfigDict, with_config
from typing_extensions import NotRequired, TypedDict

Guest = Literal["Koko", "Michi"]
Status = Literal["held", "returned"]
NightStatus = Literal["held", "returned", "investigating"]
Desk = Literal["A", "B"]
press = MCPServer("Katazome Stencil House")


@with_config(ConfigDict(extra="forbid"))
class OldTicket(TypedDict):
    guest: Guest
    status: Status


@with_config(ConfigDict(extra="forbid"))
class DeskTicket(OldTicket):
    desk: NotRequired[Desk]


@with_config(ConfigDict(extra="forbid"))
class NightTicket(TypedDict):
    guest: Guest
    status: NightStatus


@press.tool()
def print_old(guest: Guest, status: Status) -> OldTicket:
    """Print an original bakery receipt."""
    return {"guest": guest, "status": status}


@press.tool()
def print_desk(guest: Guest, status: Status, desk: Desk | None = None) -> DeskTicket:
    """Print a receipt and include the pickup desk only when known."""
    slip = DeskTicket(guest=guest, status=status)
    if desk is not None:
        slip["desk"] = desk
    return slip


@press.tool()
def print_night(guest: Guest, status: NightStatus) -> NightTicket:
    """Print a receipt that may carry the new investigation status."""
    return {"guest": guest, "status": status}


async def capture():
    params = StdioServerParameters(
        command=sys.executable, args=[str(Path(__file__).resolve()), "--serve"]
    )
    async with (
        stdio_client(params) as (reader, writer),
        ClientSession(reader, writer) as session,
    ):
        hello = await session.initialize()
        advertised = {
            t.name: t.output_schema for t in (await session.list_tools()).tools
        }
        schemas = {
            name: advertised["print_" + name] for name in ("old", "desk", "night")
        }
        schemas["open"] = {**deepcopy(schemas["old"]), "additionalProperties": True}
        schemas["required"] = {
            **deepcopy(schemas["desk"]),
            "required": ["guest", "status", "desk"],
        }
        validators = {k: Draft202012Validator(v) for k, v in schemas.items()}
        tickets = []
        for guest, status, desk in product(
            ("Koko", "Michi"), ("held", "returned", "investigating"), (None, "A", "B")
        ):
            tickets.append(
                dict(guest=guest, status=status, **({"desk": desk} if desk else {}))
            )
        batches = {}
        for name in ("old", "desk", "night"):
            batch = []
            for i, arguments in enumerate(tickets):
                if validators[name].is_valid(arguments):
                    reply = await session.call_tool("print_" + name, arguments)
                    assert not reply.is_error and reply.structured_content == arguments
                    assert json.loads(reply.content[0].text) == arguments
                    batch.append({"ticket": i, "result": reply.structured_content})
            batches[name] = batch
        bad = await session.call_tool(
            "print_old", {"guest": "Koko", "status": "investigating"}
        )
        assert bad.is_error
    accepts = {k: [v.is_valid(t) for t in tickets] for k, v in validators.items()}
    assert [len(batches[k]) for k in ("old", "desk", "night")] == [4, 12, 6]
    assert all(
        schemas[k]["additionalProperties"] is False for k in ("old", "desk", "night")
    )
    seconds = Draft202012Validator({"type": "integer", "minimum": 0})
    assert seconds.is_valid(5)
    return {
        "sdk": version("mcp"),
        "validator": version("jsonschema"),
        "protocol": hello.protocol_version,
        "schemas": schemas,
        "tickets": tickets,
        "batches": batches,
        "accepts": accepts,
        "invalidCallRejected": bool(bad.is_error),
        "clock": {"printed": 5, "oldSeconds": 5 * 60, "changedSeconds": 5},
        "source": {
            k: inspect.getsource(f)
            for k, f in (
                ("old", print_old),
                ("desk", print_desk),
                ("night", print_night),
            )
        },
    }


if __name__ == "__main__":
    if "--serve" in sys.argv:
        press.run(transport="stdio")
    else:
        print(json.dumps(asyncio.run(capture()), ensure_ascii=False, indent=2))
