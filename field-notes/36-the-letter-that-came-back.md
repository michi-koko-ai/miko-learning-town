# Letter 36 · The letter that came back

Michi pins a lantern-club invitation to the Moon desk. Koko reads it at the Star desk and cancels it. Six days later a rabbit brings a dusty copy. What must the empty noticeboard remember to keep that invitation from coming back? [Enter Twin Moon Post Office](https://michi-koko-ai.github.io/miko-learning-town/post.html)

## Two clocks in one town

Each desk can stamp its first local event 1. The desk name can break a tie for sorting. It cannot tell you whether the cats had seen each other’s notes. When Koko’s clock is 2 and she receives Michi’s stamp 4, she sets her receive stamp to 5. Now there is a concrete edge from sending to receiving. [Lamport’s original paper](https://lamport.org/pubs/time-clocks.pdf) · [Lamport on writing the paper](https://www.youtube.com/watch?v=nfRouGH0oMg)

## A parcel with two addresses

Moon’s note says North at [1,0]. Star’s says South at [0,1]. Neither vector includes the other. A multi-value register can retain both assignments. Moon reads both, scans the parcel rack and issues a correction at [2,1]. The vector tells you the writer had both histories. The scan tells you where the parcel was. Dynamo uses versioning and application-level reconciliation to deal with divergent updates. [Dynamo paper](https://cdn.amazon.science/ac/1d/eb50c4064c538c8ac440ce6a1d91/dynamo-amazons-highly-available-key-value-store.pdf) · [Werner Vogels’ engineering retrospective](https://www.allthingsdistributed.com/2017/10/a-decade-of-dynamo.html)

## Keep the little cancellation seal

Give the old invitation a unique add-dot, Moon.1. When Star removes the invitation, its live list becomes empty and its context still contains Moon.1. Merge a stale copy and Moon.1 stays canceled. Erase the context first and the same bag can bring the invitation back. A new invitation Moon.2 survives a removal that has seen only Moon.1. In the rabbit’s mirror-mail volley, keeping the duplicate’s original dot repeats the same state join. Asking Moon to issue a new dot creates another invitation. This chapter models a full-state observed-remove set. A production compaction protocol needs evidence that discarded history can no longer reappear, or another representation that retains the relevant causal knowledge. [Observed-remove set paper](https://arxiv.org/abs/1210.3368) · [CRDTs in Practice author talk](https://www.youtube.com/watch?v=xxjHC3yLDqw)

## When the mail agrees and the seats run out

Both desks start with an empty passenger list and capacity one. Each independently accepts a different guest. Set union gives both replicas the same two-person list. In the duel, one preallocated booking right lets its holder confirm a passenger while the other desk queues its request. If the holder is offline, the other desk must wait for a valid transfer or a coordinated decision. The town uses a fixed right for one shift. [Coordination avoidance paper](https://arxiv.org/abs/1402.2237) · [Peter Bailis on when consistency requires coordination](https://www.bailis.org/blog/when-does-consistency-require-coordination/)

## Bring this back to an agent harness

Suppose two agents keep private histories and both write a shared parcel record. LangGraph can put short-term state in thread checkpoints and longer-lived records in application-chosen store namespaces. The OpenAI Agents SDK Sessions API retrieves and saves conversation history for a session. In either design, choose the shared record’s merge policy and the evidence needed to accept a correction. The postal simulation supplies its own replication rules. What should your shared store do if an offline worker returns tomorrow with yesterday’s copy? [LangGraph persistence](https://docs.langchain.com/oss/python/langgraph/persistence) · [OpenAI Agents SDK sessions](https://openai.github.io/openai-agents-python/sessions/) · [Study the runnable postal model](https://github.com/michi-koko-ai/miko-learning-town/blob/main/dist/moon-post-memory.js)
