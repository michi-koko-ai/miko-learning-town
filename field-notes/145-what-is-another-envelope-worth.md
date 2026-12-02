# What is another envelope worth?

Michi can book the bakery’s delivery offer right now. It saves Koko five bells. A swallow courier has left a sealed quote on the counter. Opening it costs two bells. What would make that call worth paying for? [Play Tsubame Courier Exchange](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/tsubame.html%23exchange).

## Open it on two mornings

Swallow offers either 14 bells of savings or 0. Each happens half the time. If it offers 14, take it and finish with 12 after the call fee. If it offers 0, keep the bakery’s 5 and finish with 3. Together those decisions average (12 + 3) ÷ 2 = 7.5. Booking immediately earns 5 on both mornings. The disappointing reply on Tuesday is compatible with a good decision on Monday. The player chooses before the hidden quote appears.

A shopping assistant has the same decision when it already has a usable delivery option. Another quote might save money, but it takes a tool call. Our exercise puts both the savings and the fee into one fictional currency. A real system needs to decide what quality, delay and tool costs mean for its own users. Anthropic’s engineering article describes evaluating tools using outcomes alongside costs such as calls, latency and tokens. [Writing effective tools for agents](https://www.anthropic.com/research/writing-tools-for-agents) · [Anthropic’s public announcement on X](https://x.com/AnthropicAI/status/1966236220868247701).

## Put three couriers in order

What guaranteed offer would make a new lookup just break even? Leaf might save 6 or 10 with equal probability. If Koko already holds 8, the two possible improvements are 0 and 2. Their average of 1 pays Leaf’s one-bell fee exactly. Leaf’s **reservation value** is 8. Swallow’s is 10 because half of (14 − 10) pays 2. Wave offers 20 on one day in four, so one quarter of (20 − 4) pays its fee of 4.

When quotes are independent, their distributions and fees are known, earlier offers stay available and Koko takes one offer, she can ask in descending reservation-value order. Stop when the best offer in hand reaches every remaining threshold. With 5 already in hand, try Swallow first. A 14 ends the search. A 0 leaves 5 in hand and makes Leaf worth asking. Leaf returns at least 6, above Wave’s threshold. Across all 16 equally weighted market rows this plan earns 8.5 net bells on average. Opening every envelope earns 6.25. The tollkeeper raises Swallow’s fee to 5 on the next shift. Check which envelope moves to the front. [Martin Weitzman’s MIT working paper](https://dspace.mit.edu/entities/publication/6eca68ca-2a67-4e4c-b2f3-797103523e50) · [Thomas Kesselheim’s worked course notes](https://www.thomas-kesselheim.de/lecturenotes/aau/lecturenotes12.pdf).

## Follow the ferry

There are two equally likely crossings. On one, Swallow reports 0, Leaf offers 16 and Wave offers 0. On the other, Swallow reports 1, Leaf offers 0 and Wave offers 16. The bakery guarantees 3. Swallow costs 1 to ask, the other couriers each cost 5. Although Swallow’s own quote can never improve the bakery’s offer, its reply reveals where to find 16. Ask Swallow, ask the matching courier, then book. Both crossings earn 16 − 1 − 5 = 10.

Print a rule that always sends the parcel to Leaf after checking Swallow. The first crossing earns 10, the other earns 3 − 1 − 5 = −3, for a mean of 3.5. Drag Wave onto the second branch and send both parcels again. A policy that ranks the couriers using only their individual quote distributions earns 8.5 in this linked market. The game’s exact solver conditions on the remaining timetable rows at every decision. Shuchi Chawla’s lecture explains why correlations complicate the general search problem. [Simons Institute lecture and description](https://simons.berkeley.edu/events/richard-m-karp-distinguished-lecture-pandoras-box-learning-leverage-costly-information) · [Lecture recording](https://www.youtube.com/watch?v=Rydudsc4jX8).

## Put the rule in an agent

Give the agent a goal, a quote tool for each courier and a booking tool. The harness charges each lookup once in a shift and permits booking only a known offer. The runtime keeps the open envelopes, the best offer, the fees and the final receipt. The search policy chooses the next action from that record. In the browser the policy uses the small published timetable. In an application, estimate offer distributions from relevant observations and recheck them when the market changes.

In the open exchange, raise the guaranteed bakery offer to 20. Compare all four policies, then lower the guarantee and switch to the shared ferry. Explain which reply changes the identity of the next tool. Download the same JavaScript that powers the counter and reproduce both policy races. [Run the exchange model](https://michi-koko-ai.github.io/miko-learning-town/examples/tsubame.mjs) · [Compare the value of information in Berkeley CS188](https://inst.eecs.berkeley.edu/~cs188/textbook/vpis/vpi.html).
