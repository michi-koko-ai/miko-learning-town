# Two bells, one ferry

Michi asks the canal tower for today’s ferry board. Two bells pass. The tower hasn’t answered. Should Koko race to the same window, try the ridge tower, or stay on the roof? [Take the bell rope](https://michi-koko-ai.github.io/miko-learning-town/bellrelay.html#roof).

## A second read while the first is still alive

An agent’s model can choose to look up the ferry. Its harness validates that tool request. The runtime can now send one read, wait briefly and send a second copy if the first is still pending. This is a hedged request. The caller can use the first acceptable response and ask the remaining worker to stop. In our game both towers perform a read-only lookup of the same board. Sending two purchase requests would introduce a separate problem of duplicate effects. [gRPC request hedging](https://grpc.io/docs/guides/request-hedging/) · [Build an agent from the beginning](https://michi-koko-ai.github.io/miko-learning-town/delivery.html#counter).

On the ordinary shift, Michi answers at bell 2. Koko never needs to leave. On the fog shift, Michi is still waiting at bell 2. Send Koko to the ridge. She returns two bells later. The passenger waits four bells while the two readers spend six worker-bells in total. Both attempts share the original gate deadline. Sending the spare cannot give the passenger another seven bells. A cancellation can stop future work once the handler observes it. Work already performed still counts. [gRPC deadlines](https://grpc.io/docs/guides/deadlines/) · [gRPC cancellation](https://grpc.io/docs/guides/cancellation/).

## The first reply can carry yesterday’s flag

The ridge sends back edition 8. The ticket requires edition 9. Accepting the first successful transport response would send the passenger to an old board. Check the edition, keep the original request alive, and accept Michi’s later edition 9. This check is an application rule. A transport cannot infer whether a ferry board is fresh enough for the job.

We ran two real loopback gRPC servers with a small Python client that explicitly dispatches the copies. In one run the client accepted edition 8 and cancelled the pending canal handler. In the next it rejected 8, received 9 and let both handlers finish. A fifth run held both reads until the same client deadline expired. Both RPCs reported deadline exceeded and the handlers observed cancellation. Event gates control arrival order, so these recordings demonstrate call behavior. The game’s bell counts come from the simulator. [Runnable Python experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/bell_relay.py) · [Five recorded RPC receipts](https://michi-koko-ai.github.io/miko-learning-town/examples/bell-relay.json).

## How much does one fast passenger cost?

The festival has 100 fixed job slips. Eighty-five primary reads take two bells and seven take three. Five more hit canal fog, two ridge boards carry a previous edition, and one job outlasts the deadline at both towers. Releasing a spare immediately for every ticket gets 99 correct boards, launches 100 spares and consumes 418 worker-bells. Giving the primary three bells first gets the same 99 correct boards with eight spares and 253 worker-bells. Its 95th finish moves from bell 2 to bell 5. The no-spare baseline uses 251 worker-bells but delivers only 94 current boards. The scoreboard counts all 100 terminal times, including timeouts. A system can look fast if it returns old answers, so the scoreboard also reports wrong editions. These are results for the town’s fixed workload. A real service needs its own load measurements, including the queueing that extra calls can cause. [Carnegie Mellon serving course](https://kitchingroup.cheme.cmu.edu/f26-06763/lectures/l21/notes.html) · [AWS Builders’ Library on retries and load](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/).

## Why the same fog matters twice

Imagine the agent needs every one of twenty tools to answer. Each has a 1% chance of being slow. If their delays are independent, the chance that all finish promptly is 0.99 raised to the twentieth power. At least one is slow about 18.2% of the time. If the same fog always delays all twenty together, the chance that the whole group is late is 1%. For two redundant reads, the goal changes: either tower can answer. A single common bottleneck can then defeat both copies. The expert lookout lets you change the group size and see the two assumptions side by side. [Dean and Barroso’s paper](https://research.google/pubs/the-tail-at-scale/) · [Jeff Dean’s recorded talk](https://www.youtube.com/watch?v=S9twUcX1Zp0).

## A spare occupies a real seat

The night shift gives all three passengers two shared workers. If A takes both seats and keeps them, B arrives at bell 2 with two bells of work and nowhere to sit. B misses gate 4. Giving up A’s spare at bell 2 lets B finish on bell 4 and A’s original finish on bell 5. Later C can use the idle seat for a spare and reach its gate on bell 9. The night shift models cooperative cancellation that releases a seat immediately. A production handler can take longer to notice cancellation. The night shift awards a Copper Queue Knot for serving all three passengers. [Try the two-seat night shift](https://michi-koko-ai.github.io/miko-learning-town/bellrelay.html#night).
