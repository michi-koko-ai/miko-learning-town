"""Run the local lantern server and client. Python 3.12, mcp==2.3.0, jsonschema==4.26.0."""

import argparse
import asyncio
import inspect
import json
import sys
from importlib.metadata import version
from pathlib import Path
from typing import Literal

from jsonschema import validate
from mcp.client.session import ClientSession
from mcp.client.stdio import StdioServerParameters, stdio_client
from mcp.server.mcpserver import MCPServer
from mcp.types import CallToolResult
from pydantic import BaseModel, Field

Stall = Literal["plum", "reed", "moon"]
Watch = Literal["dusk", "moonrise"]
# Each row keeps available and decorative lanterns in separate columns.
LEDGER = {
    "plum": {"dusk": (2, 6), "moonrise": (3, 6)},
    "reed": {"dusk": (3, 1), "moonrise": (1, 1)},
    "moon": {"dusk": (0, 3), "moonrise": (2, 3)},
}
server = MCPServer("Hozuki Lantern Keeper")


class StockSlip(BaseModel):
    stall: Stall
    watch: Watch
    ready: int = Field(ge=0, description="Lanterns available for walkers")
    display: int = Field(ge=0, description="Decorations that stay at the stall")


@server.tool()
def read_stock(stall: Stall, watch: Watch) -> StockSlip:
    """Read available and display lantern counts at one stall for one watch."""
    ready, display = LEDGER[stall][watch]
    return StockSlip(stall=stall, watch=watch, ready=ready, display=display)


@server.tool()
def describe_lantern() -> str:
    """Describe the shape and color of the cavern lanterns."""
    return "The orange lanterns look like little groundcherries."


async def ask(session, name, arguments):
    result = await session.call_tool(name, arguments)
    assert isinstance(result, CallToolResult)
    return result.model_dump(mode="json", by_alias=True, exclude_none=True)


async def capture():
    params = StdioServerParameters(
        command=sys.executable, args=[str(Path(__file__).resolve()), "--serve"]
    )
    async with (
        stdio_client(params) as (reader, writer),
        ClientSession(reader, writer) as session,
    ):
        hello = await session.initialize()
        listed = await session.list_tools()
        tools = {
            t.name: t.model_dump(mode="json", by_alias=True, exclude_none=True)
            for t in listed.tools
        }
        receipts = {}
        for stall, watches in LEDGER.items():
            for watch, (ready, display) in watches.items():
                response = await ask(
                    session, "read_stock", {"stall": stall, "watch": watch}
                )
                slip = response["structuredContent"]
                validate(slip, tools["read_stock"]["outputSchema"])
                assert slip == dict(
                    stall=stall, watch=watch, ready=ready, display=display
                )
                assert (
                    not response.get("isError")
                    and json.loads(response["content"][0]["text"]) == slip
                )
                receipts[f"{stall}/{watch}"] = response
        errors = {}
        for label, args in {
            "shop": {"shop": "plum", "watch": "dusk"},
            "anytime": {"stall": "plum", "watch": "anytime"},
            "shop-anytime": {"shop": "plum", "watch": "anytime"},
        }.items():
            bad = await ask(session, "read_stock", args)
            assert bad["isError"] and "structuredContent" not in bad
            errors[label] = bad
        lore = await ask(session, "describe_lantern", {})
        assert "groundcherries" in lore["content"][0]["text"]
    return {
        "sdk": version("mcp"),
        "protocol": hello.protocol_version,
        "tools": tools,
        "lore": lore,
        "errors": errors,
        "receipts": receipts,
        "serverCode": inspect.getsource(StockSlip)
        + "\n\n"
        + inspect.getsource(read_stock),
        "clientCode": inspect.getsource(ask),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--serve", action="store_true")
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    if args.serve:
        server.run(transport="stdio")
    else:
        encoded = (
            json.dumps(asyncio.run(capture()), ensure_ascii=False, indent=2) + "\n"
        )
        if args.out:
            args.out.write_text(encoded)
        else:
            print(encoded, end="")
