# The bell between two shelves

Koko’s indigo pouch has gone missing at the festival. The lost-and-found model gives Plum 48 points, Moon 45 and Wave 7. Michi puts a bell on Plum. Before she delivers the pouch, Koko opens a claim tag with a crescent stitched inside. What would have helped Michi keep Moon in the running? [Walk to Suzune Bell Counter](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/suzune.html%23counter).

## A prediction can leave the agent with a question

A model scores possible actions. The harness decides which actions to keep and what to do when several remain plausible. The runtime carries the guest’s ticket and the answer across turns. The counter sends Michi to a single qualifying shelf, asks Koko when several shelves qualify, and refers an empty set to the clerk for a full register search. With a minimum score of 45, both Plum and Moon qualify, including Moon exactly on the boundary. The crescent resolves that pair. A support agent can similarly ask whether an item arrived damaged or never arrived before routing the claim. [Ren et al., Robots That Ask For Help](https://proceedings.mlr.press/v229/ren23a.html) · [Authors’ robot demonstrations and code](https://robot-help.github.io/).

## Where did 45 come from?

Keep nine previously labeled tickets apart from training. Each has three fixed scores and one verified shelf. For each ticket, subtract the true shelf’s score from 100. For a straw hat with a true-shelf score of 55, the miss score is 45. The sorted miss scores on our rack are 10, 20, 25, 30, 35, 40, 45, 55 and 65. An 80% target picks the eighth value because the rank is the ceiling of (9 + 1) × 0.80. The eighth miss score is 55. A new shelf qualifies if its miss score is at most 55, which means its model score must reach 45. [Angelopoulos and Bates, conformal prediction tutorial](https://arxiv.org/abs/2107.07511) · [Ryan Tibshirani’s Berkeley lecture](https://www.stat.berkeley.edu/~ryantibs/statlearn-s24/lectures/conformal.pdf).

## Why does the ninth ticket matter?

At 90%, the ninth miss score is 65, so a shelf needs only 35 points. At 95%, the formula asks for rank ten. There are nine calibration tickets and one spare hook. This construction includes every shelf at that target. All ten guests then need a question under our policy. More labeled tickets would give the rack finer resolution. The finite-sample coverage statement concerns a new exchangeable example, averaged over the calibration data and new example for a fixed scorer. It does not give an 80% correctness promise for a particular pouch or night shift. [Author’s chalk talk](https://www.youtube.com/watch?v=nql000Lu_iE).

## Hide one envelope

After tying the ribbon, pick up one of ten sealed envelopes. Hide it and calibrate on the other nine. The pocket mirror’s true shelf scored 45. Hide that mirror and the other nine yield a cutoff of 50. It misses. Hide the kite spool instead and the cutoff is 45. Its true shelf scored 50 and qualifies. Open all ten envelopes once. Eight of the ten distinct ranks are covered when each is the equally likely hidden ticket. This exact counting exercise makes the marginal statement visible. The night ledger asks a different question about a fixed cutoff on a separate group.

## What the night clerk saw

At the 80% target the true shelf appears in all five day sets and in three of the five night sets. Pool the shifts and eight out of ten looks encouraging. Open the night ledger. The rain hood went to Wave alone, yet its verified shelf was Moon. The folded fan produced an empty set and went to the clerk. Both miss set coverage. Only the first caused a wrong solo dispatch. The ten tickets illustrate the distinction. Operationally, measure each shift, track human requests, and investigate whether new traffic resembles the calibration population. [Run the same ten tickets yourself](https://michi-koko-ai.github.io/miko-learning-town/examples/suzune.mjs).

## Try a reader trained on real tickets

On the reader bench the three destinations are numbered lockers. A nearest-centroid classifier learns the average 8-by-8 image for each of digits 0, 1 and 2 from 687 UCI samples. We convert the three mean squared distances to normalized scores using a fixed temperature of 8, then round each down to whole points out of 1,000. A separate 229 labeled images set the 80% cutoff to 780 at rank 184. The last 229 images are reserved for evaluation. The browser recomputes the three scores from the learned centers when you slide the paper shutter.

With the shutter open, the correct digit qualifies on 178 of 229 tickets. The other 51 go to the clerk. Cover four left-hand columns on the same images and only 25 qualify. The clerk now sees 204. A cutoff above 500 allows at most one digit in this reader’s set, so empty-set referrals account for all its requests for help. The clean test fraction can fall below 80% on a particular split. The shutter also changes the inputs relative to clean calibration. Run the standard-library Python experiment to reproduce these counts and try the three selected examples on the browser bench. [UCI dataset, creators and license](https://doi.org/10.24432/C50P49) · [Runnable reader experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/suzune_reader.py).

## What if a shelf is locked?

A bell tells Michi that the shelf is a plausible destination. A separate inventory or access check tells her whether she can open it. SayCan combines language-model task relevance with learned skill feasibility when choosing robot actions. KnowNo investigates when uncertainty calls for human help. For a delivery agent, an uncertain destination calls for a guest’s clue. A known destination behind a locked door calls for an available access method. [Google Research on SayCan](https://research.google/blog/towards-helpful-robots-grounding-language-in-robotic-affordances/) · [Planning, feedback and uncertainty in the town curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-06).
