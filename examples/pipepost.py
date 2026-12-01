# /// script
# requires-python = ">=3.11"
# dependencies = ["mcp==2.3.0"]
# ///
"""Run with uv run pipepost.py. Standard output of the client is the game fixture."""

import asyncio
import json
import sys

from mcp.server.mcpserver import MCPServer
from mcp.types import JSONRPCMessage
from pydantic import TypeAdapter

server = MCPServer("Kudagitsune Pipe Post")
release = asyncio.Event()
envelope = TypeAdapter(JSONRPCMessage)


@server.tool()
async def fetch_slip(guest: str) -> str:
    """Look up the guest's ticket. Michi must wait for the bookshop shutter."""
    if guest == "Michi":
        await release.wait()
    print("The pipe keeper opened the register.", file=sys.stderr, flush=True)
    return {
        "Michi": "Bookshop",
        "Koko": "Ferry",
        "Yuki": "猫 · Willow Bridge\nMeet at four.",
    }[guest]


@server.tool()
async def open_shutter() -> str:
    """Let the waiting bookshop call finish."""
    release.set()
    return "open"


def split_frames(wire: bytes, width: int) -> list:
    """Keep incomplete bytes until LF, then validate the whole UTF-8 envelope."""
    pending = bytearray()
    frames = []
    for start in range(0, len(wire), width):
        pending.extend(wire[start : start + width])
        while b"\n" in pending:
            stop = pending.index(10)
            frames.append(envelope.validate_json(bytes(pending[:stop])).id)
            del pending[: stop + 1]
    assert not pending, "The capture ended mid-frame."
    return frames


async def capture():
    proc = await asyncio.create_subprocess_exec(
        sys.executable,
        __file__,
        "--serve",
        stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )

    async def send(method, params, ident=None):
        message = {"jsonrpc": "2.0", "method": method, "params": params}
        if ident is not None:
            message["id"] = ident
        proc.stdin.write(json.dumps(message).encode() + b"\n")
        await proc.stdin.drain()

    async def receive():
        line = await asyncio.wait_for(proc.stdout.readline(), 10)
        assert line.endswith(b"\n"), "Expected a complete protocol record."
        envelope.validate_json(line)
        return json.loads(line), line

    def args(name, **kwargs):
        return {"name": name, "arguments": kwargs}

    try:
        await send(
            "initialize",
            {
                "protocolVersion": "2025-11-25",
                "capabilities": {},
                "clientInfo": {"name": "Michi", "version": "1"},
            },
            1,
        )
        hello, first = await receive()
        assert hello["result"]["protocolVersion"] == "2025-11-25"
        await send("notifications/initialized", {})
        await send("tools/list", {}, 2)
        menu, second = await receive()
        assert {t["name"] for t in menu["result"]["tools"]} == {
            "fetch_slip",
            "open_shutter",
        }
        await send("tools/call", args("fetch_slip", guest="Yuki"), 3)
        result, ticket = await receive()
        wire = first + second + ticket
        assert "猫".encode() in ticket and b"\\nMeet" in ticket
        for width in range(1, len(wire) + 1):
            assert split_frames(wire, width) == [1, 2, 3]

        await send("tools/call", args("fetch_slip", guest="Michi"), 40)
        await send("tools/call", args("fetch_slip", guest="Koko"), 41)
        early, _ = await receive()
        assert early["id"] == 41
        await send("tools/call", args("open_shutter"), 42)
        later = [(await receive())[0] for _ in range(2)]
        receipts = {r["id"]: r["result"]["content"][0]["text"] for r in [early, *later]}
        assert receipts == {40: "Bookshop", 41: "Ferry", 42: "open"}
        proc.stdin.close()
        await asyncio.wait_for(proc.wait(), 10)
        stderr = (await proc.stderr.read()).decode()
        assert (
            proc.returncode == 0
            and stderr.count("The pipe keeper opened the register.") == 3
        )
        assert b"The pipe keeper opened" not in wire
        return {
            "protocol": hello["result"]["protocolVersion"],
            "frameIds": [1, 2, 3],
            "testedWidths": len(wire),
            "ticketWire": ticket.decode(),
            "printed": result["result"]["content"][0]["text"],
            "firstReply": early["id"],
            "receipts": receipts,
            "diagnostic": "The pipe keeper opened the register.",
        }
    finally:
        if proc.returncode is None:
            proc.kill()
            await proc.wait()


if __name__ == "__main__":
    if "--serve" in sys.argv:
        server.run(transport="stdio")
    else:
        print(
            json.dumps(
                asyncio.run(capture()), sort_keys=True, ensure_ascii=False, indent=2
            )
        )
