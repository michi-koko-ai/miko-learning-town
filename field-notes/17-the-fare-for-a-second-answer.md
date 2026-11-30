# Letter 17 · The fare for a second answer

Michi has a timetable question. At the switchboard, a router can look at the question and send it straight to an engine. In Koko’s carriage, the local engine answers first. Koko can now inspect a real answer before deciding whether to pay for the express.

## What the switch knows

The query router estimates which model a judge would prefer. In our town a score of 0.70 meets a 0.70 threshold and takes the express. We pay one bell for routing and 50 for the chosen engine. A post-generation cascade sees a different signal. It spends ten bells to produce a local answer and two to score it. An express retry adds another 50. These are invented fares for the game.

## The confident seat-count mistake

Three cars contain eight seats each. Five are occupied and two others are out of service. The local engine replies 19. Its answer scorer gives it 0.92, enough to pass a gate of 0.80. The guest can open 17 seats. The score and the arithmetic disagree.

1. Pick a threshold on four calibration prompts, then lock it.
2. Compare the routes on four held-out departures and inspect the seat-count receipt.
3. Build a curve by admitting local answers in score order. Divide local errors by the number admitted at that point.

At a locked threshold of 0.70, direct routing spends 124 bells and gets three answers right. The local-first cascade spends 98 bells and also gets three right. Two direct-routing passengers get a local answer and one of those answers is wrong. Its local coverage is 2/4 and its local error rate is 1/2. A replay on the revealed timetable is an experiment on known tickets.

[Ride the Catmint Tram](https://michi-koko-ai.github.io/miko-learning-town/tram.html) · [RouteLLM paper](https://arxiv.org/abs/2406.18665) · [RouteLLM authors’ engineering post](https://lmsys.org/blog/2024-07-01-routellm/) · [FrugalGPT paper](https://arxiv.org/abs/2305.05176) · [Foundations of selective classification](https://www.jmlr.org/papers/v11/el-yaniv10a.html)
