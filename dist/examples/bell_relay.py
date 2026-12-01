"""Run with Python 3.12 and grpcio==1.76.0. All listeners bind to loopback.
The client explicitly manages the spare read. Gates control event order.
"""

import asyncio
import json

import grpc

METHOD = "/town.Board/Read"


class Tower:
    def __init__(self, edition):
        self.edition = edition
        self.started = asyncio.Event()
        self.open = asyncio.Event()
        self.finished = asyncio.Event()
        self.outcome = "unused"

    async def read(self, _request, _context):
        self.started.set()
        try:
            await self.open.wait()
            self.outcome = "returned"
            return str(self.edition).encode()
        except asyncio.CancelledError:
            self.outcome = "cancelled"
            raise
        finally:
            self.finished.set()


async def run_case(label, spare, stale=False, check=True, deadline=False):
    towers = [Tower(9), Tower(8 if stale else 9)]
    servers, channels, calls = [], [], []
    seen = []
    decision = None
    try:
        for tower in towers:
            server = grpc.aio.server()
            servers.append(server)
            server.add_generic_rpc_handlers(
                (
                    grpc.method_handlers_generic_handler(
                        "town.Board",
                        {"Read": grpc.unary_unary_rpc_method_handler(tower.read)},
                    ),
                )
            )
            port = server.add_insecure_port("127.0.0.1:0")
            await server.start()
            channel = grpc.aio.insecure_channel(f"127.0.0.1:{port}")
            channels.append(channel)
            await asyncio.wait_for(channel.channel_ready(), 5)
        clock = asyncio.get_running_loop()
        cutoff = clock.time() + (0.8 if deadline else 5)

        async def send(i):
            call = channels[i].unary_unary(METHOD)(
                b"edition=9", timeout=cutoff - clock.time()
            )
            calls.append(call)
            await asyncio.wait_for(towers[i].started.wait(), 2)

        await send(0)
        if spare:
            await send(1)
        if deadline:
            for call in calls:
                try:
                    await call
                    raise AssertionError("deadline unexpectedly returned a board")
                except grpc.aio.AioRpcError as exc:
                    assert exc.code() == grpc.StatusCode.DEADLINE_EXCEEDED
            decision = "deadline"
        else:
            for i in [1, 0] if spare else [0]:
                towers[i].open.set()
                edition = int(await calls[i])
                seen.append({"tower": ["canal", "ridge"][i], "edition": edition})
                if edition == 9 or not check:
                    decision = f"edition {edition}"
                    break
            for call in calls:
                if not call.done():
                    call.cancel()
        for tower in towers[: len(calls)]:
            await asyncio.wait_for(tower.finished.wait(), 2)
        return dict(
            name=label,
            starts=len(calls),
            readings=seen,
            decision=decision,
            handlers=[t.outcome for t in towers],
        )
    finally:
        for call in calls:
            if not call.done():
                call.cancel()
        for channel in channels:
            await channel.close()
        for server in servers:
            await server.stop(None)


async def main():
    cases = [
        await run_case("Primary before hedge", False),
        await run_case("Spare wins", True),
        await run_case("First transport success", True, stale=True, check=False),
        await run_case("First current reading", True, stale=True),
        await run_case("Shared deadline", True, deadline=True),
    ]
    print(json.dumps({"grpc": grpc.__version__, "cases": cases}, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
