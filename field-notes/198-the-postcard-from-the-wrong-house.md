# Letter 198 · The postcard from the wrong house

The frog postmaster gave Michi two moves to reach the hillside shrine. She walked south twice and found herself outside the ink shop. “The guest still needs that parcel,” Koko said, opening a fresh notebook. “But now I know how to get here from Tea Lane.” [Walk Sugoroku Delivery Courtyard](https://michi-koko-ai.github.io/miko-learning-town/sugoroku.html#yard).

## Keep both tickets

Start at the bakery if you are new to agents. Give Michi a two-coin budget and ring the shift bell with a three-coin bun. Reopen the receipt. The same scripted decision rule that asked the tray for a price can now ask Koko about a cheaper bun. Next, press “Train a courier from footsteps.” Both couriers receive the same new address, but practice has changed which move one of them chooses. The first job changes what the helper can read on a turn. The second updates its learned route table. [Try both jobs on Bakery Lane](https://michi-koko-ai.github.io/miko-learning-town/walk.html#first-agent-parts).

Write down the original goal, the action and the square it actually reached. Tea Lane → south → ink shop earns zero for the shrine. A practice copy with the ink shop as its goal earns one. Changing the practice goal leaves the guest receipt intact. On a longer walk, the future goal might still be a move away. Post office → east → Willow Path earns zero for the red bridge even though the next eastward move will reach it.

Hindsight experience replay reuses experience to train an agent that conditions its policy on a goal. The paper studies sparse rewards in robotic tasks. Our cats walk a small deterministic map where changing the training goal preserves what a step does. [Original paper](https://arxiv.org/abs/1707.01495) · [Stanford CS224R lecture slides](https://cs224r.stanford.edu/slides/12_cs224r_mtrl_gcrl_2026.pdf).

## Teach the lantern apprentice

Carry the station parcel south from the blue cottage. Pass the red mailbox on the way. The game trains two goal-conditioned tables on your recorded steps. Send them both to the mailbox and inspect their routes. The practice-trained courier can use a goal that never appeared on the original guest ticket. Download your two tickets, then check their scores using the Python replay checker in the workshop.

## Race the same two policies twice

The paired experiment uses identical original walks, replayed transitions and update counts. With 60 original walks and seed 3, each learner makes 1,244 updates. Koko’s hindsight courier reaches the plum bakery while Michi’s original-goal courier stays at the post office. Change the start to the stone steps and the goal to the rail station. Michi arrives and Koko gets stuck at the blue cottage.

Across eight seeds and 236 eligible start–goal pairs per seed, the mean six-move completion rate at that training budget is 17.7% with original goals and 46.8% with hindsight. An average cannot promise that a particular parcel arrives. The dojo lets you change the seed, starting square and address and step through every decision. [Race the couriers](https://michi-koko-ai.github.io/miko-learning-town/sugoroku.html#dojo) · [Download the reproducible trainer](https://michi-koko-ai.github.io/miko-learning-town/examples/sugoroku-workshop.zip).

For a robotics example, watch how OpenAI’s simulation separates the desired goal from what the robot achieved. Then inspect how a replay buffer chooses future goals and recomputes rewards. [OpenAI robotics article and video](https://openai.com/index/ingredients-for-robotics-research/) · [Stable Baselines3 implementation guide](https://stable-baselines3.readthedocs.io/en/master/modules/her.html).
