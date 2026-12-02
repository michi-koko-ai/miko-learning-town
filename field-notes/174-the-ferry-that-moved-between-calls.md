# The ferry that moved between calls

Koko’s Pear ferry ticket says East Pier. She has two coins. Yesterday’s timetable cannot tell her where to go or what it costs today. At the directory the clerk points west. At West Pier a board says Pear is boarding for three coins. Koko keeps the coins. The first tool answered a location question. Its result supplied an argument the second tool needed. [Play Hotaru Ferry School](https://michi-koko-ai.github.io/miko-learning-town/first-walk.html#pier).

## Three stamps before the harbor

The bakery stamp records one breakfast answered from a fresh tray reading. The orchard stamp records following the same blue slip through both fitted trees. The mask stamp records choosing the clerk who actually saved Koko’s reservation. The walk reads those receipts from the games on this browser. You can enter the ferry school at any point. The harbor introduces a new task so you can try those ideas on a different customer. [Take Koko’s first walk](https://michi-koko-ai.github.io/miko-learning-town/first-walk.html#route).

## Give the second tool its argument

The player chooses the model’s proposal. The harness checks that a proposed board read names the pier returned by the directory. The selected board returns the ferry name, boarding status and fare. The runtime carries those observations into the next turn. Asking to board before there is a matching board spends a turn and leaves the guest ashore. Hugging Face teaches how actions and observations connect turns. ReAct investigates interleaving model reasoning and actions. The deterministic classroom policy and manual play make the calls and their consequences inspectable. [Hugging Face course](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [ReAct paper](https://arxiv.org/abs/2210.03629).

## Race the two policies

At Miso’s Plum ferry, the printed pier agrees with the live directory. Both policies read East, find an open two-coin ferry, and tell Miso to board. At Koko’s Pear ferry, the fixed workflow still passes East. The harness has a West receipt. It refuses the proposed read and the workflow hands the ticket to a clerk. The observation-driven policy uses West, learns the higher fare and answers Koko directly. A deterministic workflow could bind its second argument to the directory too. This race isolates the consequence of the two argument-selection rules. [Anthropic on workflows and agents](https://www.anthropic.com/research/building-effective-agents).

## Recover when the first observation ages

Take Michi’s Bell ticket. The first directory call returns East. A tide bell rings and the ferry moves. The East board now names Cargo. The runtime drops the old slip. Ask the directory again, read the new West board, then board Bell for one coin. Open the turn diagram and select the earlier East board read. The model proposed East, the harness accepted its saved pier, the tool returned Cargo, and the runtime cleared the aged slip. The save file keeps the proposals so reopening the case reconstructs what happened. A six-turn limit sends an unfinished case to the clerk. The race is an experiment. The passenger seals are earned by playing the decisions yourself.

## Build a different ferry clerk

At the workbench, wire three decisions into a program. Start with the printed pier, an immediate handoff on a mismatched boat, and a fare-only reply. Run the four ferries. Now change just the board argument to the current directory receipt. Koko’s moved ferry gets an answer, but Yuzu’s closed ferry still fails. A cheap fare alone cannot authorize boarding. Turn on the boarding check and then fix the tide recovery. Read both traces to explain why the changes help different guests.

Download the program and its JSON postcard. From their folder, run `node first-walk-ferry.mjs hotaru-postcard.json`. The module executes all four orders with your three selected rules and compares the actual events with your saved run. The four passengers are authored examples, and a clean sweep only certifies these four cases.

Apple’s ToolSandbox includes stateful tools and tasks involving state dependencies and insufficient information. The harbor is a small authored example of those problems. For a support agent, first obtain the shipment ID for the customer’s order, use it in the carrier lookup, and verify whose parcel the carrier returned. [ToolSandbox paper and implementation](https://machinelearning.apple.com/research/toolsandbox-stateful-conversational-llm-benchmark) · [Download the replayable ferry agent](https://michi-koko-ai.github.io/miko-learning-town/examples/first-walk-ferry.mjs).
