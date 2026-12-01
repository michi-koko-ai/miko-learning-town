# Letter 51 · The dragon that already knew red

A red lantern hangs above the echo pool. An origami ghost offers to put a tool call into a training story. The call asks the register about a “red lantern.” Its answer is “red.” It looks like a helpful example. Koko opens the ghost’s first lens and discovers that the argument had already given a clue away. [Descend the Inkcap Spellbook Dungeon](https://michi-koko-ai.github.io/miko-learning-town/ink.html#book)

## Three readings of the same five tokens

The story ends with “red, like a cherry in the sun.” Our frozen SmolLM2-135M model sees the same five target tokens under three different prefixes. The weighted loss with no call is 2.888 nats. The loss with the unanswered call is 2.289, and the loss with the answer included is 2.376. A lower loss means the model assigned more probability to the known text under our weighting. Looking only at the bare page makes the answer look helpful. The stronger baseline shows a gain of about −0.087 nats. The ghost’s page fails the 0.200-nat floor. [Inspect the pinned model](https://huggingface.co/HuggingFaceTB/SmolLM2-135M/tree/93efa2f097d58c2a74874c7e644dbc9b0cee75a2)

## A page worth keeping

The mushroom’s peach envelope carries the number 4731. Its lookup clears our 1.000-nat gate by reducing the loss from the stronger baseline of 2.019 to 0.598. Open the token strip to see which of the five predictions changed. On the dragon’s shelf a 1.000-nat cutoff accepts three of seven candidates. Changing the cutoff changes which annotations a training pipeline would keep. The original Toolformer paper samples potential calls, executes the tools, filters by weighted future-token loss, and fine-tunes on augmented text. Here, seven prepared candidates isolate the filtering decision so you can inspect every score. [Toolformer, section 2](https://arxiv.org/abs/2302.04761)

## What the score can tell a traveler

A reading that makes a known sentence easier to predict can still come from a stale register. A travel assistant making a live decision needs a current source. In the dungeon, that last judgment earns the ink dragon’s spellbook. The export records the model revision, your thresholds, the selected pages and their per-token scores. The Python companion verifies the checkpoint files and recomputes the scores locally. [Download the scorer](https://michi-koko-ai.github.io/miko-learning-town/examples/score_ink_runes.py) · [Hugging Face on language-model evaluation](https://huggingface.co/docs/transformers/perplexity)
