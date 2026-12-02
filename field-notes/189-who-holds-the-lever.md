# Letter 189 · Who holds the lever?

Koko asked for the station with the glowing roof. Michi looked up from the depot and saw two lights. She could take the bridge without making up her mind. At the junction she handed Koko the map. “Do you mean the moon above the tower or the blossoms by the shrine?” [Board Hoshizora Lantern Railway](https://michi-koko-ai.github.io/miko-learning-town/hoshizora.html#depot).

## When can the helper go ahead?

Mixed-initiative control lets the guest and the helper take different parts of a job. The guest can invite assistance, inspect a proposal, dismiss it or take the controls. At the station the model suggests a track. The harness checks the driver and ticket. The movement tool advances the cart. The runtime keeps the new position and receives the next instruction. Horvitz used a scheduling assistant to illustrate how automated services can work together with direct manipulation. [The original CHI paper and demonstration](https://www.microsoft.com/en-us/research/publication/principles-mixed-initiative-user-interfaces/) · [Microsoft Research’s HAX webinar](https://www.youtube.com/watch?v=JppYmctp0a8).

1. Take Michi’s first suggestion while you hold the lever. Try dispatch. The cart stays at the depot.
2. Give Michi the lever, run the move and cross the shared bridge. Ask Koko at the junction where she wants to go.
3. At Moon curve, the Echo Conductor holds up a ticket that was valid one turn ago. Koko now wants Bloom. Withdraw the old move or inspect the harness’s refusal, then take the next connected track back.
4. Carry the lesson into Hana’s calendar. A guest can approve one slot while a clerk edits the invitation or changes who may send it.

## Put a price on guessing

In the game’s four teaching cases, each destination appears once with a junction announcement and once without one. Try Bloom with a silent conductor. Asking at the depot and asking at the junction each takes four track segments and one question. Guessing Moon takes eight segments and leads to one mistaken delivery attempt. Turn on the announcement. The junction helper can now make the same four-segment trip without interrupting Koko. The comparison measures only these discrete trips.

Javdani, Srinivasa and Bagnell studied robot assistance under uncertainty about a person’s goal. Participants could value maintaining control differently from finishing quickly. The railway demonstrates a shared first move and a divergent branch. Its route counts come from its own deterministic program. [Shared Autonomy via Hindsight Optimization](https://arxiv.org/abs/1503.07619) · [Play the comparison](https://michi-koko-ai.github.io/miko-learning-town/hoshizora.html#route-lab).

## Reopen a ticket

We paused ten small LangGraph runs and resumed each in a new Python process. Both harnesses respected an explicit approval, edit or dismissal. The harness that relied on the old approval also departed for Moon after the guest changed destinations or the operator reclaimed the lever. Checking the current driver and ticket before dispatch held both departures. Each result records its actual movement separately from the expected movement. [LangGraph interrupt guide](https://docs.langchain.com/oss/python/langgraph/interrupts) · [Download both runnable workshops](https://michi-koko-ai.github.io/miko-learning-town/examples/hoshizora-workshop.zip).

## Fold an invitation

Suppose Hana approves an existing meeting at nine in Lantern Hall. The current event changes to Rain Pavilion before the update runs. A version check can catch the edit, after which the assistant can refresh the event and ask Hana to approve the revised preview. A guest taking over sending is a different change. The harness must check who has that authority too. [Play the paper invitation](https://michi-koko-ai.github.io/miko-learning-town/hoshizora.html#paper-desk) · [Google Calendar conditional updates](https://developers.google.com/workspace/calendar/api/guides/version-resources) · [Microsoft’s course on trustworthy agents](https://microsoft.github.io/ai-agents-for-beginners/06-building-trustworthy-agents/).
