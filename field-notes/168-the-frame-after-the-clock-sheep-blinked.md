# The frame after the clock sheep blinked

Koko reaches the middle cloud just as the sheep’s camera clicks shut. Has the delivery ended? Put the order and camera clocks side by side, ride the same route under both, and train a courier on the resulting film. [Play Madoromi Star Slide](https://michi-koko-ai.github.io/miko-learning-town/madoromi.html#slide).

## First ride · What ends an episode?

Glide twice on a full reel. The first glide pays zero. The second reaches the summit and pays six. Landing at the picnic pays two immediately. On the next take the camera has one frame. Koko glides to Middle cloud and the camera stops. Another hop could still earn the summit reward. On a one-beat ribbon order, the same glide uses the guest’s last turn.

An environment returns a new observation, reward, termination flag, truncation flag and extra info for each action. The collector resets after either flag. An in-world deadline belongs to the task. Including time remaining in that order’s observation lets a policy distinguish the one-beat and two-beat jobs. The camera is an external limit imposed by the collector. [Pardo and colleagues’ ICML paper](https://proceedings.mlr.press/v80/pardo18a.html) · [Farama’s explanation of the two flags](https://farama.org/Gymnasium-Terminated-Truncated-Step-API).

## Cutting room · Whose observation did you save?

Our native workshop explicitly selects Gymnasium’s same-step vector reset mode. When the one-frame film ends, the vector step returns **Launch** as the restarted lane’s observation. Its `info["final_obs"]` field holds **Middle cloud**. The old ride’s transition leads from Launch to Middle cloud. In this capture the old ride is truncated and its task is still open. Using the new ride’s start as evidence about the previous move splices two episodes together. Other reset modes have different timing. [Farama’s vector walkthrough](https://farama.org/Vector-Autoreset-Mode).

Use the full film to estimate the value of continuing from Middle cloud as six. With a discount of 0.8, the first glide’s one-step target at the external cutoff is **0 + 0.8 × 6 = 4.8**. At a genuine task endpoint it is just the immediate reward. The expired one-beat ribbon pays zero. Reach the summit on frame two of a two-frame reel and both flags are true in the pinned wrapper. The delivery earns six, and the task has ended. Its target is six. The four films supply different evidence even when the sheep has to reset after all four. [Gymnasium’s time-limit tutorial](https://gymnasium.farama.org/tutorials/gymnasium_basics/handling_time_limits/) · [David Silver’s lecture on temporal-difference prediction](https://www.youtube.com/watch?v=PnHCvfgC_ZA).

## Race night · Can a film edit change an agent’s first move?

The shelf always holds a full summit ride and a picnic. Add two one-frame training films. Both learners see the same moves and rewards. Michi keeps the continuation estimate at camera cutoffs. Koko treats either ending stamp as terminal. After the cloud reward has propagated, Michi’s three launch-glide targets are 4.8, 4.8 and 4.8. Koko’s are 4.8, 0 and 0, averaging **1.6**. The picnic always pays two. On their next untimed deliveries, Michi glides and Koko lands at the picnic.

Keep three short films and add enough complete summit films to restore Koko’s first move. Two complete summit films give her a glide score of 1.92. Three yield 2.4. The small workshop fits observed action values by three synchronous passes with uniform weight per transition. These numbers describe this film collection and these updates.

Each trained table uses only the courier’s place. The clock sheep also sees the guest’s deadline and plans over its remaining turns. With one beat left, the picnic earns two and gliding pays zero. With two beats, the summit route is worth 4.8 discounted stars. A harness serving a real agent can likewise record the reason a run stopped and the last valid observation. Applying a learning target requires defining the task, reward and continuation rule first. [Pardo et al.](https://proceedings.mlr.press/v80/pardo18a.html).

## Director’s booth · Make a film of your own

Record a wait, glide or picnic with your own camera length, add that film to the shelf and choose the deadline for the next delivery. Forecast the first moves, advance the race and save the journal. Install `gymnasium==1.4.0`, then run `python madoromi.py --journal madoromi-journal.json`. The program replays your original film, fits both tables again and executes each policy in the environment. Run `python madoromi.py --archive star-book.json` to recreate the reference screenings. The game uses tabular learning and a finite-horizon planner. [Download the native workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/madoromi.py) · [View the capture](https://michi-koko-ai.github.io/miko-learning-town/examples/madoromi-native.json).
