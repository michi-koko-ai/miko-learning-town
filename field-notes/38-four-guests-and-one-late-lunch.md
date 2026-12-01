# Letter 38 · Four guests and one late lunch

The red panda chef has one long picnic box at the head of the line. Four little tea orders are coming. Michi can serve by arrival time or give each tenant a share measured in cooking work. Who catches the train under each rule? [Enter Sakura Bento Conveyor](https://michi-koko-ai.github.io/miko-learning-town/bento.html)

## A free bead and a busy lamp

A request bucket holds three beads and refills one per second. Two four-second trays start at time zero under two lamps. At time one there are two request beads, but both trays are still cooking. A third tray must wait. Conversely, two empty lamps cannot start work from an empty bucket. Dispatch consumes the required credit and acquires a slot together. [RFC 3290 token-bucket model](https://www.rfc-editor.org/rfc/rfc3290.html#appendix-A)

Model API limits vary by model, account and endpoint. OpenAI documents request and token limits and response headers for tracking capacity. Anthropic documents separate request, input-token and output-token dimensions for its Messages API, with model-specific details for cached input. At Koko’s counter the app reserves predicted output locally and releases unused units at completion. That reservation rule belongs to the game. [OpenAI rate limits](https://developers.openai.com/api/docs/guides/rate-limits) · [Anthropic rate limits](https://platform.claude.com/docs/en/api/rate-limits)

## Follow the tray behind the picnic box

Start one non-preemptive pan. A1 costs eight units and A2 costs one. Both arrive at zero. B1, B2, B3 and B4 each cost one and arrive at times 0, 1, 2 and 3. Global FIFO breaks ties in the posted order A1, A2, B1. The four B meals finish at 10, 11, 12 and 13, past their deadlines of 5, 6, 7 and 8.

With deficit round robin, give A and B a quantum of two. A’s first visit earns two coins, short of the eight it needs. B serves B1 from 0 to 1 and finds B2 ready at 1. On its next visit B serves B3 and B4. A retains credit across rounds, eventually serves A1 from 4 to 12, and serves A2 from 12 to 13. B’s four guests now catch their trains. A2 misses its time-10 deadline. Both shifts finish 13 units of work at time 13. This finite shift exposes a tradeoff. A long-run fairness claim needs a defined cost metric, workload and scheduler assumptions. [Original DRR paper](https://web.stanford.edu/class/ee384x/EE384X/papers/DRR.pdf) · [Authors’ technical-report record](https://repository.library.washu.edu/cse_research/339/)

## Set the kettle once

At 10 seconds, the model adapter returns a temporary busy receipt with Retry-After of 3 seconds. The game’s local backoff is 1 second and its first jitter card adds 0.2. The scheduled time is 10 + max(3,1) + 0.2 = 13.2. A second temporary response asks for 2 seconds. With local backoff 2 and jitter 0.4, the next time is 15.6. Only two retries were available. A duplicate of the earlier response does not grant a third. The game uses safe, local operations and recorded jitter so that a shift can be replayed. [HTTP Retry-After](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3) · [Marc Brooker on jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) · [AWS practitioner talk](https://www.youtube.com/watch?v=sKRdemSirDM)

## Take a receipt back to the harness

When several agents share a model endpoint, an application can queue each logical request with its tenant, deadline and cost estimate. A worker checks the chosen tenant’s head, reserves local budgets and a slot, then invokes the adapter. The attempt result supplies actual usage and releases the slot. One owner decides whether the operation may be retried. The final audit follows the logical guest across all attempts. If a queue change saved four guests but made one other guest late, can your measurements show both? [Amazon Builders’ Library on retries](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) · [Run Koko’s local model adapter](https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/bento-agent.cjs) · [Run the town’s scheduling model](https://github.com/michi-koko-ai/miko-learning-town/blob/main/dist/bento-kitchen.js)
