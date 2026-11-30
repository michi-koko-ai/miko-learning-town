# Letter 15 · Would you book it twice?

Michi asks for two seats together on the 18:00 Firefly Express. Koko finds B3 and B4 for six bells. The agent prints one reservation and tells Michi exactly what it booked. The ledger and reply look right. Then Koko unrolls the trace. The punch fell before Michi agreed to the fare.

## Three lamps on one ticket

The ledger lamp checks the final booking. The reply lamp checks what the agent said against the request and the ledger at the moment it spoke. The policy lamp checks the events leading to each change. In our ticket office, the early punch holds the last lamp dark. All three must glow for one run to pass.

## Five runs, ten pairs

Of five scripted runs on the same request, three pass all three checks. Take any two distinct runs. There are ten possible pairs. Only the pair containing both failures lacks a success, so nine pairs contain at least one pass. Three pairs contain two passes. We obtain pass@2 of 90% and pass^2 of 30% on these tickets.

1. Grade each recorded trial with the same contract.
2. Form pairs within one guest task and count how many meet each promise.
3. Average the per-task rates if each guest task should have one vote. Preserve the traces behind the aggregate.

## Why the route matters

The express has ten pairs, the ferry has three and the show has one. Averaging all fourteen within-route pairs gives the busy express more influence. Our signal box gives each of the three guest tasks a third of the weight. In a deployment, repeated trials may also share cached state or an outage. These scripted town counts describe the recorded fixtures. Estimating a future success rate requires representative tasks and a defensible sampling design.

[Visit the ticket office](https://michi-koko-ai.github.io/miko-learning-town/ticket.html) · [τ-bench paper](https://arxiv.org/abs/2406.12045) · [HumanEval paper](https://arxiv.org/abs/2107.03374) · [Sierra’s engineering post](https://sierra.ai/blog/benchmarking-ai-agents) · [Watch Karthik Narasimhan discuss agent scoring](https://www.youtube.com/watch?v=KlQIePkgY7c&t=603s)
