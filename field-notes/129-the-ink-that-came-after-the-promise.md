# The ink that came after the promise

There is one star lantern in the ticket office. Koko has three errands. See whether the lantern is free. Tell the clerk to hang a coral ribbon. Reserve the lantern and bring back its number. The same workflow can handle all three requests. The guest needs different evidence for each one. [Walk to Hoshi’s Last Lantern](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/hoshipost.html%23office).

## Meet the same problem on Bakery Lane

A customer asks Michi to find a missing parcel. As a beginner, choose between yesterday’s note and a fresh lookup. As the next clerk, decide which observation to save when the locker is full. Later, recover the alternate pickup reservation after its reply goes missing. At the final stop, judge a proposed fix by inspecting the actual bookings. Each decision has a worked flow and a town game where you can try the mechanism. [Play the four parcel shifts](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=parcel-case) · [Shunyu Yao’s lecture on language-model agents](https://www.youtube.com/watch?v=RM6ZArd2nVc) · [Anthropic on evaluating outcomes](https://www.anthropic.com/research/demystifying-evals-for-ai-agents).

## A glass window and a ribbon bell

Peek through the glass. The workflow’s Query returns one free lantern, no holder and a blue ribbon. Its read leaves the reservation intact and adds no Query event to workflow history. Now let Michi go off shift. A Signal can reach the Temporal service while no worker is polling the office queue. The service records the ribbon message and acknowledges the sender. Koko can report that her notice arrived. The clerk puts up the coral ribbon after returning. A fresh Query then shows the change. [Temporal course on interacting with running workflows](https://learn.temporal.io/courses/interacting_with_workflows/) · [Python message handlers](https://docs.temporal.io/develop/python/message-passing).

## The inkpot is empty

Give Michi the first turn. Her reservation tool sends an Update with ID `ticket-Michi`. The validator checks that a lantern is available. The handler writes Michi’s name on the hold and then waits for ink. The caller waits for the accepted stage and gets an update handle. A separate Query shows zero free lanterns, Michi as holder and an empty receipt. Acceptance alone would not tell the guest which state changes this particular handler had already made. The read gives us that evidence.

Koko submits `ticket-Koko` for herself while Michi’s handler waits. The validator now sees a holder and rejects the request. Koko gets an error. The count of accepted updates stays at one. In this example the first handler reserves before yielding. A handler that awaited another operation before reserving would need its own concurrency reasoning. [Temporal on handling messages](https://docs.temporal.io/handling-messages) · [How Temporal introduced the validation hook](https://temporal.io/blog/temporal-roadmap-summer-2023-recap).

## A result worth keeping

Deliver the ink. The first handler returns `STAR-1/Michi`, and the service records the update’s completion. In the game her copy of the reply slips into the river. Retry with the original update ID in the same workflow run. The service returns the existing result. A fresh ID represents another request and meets the validator with no inventory left. If an agent sends a retry after Continue-As-New, the application must carry its own deduplication state across the run boundary. [Temporal’s Update protocol design](https://github.com/temporalio/temporal/blob/main/docs/architecture/workflow-update.md) · [Message idempotency guidance](https://docs.temporal.io/handling-messages).

## Win the mirror-window challenge

Start with a blue ribbon. Send coral, then blue, while the shutters are closed. Wake the clerk and read the board. It looks like the opening board, yet the history contains two signals. Next, deliver ink before asking for a reservation. This time the handler can return its receipt immediately. The practice counter awards the Twin Ribbon Pin for witnessing both outcomes. The third native fixture reproduces this order on the same workflow implementation.

## Run both guests through the real office

The Python example starts a local Temporal development server. It deliberately stops the worker before sending the ribbon. It runs both guest orders, obtains the accepted handle, submits the rival claim, delivers ink and retries the winning ID. Its saved JSON keeps the Signal, UpdateAccepted and UpdateCompleted events alongside the caller results and board reads. The service also writes workflow lifecycle and task events outside this filtered view. The dropped paper reply is a game scenario. The native example verifies the repeated-ID result directly. Its receipt represents a reservation inside the workflow. Any real payment or shipment needs evidence from the system that performs it. [Download the executable Python worker](https://michi-koko-ai.github.io/miko-learning-town/examples/last_lantern.py) · [Inspect the three recorded histories](https://michi-koko-ai.github.io/miko-learning-town/last-lantern-runs.json).
