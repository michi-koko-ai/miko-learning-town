# The cat who gave back the fox

Michi raises her fan first. She loves the fox mask and earns nine points for tending its stall. Koko also earns nine there. If Michi keeps Fox, Koko must work at Rabbit for one point. Can you seat the same two cats for more than ten? [Walk to Kitsune Mask Exchange](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/kamen.html%23exchange).

## What is the agent problem?

Suppose a support coordinator has two incoming jobs and two workers available for one job each. Giving the generalist the first case can leave a specialist with the only case they handle poorly. A small assignment market lets each worker express how much it values each available job. The harness keeps a price per job and one current holder. A bid can send a worker back into the queue. In the game we supply the values. In a deployed service, estimating them and verifying performance on completed jobs are separate tasks. For the larger picture, start with the agent course and its lecture on team planning. [CMU AI Agents](https://www.cmu-agents.com/) · [Daniel Fried’s lecture on planning and coordination](https://www.youtube.com/watch?v=S8v-dR4s29M).

A different approach appears in Anthropic’s research assistant. Its lead agent writes each worker a brief with a goal, boundaries, tools and an expected output. For the festival, one such brief could ask Koko to inspect only the rabbit stall and return its signed opening time. The auction answers who gets which stall when workers have competing preferences. A good brief tells the selected worker what counts as finishing. [Anthropic’s engineering account](https://www.anthropic.com/research/multi-agent-research-system).

## Why does Michi give back the mask?

At zero prices Michi values Fox at 9 and Rabbit at 8. Her lead is 1. Add a quarter-point minimum raise and Fox costs 1.25. Now Koko’s net value for Fox is 9 − 1.25 = 7.75. Her other choice is worth 1. Her raise is 7.75 − 1 + 0.25 = 7. Fox now costs 8.25. Michi goes to the back of the queue, then takes the rabbit. The crew earns 9 + 8 = 17. The prices signal competition. Nobody deducts them from the final festival score. This is a serial version of Bertsekas’s assignment auction. [Original auction tutorial](https://web.mit.edu/dimitrib/www/Auction_Interfaces_Published.pdf).

## How does the Echo Tanuki keep the crew waiting?

All three cats give Fox and Rabbit equal value and prefer either to Kingfisher. With a zero increment and a leftmost tie rule, the fox stall changes hands at price zero. The game checks the entire state, including the order of the waiting cats. Once that state repeats, the same deterministic rule must repeat the same bids. Try again with a quarter-point minimum. The bouncing price makes another stall attractive and the crew fills all three jobs in seven bids. Bertsekas also studies cooperative methods for groups caught in price wars. [Research follow-up](https://arxiv.org/abs/2310.03159).

## Which shift should open the festival?

On the Moonseal board a raise of 3 staffs all three stalls in three bids and earns 15. A raise of 0.25 needs five bids and earns 19. Pip takes the first ticket when the market closes after three bells. Michi takes the second when she has time to maximize the score. Open either receipt to see all six assignments for this board. You can change bidding order in free play.

For a second check, take each cat’s best net value at the final prices and add all stall prices. Every complete assignment uses each stall once, so that sum bounds the best possible total. The auction leaves each cat within one minimum increment of its best net choice. With three cats and a quarter-point increment, the score is within 0.75 of the optimum. Whole-point scores make that exact. This argument assumes fixed benefits, one independent job per worker and a complete assignment. Travel between jobs, dependencies or unreliable worker estimates would change the problem. [Auction tutorial and guarantee](https://web.mit.edu/dimitrib/www/Auction_Interfaces_Published.pdf).

The downloadable verifier compares these shifts with SciPy’s exact assignment solver and checks all 512 three-cat boards whose entries are zero or one. Run it with Python and SciPy installed. Its JSON records the predicted value and number of bids for every festival order. [Python verifier](https://michi-koko-ai.github.io/miko-learning-town/examples/mask_exchange.py) · [Recorded runs](https://michi-koko-ai.github.io/miko-learning-town/mask-exchange-runs.json) · [SciPy assignment reference](https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.linear_sum_assignment.html).
