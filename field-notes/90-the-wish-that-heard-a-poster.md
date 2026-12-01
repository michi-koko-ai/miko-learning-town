# The wish that heard a poster

Koko leaves the stall with a request. “Ring for me once when the blue ferry docks at Willow.” A customer orders a star sweet. Behind them hangs a beautiful poster of the blue ferry. If Michi remembers the wish perfectly, should she ring? [Tie a wish at Hoshi Wish Grove](https://michi-koko-ai.github.io/miko-learning-town/hoshi.html#grove).

## Three pieces of paper

“Yesterday I took the blue ferry” describes a past visit. “Please remember I like plum sweets for my future visits” is a preference Koko wants carried forward. “Ring when it docks” is a pending intention. It needs a guest, an action, a cue and a way to retire the wish. The game lets you file all three before you take the tongs.

Prospective memory means remembering to do something when the right future opportunity occurs. In PM-Bench, agents carry on an ongoing activity while handling delayed intentions in a simulated week. The authors evaluate both missed opportunities and mistimed behavior. In our much smaller game the ongoing activity is making sweets. We wrote our own scenes and expected actions. [Liu and Gabriel, PM-Bench](https://arxiv.org/abs/2607.12385) · [Authors’ benchmark and code](https://github.com/genglinliu/PMBench).

## A relevant clue can still be too early

At bell one, the poster mentions the ferry. At bell two, the ferry docks at Plum. Both observations bring Koko’s wish to mind. Neither is the promised meeting. Bell three brings an actual docking at Willow. Ring once and keep the receipt. A repeated loudspeaker report at bell four refers to the same opportunity. The Pro-Memory preprint studies how agents maintain future intentions and judge when observations make them actionable. Our authored matcher exposes that distinction one cue at a time. [Bei and colleagues, Prospective Memory for Proactive LLM Agents](https://arxiv.org/abs/2611.05731).

At the next stall, Koko’s ferry arrives just as Mugi’s timed gift comes due. Pack the customer’s plum blossom, ring for Koko and set aside the gift. At the moth stall, Koko changes the meeting pier and Mugi cancels. The old slips can still sound relevant after their instructions have changed.

## What wakes the runtime?

A stored wish cannot initiate a model turn on its own. A service must observe a cue or deliver a scheduled wake-up. In the game, pressing Serve advances one simulated bell. The native experiment runs a Temporal service and a Python worker. The service remains up while the worker is stopped. It records five signals, including an amended pier and a repeated arrival. A separate workflow’s timer fires with no new chat. We read the service histories and the independent SQLite ledger while the workers are away. Both workflows still have zero receipts at that point.

A replacement worker reconstructs the workflow. The event case issues one bell at Plum. The timer case issues one gift. In the third case a withdrawal and docking are waiting together. The workflow closes as withdrawn and issues no activity. For this experiment the signal handler stores intent state, and the activity records the effect under a unique wish ID. The local database covers the example’s own ledger. A real notification provider would need its own receipt and retry handling. [Temporal hands-on lesson](https://learn.temporal.io/tutorials/ai/building-durable-ai-applications/human-in-the-loop/) · [Temporal timers](https://docs.temporal.io/develop/python/timers) · [Engineering case study](https://temporal.io/blog/trusting-ai-agents-a-reinsurance-case-study).

Install Python 3.12 and temporalio version 1.37.0 in a virtual environment. Run `python hoshi_worker.py --out runs.json`. The SDK downloads the local development server on its first run. The program checks the before-and-after history and receipts and writes the three records to the output file. [Python experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/hoshi_worker.py) · [Recorded run](https://michi-koko-ai.github.io/miko-learning-town/hoshi-runs.json).

## Test on an evening you have not played

The keeper tests three other authored nights with four intended actions across thirteen bells. A watcher that wakes only on chat misses all four. Listening to harbor and guest events, checking the exact cue and consulting current slips catches three. The fourth is a gift due on a quiet bell. Adding a timer catches all four with zero false alarms in these scenes. A broad ferry mention plus the original slips can also catch all four, yet rings or packs seven times unnecessarily. Open each night’s tape to see the individual decisions. These scores describe the small town fixture.
