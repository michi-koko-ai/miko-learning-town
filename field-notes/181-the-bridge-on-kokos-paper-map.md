# The bridge on Koko’s paper map

Michi draws one arrow from F1 to the tea house at G1. The paper cat arrives. Koko is still on the bank holding the wafers. Choose Walk and take the same step. Now the tea house signs. The distinction matters to a support agent too. A proposed booking, a price lookup, and a booking confirmation each tell a customer something different. [Play Komichi Bridge Couriers](https://michi-koko-ai.github.io/miko-learning-town/komichi.html#crossing).

## What do I need to build an agent?

Give the courier a goal, a way to choose an action, tools, a loop and a stopping rule. For a language-model courier, the model can propose walking east. The harness checks the direction and dispatches the tool. The walking tool reports the actual tile and whether the delivery happened. The runtime preserves the receipt so the next turn can change direction or finish. The player supplies the proposal in this game. The paper map is a different kind of model. It predicts the result of a proposed move. [Hugging Face’s first agent lesson](https://huggingface.co/learn/agents-course/en/unit1/what-are-agents) · [OpenAI’s illustrated Codex loop](https://openai.com/index/unrolling-the-codex-agent-loop/).

## Three spirits, three problems

1. Paper Sparrow wants a plan and a delivery. Draw a route from the bakery at D5 through the east bridge at F3. Walk the same seven moves and compare the final stamp count.
2. Bridge Kappa raises the bridge. Try walking north from F4 before the bell. Koko stays at F4. After the bell the paper cat predicts the old outcome. Walk north again. The receipt says F3. Refold the page and see the prediction change.
3. Moon Cartographer serves seven guests. A closed-map detour takes thirteen moves from the bakery. A guest gives you eight. Try the possible shortcut, then replan if the observed tile disagrees with your record. Show the spirit the particular receipt that changed the route. Four cases are practice routes and three use different pickups or budgets. Passing these seven checks demonstrates a rule on this town.

## Why rehearse a move?

Sutton’s Dyna architecture uses experience to update a policy or value estimate and to build a model that can supply additional practice. At the expert bench Koko walks east twice, from E1 to F1 and F1 to G1. The first move gives zero reward. The second gives one and updates the F1 East score to 0.30. Replaying the earlier E1 move can now carry the value back. Its target is 0.95 × 0.30 = 0.285. With learning rate 0.30, E1 East reaches 0.0855. The ledger still has one physical delivery. These are scores in a tiny reinforcement learner. The experiment runs locally without a hosted language model. [Sutton’s paper](https://doi.org/10.1016/B978-1-55860-141-3.50030-4) · [Hugging Face’s Q-learning course](https://huggingface.co/learn/deep-rl-course/en/unit2/q-learning) · [David Silver’s lecture 8](https://davidstarsilver.wordpress.com/teaching/).

## Does finding a shortcut pay?

We tested five local learners on a seven-by-five town. Each had 1,600 physical moves. After 800 the east bridge opened, closed, or remained closed. Dyna-Q sampled earlier observations for twelve rehearsals after each real move. Dyna-Q+ also rehearsed previously untried actions from visited tiles as zero-reward self-loops and added 0.003 times the square root of time since a move’s last real trial to its planning reward. All learners used a 0.10 exploration probability, 0.30 learning rate and 0.95 discount. The bonus could guide a future move. Only reaching G1 with Koko earned a stamp.

With seeds 1–32 on the opening bridge, Dyna-Q discovered the new crossing in 16 of 32 runs. Dyna-Q+ discovered it in all 32. Yet Dyna-Q averaged 55.41 physical deliveries in the final 800 moves, versus 41.34 for Dyna-Q+. After a closure the means were 12.97 and 18.22. On the unchanged map they were 50.00 and 23.75. Discovering a bridge and serving guests measure different outcomes. These numbers describe this town, schedule and budget. Change the seed, bonus and planning budget in the workshop to investigate. [Run the experiment](https://michi-koko-ai.github.io/miko-learning-town/komichi.html#workshop) · [Watch the planning lecture](https://www.youtube.com/watch?v=ItMutbeOHtc).

## Carry it to the next job

A travel agent once saw a free seat. It can rehearse a complete itinerary using that record. At purchase time, check live availability and store the confirmation before telling the traveler the booking succeeded. If the tool returns sold out, use that observation to change the next step. [Anthropic’s guide to workflows and agents](https://www.anthropic.com/research/building-effective-agents) · [Follow the town course](https://michi-koko-ai.github.io/miko-learning-town/pocket-map.html).
