# Two guests, one knot

Michi brought a red cord to the parcel stand. Koko brought a blue address tag. Musubi, the knot spirit, tried to tie them together. Ume had ordered the cord. Sora had ordered the tag. Both helpers had done their jobs correctly. Which guest could take a parcel home? [Play Mizuhiki Knot House](https://michi-koko-ai.github.io/miko-learning-town/mizuhiki.html#house).

## Apprentice · Ask whose result it is

Take Ume’s ticket to the cord table, then take Sora’s to the tag desk. The two tools return a piece type and a guest ID. At the parcel stand, hold the pieces. Give Koko Ume’s address ticket. Now the harness can consume Ume’s cord and Ume’s tag together. Sora’s tag stays on the table until Michi finishes the second cord.

In a support agent, a refund check for request 17 and a delivery address for request 18 could both be valid. Combining them would produce a reply about the wrong customer. Put the request ID on each worker job and result. Check it again when the coordinator releases the reply. The paper-cord example runs the native join with the same variable on both input arcs. Try using two independent variables and inspect which extra combinations appear. [SNAKES tutorial on tokens, bindings and enabled actions](https://snakes.ibisc.univ-evry.fr/tutorial/first-steps-with-snakes.html) · [Anthropic’s engineering account of coordinating research subagents](https://www.anthropic.com/engineering/multi-agent-research-system).

## Journeyman · Untangle Musubi’s loom

One guest wants both pieces. The dispatch string sends a ticket only to Koko. Koko writes the tag. The wrapping station asks for a cord and a tag. No worker has a cord job and the parcel stand can never open. Pull the two-job string so Michi can make the missing piece. Michi and Koko can finish in either order.

On the second loom, both workers get a ticket, but either worker can release a parcel. Send the tag as soon as Koko returns it. One parcel appears on the shelf while the cord job is still waiting. Follow the remaining work and the same guest can receive a second parcel. Rewire the stand to consume both results for one parcel.

A **marking** is the current count of tickets in every place. A transition can fire when its inputs are present. For this small, acyclic workshop we can try every enabled move from every reachable marking. Ask three questions. Can each marking still reach one clean finish? Whenever the parcel appears, are all other places clear? Can every declared action fire in at least one run? With both jobs issued and both results required, the shop reaches six markings and passes all three checks. A guest who asked for a tag alone has a different business requirement. [Soundness of Workflow Nets, van der Aalst and colleagues](https://www.vdaalst.com/publications/p628.pdf) · [Eindhoven University of Technology course, lectures 2.4 and 2.5](https://www.coursera.org/learn/process-mining).

## Master · Inspect the reply before promising the guest

Michi needs two worker steps, threading and tying. Koko writes the address in one. The Python example runs LangGraph 1.2.24 with a wrapper connected in two ways. An edge from a list of the two finishing nodes makes the wrapper wait for both. Two separate edges allow the short branch to trigger it earlier.

Give both workers a job and choose separate edges. In one runtime step Michi finishes tying while the wrapper runs from Koko’s earlier result. Siblings read the state at the start of that step. The wrapper sees only the tag and records the first receipt. On a later step it sees both pieces and records a second. A clean-looking last receipt can hide an earlier incomplete delivery. The guest asked for exactly one complete parcel. [LangGraph reference for StateGraph.add_edge](https://reference.langchain.com/python/langgraph/graph/state/StateGraph/add_edge) · [LangGraph runtime and execution steps](https://docs.langchain.com/oss/python/langgraph/pregel).

Now issue only Koko’s tag job and keep the all-worker join. The real graph invocation returns with a tag in state and zero receipts. The model of work tickets shows why the wrapping action is unreachable. Reserve the word “delivered” for an actual guest receipt. A returned runtime invocation and a fulfilled guest order answer different questions. [Download the runnable native shop](https://michi-koko-ai.github.io/miko-learning-town/examples/mizuhiki.py) · [Recorded native histories](https://michi-koko-ai.github.io/miko-learning-town/examples/mizuhiki-native.json).

## Take the knot home

At the seal bench, put Ume’s cord on one table and Sora’s tag on the other. A type-only rule offers a mixed pair. Next put Sora on both tables and allow only Ume to receive a parcel. This rule withholds a valid Sora pair. Toggle each guest on or off at both tables to produce 16 layouts. Test the matching-ID rule against all of them and compare which pairs the harness admits.

Reproduce both guest orders, both repairs and the four night shifts with the Python journal checker. Change a receipt’s case ID to see the checker reject it. The browser models these workers with deterministic steps. The native example runs actual SNAKES transitions and LangGraph nodes offline. The experiments cover the two named guests and four wirings in this shop. [Continue the agent-team unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-08).
