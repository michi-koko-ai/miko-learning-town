"""Suzumushi Wind-Chime Library. Python 3.12, mcp==2.3.0. Run --help for usage."""

import argparse
import asyncio
import itertools
import json
from importlib.metadata import version
from pathlib import Path

from mcp.client import Client
from mcp.server.mcpserver import Context, MCPServer
from mcp.shared.subscriptions import ResourceUpdated, ResourcesListChanged

ROOT = "town://notices/"
CLOCK = "town://clock/closing"
MORNING = {"plum": "East Gate", "peach": "Tea Steps"}
WINDS = {
    "festival": {"plum": "West Bridge", "peach": "Pearl Dock", "ink": "Lamp Row"},
    "river": {"plum": "East Gate", "peach": "Lamp Row", "ink": "West Bridge"},
    "hill": {"plum": "Pearl Dock", "peach": "Tea Steps"},
}
RIBBONS = {"plum": ["plum"], "peach": ["peach"], "both": ["plum", "peach"], "quiet": []}


def key(wind, ribbon, catalog, gap):
    return f"{wind}/{ribbon}/{int(catalog)}/{int(gap)}"


async def capture(wind, ribbon, catalog, gap):
    """One fresh client, server and festival. The closing clock bounds each observation."""
    server = MCPServer("Suzumushi Wind-Chime Library")
    posted = dict(MORNING)
    closing = 0

    def hang(guest):
        @server.resource(ROOT + guest, name=guest)
        def notice() -> str:
            return posted[guest]

    for guest in posted:
        hang(guest)

    @server.resource("town://clock/{name}")
    def clock(name: str) -> str:
        return str(closing)

    @server.tool()
    async def change_shift(ctx: Context) -> str:
        for guest, place in WINDS[wind].items():
            previous = posted.get(guest)
            posted[guest] = place
            if previous is None:
                hang(guest)
                await ctx.notify_resources_changed()
            elif previous != place:
                await ctx.notify_resource_updated(ROOT + guest)
        return "Evening shift posted."

    @server.tool()
    async def finish_round(ctx: Context) -> str:
        nonlocal closing
        closing += 1
        await ctx.notify_resource_updated(CLOCK)
        return str(closing)

    async with Client(server, mode="2026-07-28") as client:

        async def shelf():
            response = await client.list_resources(cache_mode="bypass")
            return sorted(
                str(entry.uri).removeprefix(ROOT) for entry in response.resources
            )

        async def slips(guests):
            result = {}
            for guest in guests:
                msg = await client.read_resource(ROOT + guest, cache_mode="bypass")
                result[guest] = msg.contents[0].text
            return result

        def tie():
            uris = [ROOT + g for g in RIBBONS[ribbon]] + [CLOCK]
            return client.listen(
                resources_list_changed=catalog, resource_subscriptions=uris
            )

        before = await shelf()
        old = await slips(before)
        if gap:
            async with tie() as first:
                assert CLOCK in first.honored.resource_subscriptions
            # The stream is closed throughout the change. The client stays connected.
            change = await client.call_tool("change_shift", {})
            assert not change.is_error
        async with tie() as stream:
            honored = stream.honored.model_dump(
                mode="json", by_alias=True, exclude_none=True
            )
            assert bool(honored.get("resourcesListChanged")) == catalog
            assert set(honored["resourceSubscriptions"]) == {
                CLOCK,
                *(ROOT + g for g in RIBBONS[ribbon]),
            }
            if not gap:
                change = await client.call_tool("change_shift", {})
                assert not change.is_error
            mark = await client.call_tool("finish_round", {})
            assert not mark.is_error
            events = []
            while True:
                event = await asyncio.wait_for(anext(stream), 3)
                if isinstance(event, ResourceUpdated):
                    if event.uri == CLOCK:
                        break
                    events.append(event.uri.removeprefix(ROOT))
                else:
                    assert isinstance(event, ResourcesListChanged)
                    events.append("catalog")
            after = await shelf()
            fresh = await slips(after)
        assert old == MORNING and fresh == WINDS[wind]
        expected = [g for g in RIBBONS[ribbon] if old[g] != fresh[g]]
        if set(before) != set(after) and catalog:
            expected.append("catalog")
        assert events == ([] if gap else expected)
        return {
            "protocol": client.protocol_version,
            "honored": honored,
            "morning": old,
            "evening": fresh,
            "firstCatalog": before,
            "newCatalog": after,
            "heard": events,
            "closingTap": mark.content[0].text,
        }


def verify(passed, message):
    if not passed:
        raise ValueError(message)


async def replay(journal):
    verify(journal["format"] == "suzumushi-post-1", "Unknown journal format")
    records = journal["rounds"]
    verify(
        isinstance(records, list) and 0 < len(records) <= 48, "Select a completed shift"
    )
    keys = set()
    for record in records:
        cfg = record["config"]
        wind, ribbon, catalog, gap = (
            cfg[x] for x in ("wind", "ribbon", "catalog", "gap")
        )
        verify(
            wind in WINDS
            and ribbon in RIBBONS
            and type(catalog) is bool
            and type(gap) is bool,
            "Invalid chime rack",
        )
        token = key(wind, ribbon, catalog, gap)
        verify(token not in keys, "Repeated commission")
        keys.add(token)
        actual = await capture(wind, ribbon, catalog, gap)
        predicted = record["prediction"]
        verify(
            isinstance(predicted, list)
            and sorted(predicted) == sorted(actual["heard"]),
            "Prediction disagrees with the MCP stream",
        )
        listed = False
        known = set(actual["firstCatalog"])
        read = {}
        delivered = {}
        history = record["actions"]
        verify(
            isinstance(history, list) and 1 <= len(history) <= 7,
            "Invalid action history",
        )
        for step in history:
            verify(
                len(delivered) < len(actual["newCatalog"]),
                "This shift has already ended",
            )
            if step == ["list"] and not listed:
                listed = True
                known = set(actual["newCatalog"])
            elif (
                len(step) == 2
                and step[0] == "read"
                and step[1] in known
                and step[1] not in read
            ):
                read[step[1]] = actual["evening"][step[1]]
            elif (
                len(step) == 3
                and step[0] == "deliver"
                and step[1] in read
                and read[step[1]] == step[2]
                and step[1] not in delivered
            ):
                delivered[step[1]] = step[2]
            else:
                raise ValueError(
                    "A delivery needs a discovered notice and a matching fresh read"
                )
        verify(
            delivered == actual["evening"] and delivered == record["receipts"],
            "Delivery receipts differ",
        )
    print(f"Verified {len(keys)} commissioned shifts against fresh SDK runs.")


async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument(
        "--journal",
        type=Path,
        help="Replay your browser receipts against a new MCP server.",
    )
    group.add_argument(
        "--archive", type=Path, help="Rebuild the full reference capture."
    )
    args = parser.parse_args()
    if args.journal:
        await replay(json.loads(args.journal.read_text()))
        return
    book = {}
    for config in itertools.product(WINDS, RIBBONS, (False, True), (False, True)):
        book[key(*config)] = await capture(*config)
    result = (
        json.dumps(
            {"sdk": version("mcp"), "shifts": book},
            sort_keys=True,
            separators=(",", ":"),
        )
        + "\n"
    )
    if args.archive:
        args.archive.write_text(result)
        print(f"Captured {len(book)} filter, wind and stream combinations.")
    else:
        print(result, end="")


if __name__ == "__main__":
    asyncio.run(main())
