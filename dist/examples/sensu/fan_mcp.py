"""Local protocol check. The ChatGPT projection is separate from the SDK return."""

import asyncio
import json
from pathlib import Path
from importlib.metadata import version
from mcp import types
from mcp.client import Client
from mcp.server.lowlevel import Server


async def run():
    async def tools(ctx, params):
        return types.ListToolsResult(
            tools=[
                types.Tool(
                    name="paint_fan",
                    description="Print a gate ticket",
                    input_schema={
                        "type": "object",
                        "properties": {"field": {"type": "string"}},
                    },
                )
            ]
        )

    async def call(ctx, params):
        where = params.arguments["field"]
        meta = {"pattern": "RIBBON_ART"}
        content = [types.TextContent(type="text", text="Fan printed.")]
        structured = None
        if where == "text":
            content[0].text = "Gate GATE_PEAR."
        elif where == "structured":
            structured = {"gate": "GATE_PEAR"}
        else:
            meta["gate"] = "GATE_PEAR"
        return types.CallToolResult(
            content=content, structured_content=structured, meta=meta
        )

    server = Server("Sensu fan stand", on_list_tools=tools, on_call_tool=call)
    records = []
    async with Client(server, mode="legacy") as client:
        for field in ("text", "structured", "meta"):
            received = await client.call_tool("paint_fan", {"field": field})
            full = received.model_dump(by_alias=True, exclude_none=True, mode="json")
            assert not received.is_error and full["_meta"]["pattern"] == "RIBBON_ART"
            # Projection specified by OpenAI's host docs; this client is running locally.
            model = {k: full[k] for k in ("content", "structuredContent") if k in full}
            assert ("GATE_PEAR" in json.dumps(model)) == (field != "meta")
            assert "GATE_PEAR" in json.dumps(full)
            assert "RIBBON_ART" not in json.dumps(model)
            records.append(
                {"placement": field, "received": full, "documentedModelSurface": model}
            )
        return {
            "sdk": version("mcp"),
            "protocol": client.protocol_version,
            "records": records,
        }


if __name__ == "__main__":
    capture = asyncio.run(run())
    Path(__file__).with_name("fan-mcp.json").write_text(json.dumps(capture, indent=2))
    print(
        "PASS",
        capture["sdk"],
        capture["protocol"],
        "three real in-memory MCP returns; host projection modeled separately",
    )
