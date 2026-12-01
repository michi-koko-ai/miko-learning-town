# Letter 48 · The picnic that left Fig’s lunch alone

Michi has two bento boxes wrapped for a cherry-blossom picnic. Fig arrives a moment later and orders one for herself. Koko crosses the bridge to buy two ferry tickets and finds a single seat left. The couple decides to go home. At the kitchen counter are three lunches and two order slips. Which slip should Michi hand back? [Play Hanami Picnic Cart](https://michi-koko-ai.github.io/miko-learning-town/hanami.html#cart)

## Keep Fig’s lunch

Restoring the kitchen inventory to its state before Koko arrived would erase Fig’s lunch. Michi asks the kitchen to release the two bentos on the picnic slip. The shop keeps Fig’s separate order. This is the idea behind a saga. Several services can each commit their own change. When the trip fails partway, a coordinator requests compensating actions specific to that trip. [Garcia-Molina and Salem, Sagas](https://doi.org/10.1145/38713.38742) · [AWS saga orchestration](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/saga-orchestration.html)

## A rainy delivery

On the first rainy shift, the kitchen records the hold and its reply goes missing. On the second, the request is still on the bridge. The coordinator sees exactly one thing both times. Its request timed out. Writing the release instruction before requesting the hold lets the coordinator attempt cleanup in either case. The picnic shop also remembers when Koko cancelled an order that has yet to arrive. That particular shop rule is what keeps a late booking from taking another lunch. [Temporal’s compensation walkthrough](https://temporal.io/blog/compensating-actions-part-of-a-complete-breakfast-with-sagas) · [Watch the Go implementation](https://www.youtube.com/watch?v=ux0NlxBI8LQ)

## A second missing reply

The release itself can succeed even if its reply never reaches Koko. Retry the release under the same order ID. When the kitchen returns its receipt, compare the coordinator’s journal with the two shop ledgers. At the end of the four shifts, download the trip record. In a clone of the repository, run `node examples/replay-hanami.cjs hanami-picnic-ledger.json` to reconstruct the four outcomes from your moves and check every saved ledger. [Run the replay](https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/replay-hanami.cjs)
