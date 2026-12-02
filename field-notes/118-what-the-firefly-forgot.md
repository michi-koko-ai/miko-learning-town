# What the firefly forgot

Michi hides behind one of two matching cloth curtains at Firefly Noren Inn. Koko sees a reliable flash on the entrance mat. By the time she reaches the fork, the light has gone. What must cross that gap? Try the empty pocket on both deliveries, then wire a pocket that keeps the first flash. At the fork you predict the controller’s move before the guest appears. [Visit the inn](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/twinveil.html%23pocket).

## Beginner · A view and a world

Imagine standing in front of the curtains on two mornings. They look exactly alike. On Monday Michi waits on the left. On Tuesday she waits on the right. Any fixed rule that sees only this last view must make the same choice on both mornings. Saving one reliable direction is enough to succeed on both. A delivery agent has the same problem when a later tool call says “ready” and an earlier lookup named the pickup desk.

Bram Bakker studied this delay with a T-maze and recurrent neural networks. The inn borrows the delayed-cue problem. You program the pocket rule by hand here. The noisy fireflies upstairs use the town’s own observation model. [Original NeurIPS paper](https://papers.neurips.cc/paper_files/paper/2001/file/a38b16173474ba8b1a95bcbc30d3b8a5-Paper.pdf).

## Intermediate · A pocket in the harness

Read an order’s desk from a tool, copy it into the state for that order and include it when the runtime resumes the job. Try a second order and check that its pocket starts empty. For longer tasks, a harness can keep structured notes and bring relevant facts back into a later model call. Which fact would you restore for a parcel transfer? [Anthropic on structured note-taking](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents).

## Advanced · A clue can be wrong

In the loft, each of three fireflies independently points to the guest with probability three quarters, conditional on which room is occupied. The guest stays put. With equal prior odds, right → left → right gives right-to-left odds of 3 to 1. Opening right succeeds with probability 75% on that evidence. One of the two practice deliveries deliberately shows the less likely outcome. The lesson awards a petal for predicting the programmed action and observing its consequence.

The probability distribution over the hidden rooms is a belief state. Kaelbling, Littman and Cassandra describe how to update it after observations. Berkeley’s review diagrams show how an action and an observation connect two successive beliefs. Stanford’s lecture introduces partial observability at 4:13. [Research paper](https://cs.brown.edu/courses/csci2951-k/papers/kaelbling98.pdf) · [Berkeley CS 188 slides](https://inst.eecs.berkeley.edu/~cs188/archive/sp25/assets/lectures/cs188-sp25-lec28.pdf#page=117) · [Stanford CS229 lecture and transcript](https://see.stanford.edu/Course/CS229/51).

## Expert · Change the booking mix

Keep the same lanterns. Seven of eight festival guests take the left room. For right → left → right, the odds for left go 7:1 → 7:3 → 7:1 → 7:3. Under this register, left has 70% probability. The best door for this observation has changed.

Open the ledger and compare four rules. With equal bookings, counting all three flashes finds 108 of 128 guests. With festival bookings, the same rule finds 432 of 512. Always opening left finds 448 of 512, missing every right-room guest. Combining the prior and the lights finds 468 of 512, including 27 of 64 right-room guests. These are exhaustive weighted counts from the game’s assumptions. All doors give the same reward for a correct guess.

After the audit, play hide-and-seek with a fresh guest. A correct door pays six bells. Each flash costs one bell. With equal bookings, opening immediately has expected winnings of three bells. Buying exactly one flash and following it gives 6 × 0.75 − 1 = 3.5 bells. During the festival, even a single right flash leaves left more likely. Paying for exactly one clue and then stopping lowers expected winnings from 5.25 to 4.25 bells. A player who can choose to buy another clue is solving a different, multi-step decision.

Download the same program the browser runs and execute `node noren-memory.mjs` to reproduce the eight table rows. In a real support agent, two tools can copy the same status from one database. Multiplying their evidence as though independent would exaggerate confidence. [Download the simulator](https://michi-koko-ai.github.io/miko-learning-town/examples/noren-memory.mjs) · [Study the memory unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-05).
