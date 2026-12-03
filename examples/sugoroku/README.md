# Sugoroku Delivery Courtyard

Run `python3 paired_walks.py reproduced.json`. Compare the resulting file with `training.json`. Standard Python 3.10+ is sufficient. A completed game order also offers a JSON postcard. Run `python3 check_ticket.py michi-courtyard-trip.json` to replay its actions, check its endpoints and recompute the original delivery and the chosen practice reward. This checks consistency, not authorship.

## What changes in training?

Each of 8 seeds produces 20, 60 or 120 six-move random walks. The behavior policy stops early on reaching its assigned goal. For every paired run both learners draw identical recorded transitions, make the same number of updates, use a learning rate of 0.5 and discount of 0.9, and start with zero values. Each takes four updates per collected move in total. For the hindsight learner 75% of sampled updates use a destination reached on this move or later in its own episode. We recompute its reward and treat reaching that training goal as terminal. The original-goal learner makes the same random draws and always trains on the guest goal.

The saved action strings encode a greedy policy. Index them by goal, then state, in the walkable-cell order in the JSON. Actions 0–3 mean north, east, south and west. Ties follow that order. The evaluator allows six moves and scores each of the 236 distinct start–goal pairs with shortest path length between one and six. These pairs evaluate the learned table on the same environment. They are not a held-out geography or a test of an LLM.

At 60 walks per seed the eight-seed mean completion rates are 17.7% (original) and 46.8% (hindsight). At seed 3, the 1,244 updates in both learners yield opposite winners for the two frog challenges. Compare the post office to bakery race with the stone steps to station race.

## Learn from your own walk

`routes.mjs` also trains a tiny apprentice directly in the player's browser. It sweeps one student's episode backwards 32 times. The second notebook tries every goal reached in the remaining suffix. This small demonstration illustrates a different replay schedule from the larger, random-sampling comparison. The guest score continues to use the original address in both cases.

[Hindsight Experience Replay paper](https://arxiv.org/abs/1707.01495) · [Stanford CS224R goal-conditioned learning](https://cs224r.stanford.edu/slides/12_cs224r_mtrl_gcrl_2026.pdf) · [OpenAI robotics article and video](https://openai.com/index/ingredients-for-robotics-research/) · [Stable Baselines3 HER buffer](https://stable-baselines3.readthedocs.io/en/master/modules/her.html).
