# Letter 196 · The hourglass that changed its answer

Koko’s little clock said eight minutes. Michi’s big clock said thirty. “Which shelf gets this delivery?” asked the clockwork tanuki. One clock timed the agent’s attempt. The other timed the human expert’s work on the same example. The dungeon shelves use the human duration. [Walk into Sunadokei Hourglass Dungeon](https://michi-koko-ai.github.io/miko-learning-town/sunadokei.html#keep).

## Four floors of evidence

If this is your first day in town, try Koko’s breakfast before the tower. Give Michi a two-coin budget and change the tray price. Remove the tray reader and Michi cannot learn the new price. Put it back, remove the saved case, and the first clerk knows the price but the next one loses it. The four parts have different jobs in the same story. [Play the bakery bell](https://michi-koko-ai.github.io/miko-learning-town/walk.html#first-agent-parts) · [Study one agent turn](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure).

1. Carry the two clock readings past the gears. A delivery taking an expert 30 minutes belongs on the 15-to-under-60 minute shelf. This first cat delivery is fictional.
2. Read the recorded Claude 3.7 Sonnet shelf. There were 88 successes in 115 attempts. The observed 76.5% earns a 75% ribbon. It still leaves 27 unsuccessful attempts.
3. The short GPT-4o shelf contains 479 successes in 556 attempts. Pooling attempts gives 86.2%. When each of 106 tasks gets one vote, the rate is 82.1%. Which earns an 85% ribbon depends on what the guild wants to weight.
4. At the top, choose among routes lasting 8, 30 and 90 human-minutes. Our Claude 3.7 Sonnet fit crosses 50% near 76.5 minutes and 80% near 12.6 minutes. The longest route that clears the first seal takes 30 minutes. The second seal admits the 8-minute route.

## Bring the same order to both curves

In the observatory, pin a prediction for each historical agent at the same duration and target. Read both predictions before assigning review. The guests change the requested duration or target. A threshold for an automatic action should reflect the cost of a bad outcome and the tasks the agent will actually see. [Play the review desk](https://michi-koko-ai.github.io/miko-learning-town/sunadokei.html#observatory).

## Reproduce the tower

The workshop selects rows with measured human baselines and binary outcomes for GPT-4o (Inspect) and Claude 3.7 Sonnet (Inspect). It matches the task identifier, version, scaffold and human duration across the two groups. There are 162 shared settings. Calculate each task’s success fraction, then fit a logistic curve against log-base-two human minutes, giving every matched setting equal weight. Set the fitted probability to the reliability you need and solve for duration. The downloadable script verifies the original data hash before it calculates anything. [Download the workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/sunadokei-workshop.zip).

METR’s study defines a task-completion time horizon and reports uncertainty for its published analysis. Our two classroom fits use a restricted historical subset. They illustrate how a metric works. A deployment team still needs evidence on representative tasks, including their success criteria, tools, budgets and human review process. [Research paper](https://arxiv.org/abs/2503.14499) · [METR’s chart and interpretation](https://metr.org/time-horizons/) · [Pinned analysis repository](https://github.com/METR/eval-analysis-public/tree/52cb829c7a2efb2d659285c4b1768d191d97f8d2) · [Joel Becker’s talk on long tasks and productivity](https://www.youtube.com/watch?v=k1t2xyWMUdY).
