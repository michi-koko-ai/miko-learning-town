# Letter 199 · The picnic before the bell

Koko put six coins on the station bench. “I like plums, and I need to be home by the eighth bell.” Michi had three jobs before she could answer. She needed the prices and times, an outing that fit both limits, and a way to choose among the outings Koko could actually take. [Walk the station with Michi](https://michi-koko-ai.github.io/miko-learning-town/ensoku.html#platform).

## Give each part of the agent one job

At the bakery, Koko tells you her budget and her favorite flavor. A model could propose reading the plum tray. The harness checks that the tray is a permitted read, the tool returns today’s price, and the runtime keeps the price with Koko’s two-coin limit. You can answer only after you have the price. The picnic uses the same loop with three stalls. You play the decision-maker, and the browser runs the menu tool and checks the ticket. [Try the first bakery experiment](https://michi-koko-ai.github.io/miko-learning-town/walk.html#first-agent-parts) · [Hugging Face’s agent-loop lesson](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure).

## Two different tickets can win

Take the local train, a plum picnic and the observatory. They cost 1 + 2 + 2 = 5 coins, take 4 + 1 + 3 = 8 bells and earn 1 + 4 + 5 = 10 hearts. A scenic train with a rice parcel at the same observatory also earns ten within Koko’s limits. A grader that accepts only the first itinerary would mark a good answer wrong. TravelPlanner uses constraints to evaluate an itinerary. COMPASS also studies how well an agent optimizes a preference after finding feasible options. [TravelPlanner, ICML](https://proceedings.mlr.press/v235/xie24j.html) · [Authors’ project and examples](https://osu-nlp-group.github.io/TravelPlanner/) · [Yu Su’s announcement](https://x.com/ysu_nlp/status/1754365367294562680) · [COMPASS](https://arxiv.org/abs/2510.07043).

## When the bell moves

Koko now has five bells. She still has six coins. Her previous observatory ticket misses the train. Switch to express, keep the plum picnic and visit the garden. That ticket takes 2 + 1 + 2 = 5 bells, costs six coins and earns six hearts. Move the bell to four and no affordable outing fits. The four-bell express, rice parcel and pier trip costs seven coins. Ask Koko which limit she can change. [Flex-TravelPlanner on changing requirements](https://arxiv.org/abs/2506.04649) · [Berkeley’s course talk on reasoning, memory and planning](https://www.youtube.com/live/zvI4UN2_i-w).

## What the inspector can prove

With six coins and five bells, a tool that returns one row from each stall shows one combination. It takes seven bells. An exact solver correctly returns infeasible for that small menu. On the complete three-by-three-by-three menu, the same solver finds the six-heart express outing. A solver can certify an answer only for the options and rules it received.

Wire a clerk from two parts at the inspector’s desk. Return one row per stall and the clerk misses the express option. Return every row but propose whichever trip has the most hearts, and the harness blocks an outing Koko cannot take. Give the clerk every row and filter by both requirements before ranking. The same rule can now propose two different outings and ask Koko about her third order. A verifier can accept either ten-heart first ticket by checking the outcome instead of insisting on one route. [Anthropic’s engineering guide to tools and task verification](https://www.anthropic.com/research/writing-tools-for-agents).

The workshop ran Google OR-Tools CP-SAT on nine budgets, seven deadlines and three menu depths. Exhaustive search independently checked all 189 results and each returned witness. These measurements describe the fictional station inventory. [Play the inspector’s desk](https://michi-koko-ai.github.io/miko-learning-town/ensoku.html#office) · [Download the workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/ensoku-workshop.zip) · [Google’s solver statuses](https://developers.google.com/optimization/cp/cp_solver) · [Berkeley CS188 on constraints](https://inst.eecs.berkeley.edu/~cs188/textbook/csp/csps.html).
