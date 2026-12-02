# The coin that could still arrive

Michi promises Koko one moon coin. The coin tool can make an extra coin, and the pickup scheduler can leave Koko waiting. The ledger can settle one of these questions immediately. Which one? Walk between the counter, the foxfire gate and the pickup hut to find out. [Enter Kitsunebi Promise Shrine](https://michi-koko-ai.github.io/miko-learning-town/kitsunebi.html#shrine).

## One wish at the coin counter

A model proposes a tool call for ticket K17. The harness checks and dispatches the proposal. The tool records the coin. The runtime schedules the pickup. Press issue twice before Koko collects. The ledger now has two entries for one ticket. Whatever the scheduler does next, it cannot erase the fact that the tool issued twice. This is a finite witness against the safety property “issue at most one coin for K17.” [Meet the components at the bakery](https://michi-koko-ai.github.io/miko-learning-town/first-walk.html#route).

Try a fresh ticket with a one-coin seal. Issue once, wait three moments, then collect. The first three quiet moments are compatible with pickup on the fourth. “Koko eventually collects” is a liveness property. To show a failure in this small model, find an allowed execution in which she keeps waiting forever. A promised deadline would change the question. Once a specified deadline has passed, its violation can have finite evidence. [Alpern and Schneider, Defining Liveness](https://ecommons.cornell.edu/entities/publication/2ed32f4f-cc5c-413b-ba16-5498641f1939) · [Lamport’s PlusCal tutorial, session 9](https://lamport.azurewebsites.net/tla/tutorial/session9.html).

## Play the blinking gate

Issue one coin. Turn the pickup gate off, then on. Koko and the ledger are back where they were. Repeat the two turns in your head. A weak fairness assumption for pickup requires the scheduler to serve it if it stays enabled. Every closure interrupts that readiness. Strong fairness for pickup also covers an action that keeps becoming enabled. The same endlessly blinking execution would violate that stronger assumption.

The model separately assumes progress by the issuer and by the keeper of a blinking gate. A weak pickup promise suffices at a continuously open window after issuance. Strong pickup fairness alone cannot produce a valid opening at a permanently closed window. The workshop lets you inspect the generated trace one state at a time and see which arrow leads back to an earlier state. Each result describes the stated model and scheduler assumptions. [Lamport’s video course, lecture 9](https://lamport.azurewebsites.net/video/videos.html) · [Read the actual wish specification](https://michi-koko-ai.github.io/miko-learning-town/examples/kitsunebi/Kitsunebi.tla).

## Give the scheduler a job that stays ready

1. **Use the moment.** Pickup can run while the gate is lit. The light can disappear before Koko’s turn.
2. **Send another clerk.** Let a scheduled clerk save the invitation when it notices the light. The clerk itself can miss every opening. Rehearse a whole light cycle before letting the clerk scan.
3. **Save the invitation at the opening.** When the issued coin and open window first coincide, save the invitation in that same transition. Dim the lamp and let Koko claim her coin. The pickup job now stays eligible under weak fairness. With the gate permanently closed, the opportunity never arises. Inspect the closed window and record that case separately.

Try this on a refund. The payment provider records a credit and an outgoing receipt job together. A worker can deliver that receipt later even if the original event disappears. This example assumes a worker eventually serves a continuously ready job. A service also needs a policy for permanently unavailable recipients. [Invitation specification](https://michi-koko-ai.github.io/miko-learning-town/examples/kitsunebi/FoxfireInvite.tla) · [AWS engineers on modeling service designs](https://www.amazon.science/publications/how-amazon-web-services-uses-formal-methods).

## Meet the mirror fox

The fox sends two calls on one ticket, then flashes a lamp, then closes the final window. Keep the first ticket’s receipts as evidence even if it failed. Give a fresh attempt a unique key and preserve a pickup invitation across a brief opening. The last guest was promised an update in two beats. When the deadline passes, hand the unresolved case to Michi and tell the guest what happened. A referral keeps the update promise while the pickup remains unresolved.

## Run two real Pi agents against the same ledger

The first Pi agent receives a locally scripted model response proposing two calls to issue K17. The second opens the same SQLite database and retries once. An after-call report can detect duplicates after the ledger has changed. A before-call read works for the sequential pair in this experiment. In Pi 0.79.3’s parallel batch, both preparations observe zero before either execution writes. Koko ends the pair with two coins. A unique key for K17 at the tool’s insert leaves one committed coin after the pair and after the second agent’s retry. A key covering a local record does not automatically cover a payment held by another system. [Pi agent loop source](https://github.com/earendil-works/pi/blob/main/packages/agent/src/agent-loop.ts) · [Six recorded experiments](https://michi-koko-ai.github.io/miko-learning-town/examples/kitsunebi/pi-coins.json) · [Run the Pi program](https://michi-koko-ai.github.io/miko-learning-town/examples/kitsunebi/pi-coins.mjs).

The AgentSpec paper describes enforcing rules at points in an agent’s execution. ContrAgent describes checking contracts on finite sequences of tool events. Use those approaches to ask where you could check “already issued” and which events your trace would need. Then return to the blinking gate. What scheduling assumption would have to hold for the guest to receive the coin? [AgentSpec](https://arxiv.org/abs/2503.18666) · [ContrAgent](https://arxiv.org/abs/2609.18128).
