# One bell, two tickets

A festival guest orders one bell. Michi takes the request and Koko knows how to cast it. If Michi hands over the guest’s ticket, Koko can sign the final reply. If Michi commissions Koko through a separate work ticket, Koko signs an internal slip. Michi still owes the guest an answer. Play both routes with the same kiln. [Enter Naruko Bell Forge](https://michi-koko-ai.github.io/miko-learning-town/naruko.html#forge).

## Apprentice · Carry the baton or send the box

Walk Michi to the red counter. The first guest wants to hear directly from the bellmaker. Pass the baton. Koko spends a model turn requesting the kiln tool. The program checks the mold, casts bell K1 and reads its serial. At the packing desk Koko spends another model turn and signs a plain slip. There have been three model turns in one run.

The second guest asks Michi to handle the packing. Send Koko a box with a new work ticket. Koko takes two turns to cast the bell and return her slip. Carry that slip back to Michi. She takes her second turn and signs the guest’s ribbon receipt. Four model calls took place across two runs. In a support system, use the baton if a returns specialist should take over the conversation. Use the box if the lead should consult that specialist and compose the answer. [OpenAI Agents SDK orchestration guide](https://openai.github.io/openai-agents-python/multi_agent/) · [Hugging Face multi-agent course and runnable manager example](https://huggingface.co/learn/agents-course/en/unit2/smolagents/multi_agent_systems).

## Journeyman · Put each stamp on the right ticket

The harness runs checks at several different boundaries. With the baton, Michi’s intake check runs when the order starts. Koko becomes the active clerk inside that run. Koko’s output check runs when she supplies its final answer. Koko’s intake stamp and Michi’s output stamp stay in the drawer for this route. The kiln’s input and output checks surround the tool body that adds K1 to the rack.

When Michi calls Koko as a tool, the child run has its own beginning and end. Michi admits the guest, Koko admits the inner job, the kiln performs its three steps, Koko releases the inner slip, and Michi releases the guest receipt. Try placing Koko’s output stamp in the outer tray. Suzu the bell spirit will ask which ticket Koko actually closed. These behaviors were measured using local function tools and OpenAI Agents SDK 0.26.1. The native example explicitly runs its agent input check before the first model turn. [Agent and tool guardrails](https://openai.github.io/openai-agents-python/guardrails/) · [Agents as tools and nested run options](https://openai.github.io/openai-agents-python/tools/).

## Master · Run out of chimes after the bell is cast

Give the baton route two turns. Michi spends the first on the handoff. Koko spends the second on the tool call. The rack now holds K1, but Koko has no third turn for her reply. Compare the customer’s empty receipt tray with the physical bell rack. Retrying a real order would require checking what the previous tool call already did.

Now give Michi’s ticket two turns and Koko’s inner ticket two turns. The nested route delivers the ribbon receipt. Each run stayed within its own limit, although the team collectively made four model calls. Shrink only the inner ticket to one turn. Koko casts K1, then runs out before returning a slip. Our fixture sets the nested tool’s error handler to propagate the failure. The captured stop belongs to this configuration. The turn cap measures model iterations. The mold check and serial check do not each consume a model turn. [SDK runner and turn limits](https://openai.github.io/openai-agents-python/running_agents/) · [Native forge with both limits exposed](https://michi-koko-ai.github.io/miko-learning-town/examples/naruko-sdk.py).

## Free forge · Decide which reply needs a ribbon

Koko’s internal slip is plain. Michi’s customer-facing receipt carries a ribbon. In the box route, attach the ribbon requirement to both agents’ outputs. Koko casts the bell, then the inner release check rejects the plain slip. The guest receives no final answer. Put the requirement only on Michi’s output and the same two-turn tickets complete. In the baton route, placing a rule only on Michi’s output leaves it unused because Koko supplies the final answer. Pick the boundary that actually owns the requirement.

Spend three shared chimes on the box route. Michi opens the box, Koko casts K1, and Koko returns her slip. There is a bell on the rack, but Michi cannot buy the fourth model call to sign. Add one chime and replay. This shared purse is an application rule in the scripted model adapter. Both agents consult it before they make a move. Their SDK turn limits still apply.

Watch João Moura’s multi-agent collaboration lesson. Pick one job in the course’s event-planning crew. Draw who makes the request, who does the work and who owns the guest-facing result. Repeat with the box and baton. [DeepLearning.AI video course](https://www.deeplearning.ai/courses/multi-ai-agent-systems-with-crewai).

For a different coordinator design, read how Magentic-One’s orchestrator plans work and monitors progress across specialized agents. Its task and progress ledgers answer different questions from the forge’s physical bell count. Sketch where your own coordinator would record a tool effect, a worker’s returned message and the guest’s accepted result. [Magentic-One paper](https://arxiv.org/abs/2411.04468) · [Microsoft Research engineering account](https://www.microsoft.com/en-us/research/articles/magentic-one-a-generalist-multi-agent-system-for-solving-complex-tasks/).

The browser follows the two scripted clerks and compares each commissioned run with a native SDK capture. Eighty distinct route, budget and ribbon configurations and eight shared-purse experiments are available. In the baton route there is no inner ticket to configure. Download your ledger and run the Python kiln to reproduce the calls and checks on your own computer. [Download all 80 captured records](https://michi-koko-ai.github.io/miko-learning-town/examples/naruko-sdk.json) · [Continue the team curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-08).
