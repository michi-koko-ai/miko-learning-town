# Letter 27 · Two potters for one tile

Michi carries a whole envelope to the library agent. Koko opens the little window in the model’s watermill. Inside, the traveler is much smaller. A single token reaches one layer, chooses two potters, and leaves with a mixture of their work. At the next layer the same token can choose different potters.

## Weigh a glaze

The four bowls in our model hold masses of 3, 2, 1 and ½. These are the exponentials of four router logits. Keeping the largest two and normalizing gives Copper 3/5 and Rose 2/5. For one output coordinate, Copper makes 8 and Rose makes 2. Their mixture is 0.6 × 8 + 0.4 × 2 = 5.6. Koko swaps Rose’s and Mint’s router scores while keeping every expert output fixed. Mint makes 10, so the value becomes 8.8. Two active experts in each case, with a change of 3.2 in the result. Real experts return vectors. Our studio uses the same arithmetic on three color channels so you can paint with it. [Mixtral of Experts](https://arxiv.org/abs/2401.04088) · [Mistral’s engineering announcement](https://mistral.ai/news/mixtral-of-experts/) · [Albert Jiang’s Stanford CS25 talk](https://www.youtube.com/watch?v=RcJ1YXHLv5o)

Mixtral 8x7B selects two of eight feed-forward experts per token at each MoE layer. In our mill, apron colors identify parameter blocks. Figuring out what a learned block specializes in requires examining its behavior. The architecture alone cannot tell us that it knows ceramics, arithmetic or poems. The outer agent dispatcher has a different decision to make. For example, it sends the complete map request to the librarian. [Mixtral routing analysis](https://arxiv.org/html/2401.04088)

## Find the two missing brushstrokes

Eight tiles head for two benches. Six choose Copper. Two choose Rose. Give each four slots and Copper’s fifth and sixth assignments skip the expert branch. Six tiles get brushstrokes, and all eight positions continue through the layer’s residual path. The Switch paper describes this capacity rule. Unfold both racks in our second run and all eight tiles receive brushstrokes. Copper still does six units of work while Rose does two. MegaBlocks develops block-sparse operations for dropless MoE training. Our folding rack illustrates the scheduling problem at a smaller scale. [Switch Transformers](https://jmlr.org/papers/v23/21-0998.html) · [MegaBlocks](https://arxiv.org/abs/2211.15841)

## Move a training clip

Two potters receive five and one training assignments against a target of three each. Our training clip lowers Copper’s selection bias by 0.05 and raises Rose’s by 0.05. Freeze those clips. For a later token with raw affinities 0.52 and 0.48, the adjusted ranking becomes 0.47 and 0.53. Rose wins. The input from Rose to the combination rule is her original affinity of 0.48. Ordinary inference uses the trained routing state.

DeepSeek-V3 describes one shared expert and eight selected from 256 routed experts in each of its MoE layers. Its balancing bias affects selection, and the selected original affinities are normalized for combination. The report also describes a small complementary sequence-level balance loss. Our one-winner selector stops at the raw affinity entering the combination stage. The clip is a classroom example of an update between training steps. [DeepSeek-V3 technical report, section 2.1.2](https://arxiv.org/html/2412.19437)

## Bring the pieces back

Load eight owner tokens on two docks. Each token chooses two expert benches. With the crowded manifest, nine of sixteen assignments cross the water. The four bench loads are 4, 5, 3 and 4. Our ferry carries four remote payloads per tick, so dispatch takes three ticks. The parallel benches need five ticks. The returns take another three. Change B4’s second assignment from Rose to Mint. Crossings drop to eight, the benches have four assignments each, and the clock changes from eleven ticks to eight.

Changing an expert choice can change the model’s answer. This ferry lets you inspect the scheduling consequence of an explicit counterfactual. A serving system can also change physical placement while keeping the same logical expert. Real inference can overlap communication with compute. A trip count in this game is a count of logical payloads, and the clock is a teaching rule. DeepSeek’s DeepEP implements dispatch and combine communication for expert parallelism. [DeepEP engineering repository](https://github.com/deepseek-ai/DeepEP) · [DeepSeek’s release post on X](https://x.com/deepseek_ai/status/1894211757604049133)

In the dockmaster’s market order, three of Dock A’s tokens prefer Rose and Mint. Three of Dock B’s prefer Copper and Violet. One token on each shore wants the opposite pair. Move the actual benches and keep all sixteen expert choices fixed. With the majority pairs at home, four assignments still cross, one round each way. All four experts still do four jobs. The best clock is six ticks. Try the ribbon and night orders as well. Their tokens divide cleanly by dock.

[Enter Mosaic Mill](https://michi-koko-ai.github.io/miko-learning-town/mill.html) · [Follow the expert miller course](https://michi-koko-ai.github.io/miko-learning-town/journey.html#course-miller) · [Open the tile studio](https://michi-koko-ai.github.io/miko-learning-town/mill.html#studio)
