"""Compare the 2025-11-25 resource subscription with the library's modern stream.
Python 3.12 and mcp==2.3.0. All data and connections are local.
"""

import asyncio
import json
from mcp import types
from mcp.client import Client
from mcp.server.lowlevel import Server


async def run():
    uri = "town://notices/plum"
    watchers = set()
    gate = "East Gate"
    applied = []
    received = asyncio.Queue()

    async def subscribe(ctx, params):
        watchers.add(str(params.uri))
        applied.append("resources/subscribe")
        return types.EmptyResult()

    async def unsubscribe(ctx, params):
        watchers.discard(str(params.uri))
        applied.append("resources/unsubscribe")
        return types.EmptyResult()

    async def list_notices(ctx, params):
        return types.ListResourcesResult(
            resources=[types.Resource(uri=uri, name="plum")]
        )

    async def read_notice(ctx, params):
        assert str(params.uri) == uri
        return types.ReadResourceResult(
            contents=[types.TextResourceContents(uri=uri, text=gate)]
        )

    async def list_tools(ctx, params):
        return types.ListToolsResult(
            tools=[
                types.Tool(
                    name="change_gate",
                    input_schema={
                        "type": "object",
                        "properties": {"gate": {"type": "string"}},
                    },
                )
            ]
        )

    async def change(ctx, params):
        nonlocal gate
        gate = params.arguments["gate"]
        if uri in watchers:
            await ctx.session.send_resource_updated(uri)
        return types.CallToolResult(
            content=[types.TextContent(type="text", text="Shift changed.")]
        )

    async def events(message):
        if isinstance(message, types.ResourceUpdatedNotification):
            await received.put(str(message.params.uri))

    server = Server(
        "Morning paper bell",
        on_subscribe_resource=subscribe,
        on_unsubscribe_resource=unsubscribe,
        on_list_resources=list_notices,
        on_read_resource=read_notice,
        on_call_tool=change,
        on_list_tools=list_tools,
    )
    async with Client(server, mode="legacy", message_handler=events) as client:

        async def read():
            return (
                (await client.read_resource(uri, cache_mode="bypass")).contents[0].text
            )

        assert [
            str(item.uri) for item in (await client.list_resources()).resources
        ] == [uri]
        initial = await read()
        await client.subscribe_resource(uri)
        result = await client.call_tool("change_gate", {"gate": "West Bridge"})
        assert not result.is_error
        heard = await asyncio.wait_for(received.get(), 3)
        updated = await read()
        await client.unsubscribe_resource(uri)
        assert not watchers
        last = await client.call_tool("change_gate", {"gate": "Lamp Row"})
        assert not last.is_error
        final = await read()
        assert (
            client.protocol_version == "2025-11-25"
            and initial == "East Gate"
            and heard == uri
            and updated == "West Bridge"
            and final == "Lamp Row"
        )
        return dict(
            protocol=client.protocol_version,
            methods=applied,
            firstRead=initial,
            updatedURI=heard,
            nextRead=updated,
            afterUnsubscribeRead=final,
        )


if __name__ == "__main__":
    print(json.dumps(asyncio.run(run()), indent=2))
