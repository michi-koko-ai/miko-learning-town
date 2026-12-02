# Letter 188 · The umbrella that waited

Michi recognized Hana’s name on the postcard. She picked up the umbrella before Koko pointed out who was standing at the door. It was the post carrier, waiting for a sesame bun. When Hana herself came back, the umbrella was still there for her. [Play Teru Teru Promise Porch](https://michi-koko-ai.github.io/miko-learning-town/teruteru.html#porch).

## The difference one visitor makes

Prospective memory means remembering to act when a future condition becomes true. An agent needs the pending intention, new observations, and a way to decide whether the moment has arrived. Remembering Hana’s name solves only the first part. Her postcard can bring the intention to mind while the correct action is still to wrap a bun. [Liu and Gabriel’s PM-Bench paper](https://arxiv.org/abs/2607.12385) · [Bei and colleagues’ Pro-Memory preprint](https://arxiv.org/abs/2611.05731).

1. Start with one guest and one umbrella. Serve the bun order even when another promise is due.
2. Move tea from three to four and cancel the umbrella. Check which instruction survives until the next guest.
3. Read the courier’s badge. At the double bell, two promises can become due together.
4. Take the problem outside the bakery. Build a reminder for Hana’s parcel, follow it across the bridge, and decide which delivery scans deserve a message.

## Give the bell a memory

Suppose the parcel is B17. Hana switches from the Plum locker to Leaf. A label only says the sender prepared the parcel. A van scan says the box is traveling. When Leaf reports delivery of B17, ring and file Hana’s request ID. A duplicate scan can carry a new event ID, so a receipt keyed only by event can ring twice. Another day Hana can make a different request about the same box. The local game processes its tickets in order. A production notification service also has to recover a send whose acknowledgement was lost. [Play Hana’s rain bell](https://michi-koko-ai.github.io/miko-learning-town/teruteru.html#gate) · [LangGraph persistence guide](https://docs.langchain.com/oss/python/langgraph/persistence).

## Two experiments to take home

We rescored the authors’ 64 released action logs on the same 80-step PM-Bench week. For the recorded GPT-5.4 baseline the scorer counted 50 on-time actions, 7 extra actions and 31 misses. Its optional-heartbeat configuration had 55, 3 and 26 on that week. Each row in the workshop links to its source trajectory. Sixteen rows replay existing proposals to compare voting rules. These are historical runs, and the comparison gives no estimate of run-to-run variation. [Authors’ code and results](https://github.com/genglinliu/PMBench/tree/e1093c470c8981daf522d4ef047a7c3a71e077d7).

For a smaller experiment, run Michi’s ribbon desk. Three LangGraph rules face three instruction histories. A word match hands a ribbon to a guest who read a poster. Inspecting a badge helps, and carrying the newest instruction matters when the guest reschedules or cancels. Each visit reopens the same thread and separate handoff ledger in a fresh process. [Download the workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/teruteru-workshop.zip) · [Long-Term Agentic Memory course](https://www.deeplearning.ai/courses/long-term-agentic-memory-with-langgraph) · [Course introduction on YouTube](https://www.youtube.com/watch?v=9E1e3ZW3-pw).
