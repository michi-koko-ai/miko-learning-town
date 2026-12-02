# Letter 187 · Two bags for one sugar cat

Koko brought home a little pink sugar cat. Michi brought home a slip saying she got the same sweet. Tanuki pointed at the empty tray. “Both my helpers say they did their job. Which one should I believe?” [Play Katanuki Candy Counter](https://michi-koko-ai.github.io/miko-learning-town/katanuki.html#counter).

## Follow the two receipts

An empty tray tells you where the shift ended. To explain the shift, also keep who called, when their call began, when it returned, and what each guest was told. Michi might be the first caller and still take effect after Koko if their calls overlap. When Michi has already received her answer before Koko starts, their order is fixed.

One candy can explain a bag followed by an empty slip. Two bags would require a refill between them. If the baker restocks only after the guests leave, putting that refill between them breaks the clock. Linearizability asks whether one sequence can explain the calls under the tray’s rules while respecting that real-time order. [Herlihy and Wing’s original paper](https://www.cs.columbia.edu/~wing/publications/HerlihyWing90.pdf) · [Martin Kleppmann’s Cambridge lecture 7.2](https://www.youtube.com/watch?v=noUNH3jDLC0).

## Work a shift

1. Let both cats look at the tray. Each clerk sees one sweet.
2. Wrap both orders using the stock each clerk wrote down. Count the bags and check the final stock.
3. Refill, choose the rule that checks stock when wrapping, and replay the same four moves. Check who got an empty slip.
4. Put your actual slips on the rail. Record an order that fits or search each possible beginning and inspect the first disagreement.

Two independent Pi agents played these shifts with local scripted model replies and SQLite. The split read and write allowed two bags when the calls overlapped. A guarded decrement produced one bag in both measured schedules. The stock display ended at zero in all four runs. A wider deployment with cancellations, restarts or external effects needs its own history and recovery checks. [Pi agent loop](https://github.com/earendil-works/pi/blob/main/packages/agent/src/agent-loop.ts) · [Anish Athalye’s engineering walkthrough](https://anishathalye.com/testing-distributed-systems-for-linearizability/) · [Porcupine checker](https://github.com/anishathalye/porcupine).

## Cross the fog ferry

The boat has one free seat and a booking agent at each window. Rain has hidden a word on a completed ticket. At Lantern Pier, a seat for Koko means two bookings, while a waitlist slip fits. At Reed Bridge, a clerk’s count can fit on either side of a booking. At Moon Gate, an extra seat is released too late to cover two earlier promises. Earn Kappa’s pass by accounting for both readings at each landing.

A smudged receipt here comes with a known return time. An agent that times out waiting for a service may also lack evidence that the operation completed. Jepsen’s client tutorial shows how to record that additional uncertainty. [Jepsen client tutorial](https://github.com/jepsen-io/jepsen/blob/main/doc/tutorial/03-client.md) · [Take the reproducible workshop home](https://michi-koko-ai.github.io/miko-learning-town/examples/katanuki-workshop.zip).
