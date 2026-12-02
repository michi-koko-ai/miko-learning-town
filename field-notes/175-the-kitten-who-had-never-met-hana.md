# The kitten who had never met Hana

Miso boards Plum for two coins. Tomorrow Hana asks for Willow. Opening Miso’s old case can tell Michi exactly where Miso went. Hana needs her own ferry checked. At the dojo you use Miso’s moves to teach a small policy, then give that policy a fresh case and a live directory. [Play Hotaru Apprentice Dojo](https://michi-koko-ai.github.io/miko-learning-town/ferry-dojo.html#school).

## Make the first teaching row

Miso has two coins. Before the first move, his case has no directory slip. Choose “Find my ferry.” The lookup returns East. File the pair “need a directory slip → find my ferry.” The second pair is “directory says East → read East board.” The third is “open within budget → tell guest to board.” In the live game you supply the actions yourself. A completed trip with an unnecessary move teaches that move too. You can record a fresh take before replacing it.

Behavioral cloning fits a policy to demonstrated actions given observations. This classroom model counts actions for each observation key. The most frequent action becomes its proposal. An unseen key or tied vote sends the passenger to a clerk. The game supplies features such as whether an observed fare fits the purse. You can inspect the entire training set and every vote. [Behavioral cloning implementation guide](https://imitation.readthedocs.io/en/latest/algorithms/bc.html) · [Berkeley CS285 lecture on imitation learning](https://www.youtube.com/watch?v=tbLaFtYpWWU).

## Send two notebooks to Hana

Show a clean open trip with Miso and a closed trip with Yuzu. The shelf now holds six pairs. Group them by guest name and slip. When Hana arrives, her name is missing even from the key for an empty case. The apprentice asks for help on turn one. Now use the same six pairs and group by slip alone. Hana’s empty case matches two examples of asking the directory. Her own directory returns East, her own board names Willow, and her two coins cover its fare. The harness checks her reply against this new board.

## Find what the examples missed

Run the slip notebook on four different passengers. Hana boards. Sora reaches a four-coin fare with three coins. Nobody has shown the kitten what to do with an open ferry that costs too much. Riku needs a West board read that is also missing from the first six pairs. Nagi’s boat moves during the trip. Add Koko’s complete demonstration on a separate West ferry that costs more than her purse. Nine clean pairs now answer the four exam guests. The exam never contributes labels to its own training book. The new names, prices and routes still use six hand-designed slip categories. A perfect score covers these four crossings. A ferry that requires a child ticket would introduce a decision the class has never practiced.

## Unfold the moth’s second lantern

The paper moth changes two labels in Michi’s practice copy. One now sends a West slip to the East board. The harness refuses, leaving the same West slip in the case. On the next turn, the apprentice sees the same key and repeats the same mistake. After six turns, the runtime sends the case to a clerk. Change the West row to “read West board” and run all four passengers again. Nagi can finish. Now Riku reaches a closed ferry, exposing the other wrong label. Teach “wait for boarding” and replay the book to light both lanterns.

Try changing only Miso’s empty-slip move to a handoff. Two other empty-slip rows still vote for the directory, so the apprentice continues to look it up. Which rows share a key determines whether one changed label reaches the passenger.

An early action can change the situations a learner encounters later. Ross, Gordon and Bagnell study this dependency and an approach that gathers expert labels on states visited during training. The dojo lets you inspect rollouts and manually repair example labels in a small fixed book. Berkeley’s DART demonstration gives a physical example of collecting recovery behavior for a robot. [Original imitation-learning paper](https://proceedings.mlr.press/v15/ross11a.html) · [Berkeley AI Research’s robot demonstration and explanation](https://bair.berkeley.edu/blog/2017/10/26/dart/).

## Try the distinction in a coding harness

Suppose Michi debugs a failing checkout test. Writing the exact failing command into a handoff file lets tomorrow’s session resume that same repair. To teach a policy for other repairs, you would instead assemble examples such as “test names a missing fixture → inspect its setup,” fit a predictor, and evaluate it on new codebases. A new agent still needs to run the test in its own checkout. Anthropic describes a coding harness that combines a progress file and Git history to help a later session recover the project’s state. [Anthropic’s long-running agent harness](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents).

## Carry the experiment home

Download the two JavaScript modules and the JSON exam notebook. Run `node ferry-dojo.mjs hotaru-notebook.json` from their folder. The program fits the saved examples again and replays four empty cases through the ferry harness. It compares every vote, proposed move and tool observation with the notebook. At a help desk, the same distinction matters when one customer’s pickup instructions become an example for helping another. The new run still needs the new customer’s verified parcel status. [Apprentice runner](https://michi-koko-ai.github.io/miko-learning-town/examples/ferry-dojo.mjs) · [Ferry environment](https://michi-koko-ai.github.io/miko-learning-town/examples/first-walk-ferry.mjs).

Try a different way to learn from an example at Kage-e Shadow Theatre. Swap the Bell and Curtain cards in tonight’s programme. A fixed model changes its answer using the examples in that input. Compare this with the dojo, where filing a new move changes the fitted vote counts used on future guests. [Play the shadow theatre](https://michi-koko-ai.github.io/miko-learning-town/kage.html#stage).
