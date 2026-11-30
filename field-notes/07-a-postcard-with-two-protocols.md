# Letter 07 · A postcard with two protocols

Michi needs an itinerary for the picnic. She knows the URI of the canal timetable. Koko knows a postcard agent that can turn a time and a lantern count into a finished card. Which envelope goes where?

## Inside the planner

Michi reads the timetable through MCP. In the 2026-07-28 revision her request includes version and client capabilities in metadata. A known server can accept the resource request directly. At the older 2025 counter, the client and server first exchange initialization messages. The two counters speak different revisions.

## Across to another agent

Koko sends the six o’clock start and three mint lanterns to the postcard agent. In this game the A2A 1.0 HTTP binding carries the message. When the agent asks for a color, Koko supplies coral on the existing task.

1. Read the schedule at the local server.
2. Delegate the postcard and keep the server-assigned task ID for follow-ups.
3. Inspect the completed task’s artifacts and collect the postcard text.

[Play the canal relay](https://michi-koko-ai.github.io/miko-learning-town/signal.html#relay) · [MCP compatibility guide](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning) · [A2A v1 specification](https://a2a-protocol.org/v1.0.0/specification/)
