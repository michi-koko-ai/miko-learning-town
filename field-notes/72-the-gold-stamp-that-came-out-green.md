# The gold stamp that came out green

Koko set two sealed capsules on Michi’s counter. Both carried the same tag. “Finish this sentence,” she said. “The color of the stamp was …” The shop allowed four words. Michi picked green twice. Maple held blue. Pine held green. What information reached the model between guesses? [Play Temari Capsule Counter](https://michi-koko-ai.github.io/miko-learning-town/temari.html#counter).

## What the model saw

A language model scores possible next tokens given the text so far. We measured those scores with the 135-million-parameter SmolLM2 base model. The four label tokens together held about 10.7% of the full vocabulary’s probability on the sealed prompt. Restricting the output to those four colors and rescaling gives green 34.2%, blue 33.9%, red 28.7% and gold 3.2%. Those numbers stay the same for every sealed capsule with that tag. [Inspect the model card](https://huggingface.co/HuggingFaceTB/SmolLM2-135M) · [Stanford’s language modeling course](https://cs336.stanford.edu/).

## Turn the brass handle

At temperature 1 and top-p 85%, green and blue together cover about 68.1% of the four-color distribution. Adding red crosses 85%, so the shop keeps three colors and rescales them for drawing. Change the prompt to say the keeper saw green. Green now holds about 88.6% by itself. The same cutoff produces a wheel with one color. Rewind the draw tickets to compare the effects of changing one dial. The paper introduced this method for open-ended text generation. Our four-color wheel makes one decoding step small enough to inspect. [Original nucleus sampling paper](https://arxiv.org/abs/1904.09751) · [Jan Buys’s talk](https://www.youtube.com/watch?v=RtvkbfSDZac) · [Hugging Face’s illustrated decoding guide](https://huggingface.co/blog/how-to-generate).

## Follow the gold receipt

The keeper opens T-14 and returns gold. Reading that observation moves the four-color model probability of gold from 3.2% to 14.2%. Green still leads at 34.2%. The greedy printer chooses green. A printer that copies the checked stamp field issues a gold label. Compare the result on the other three day orders before opening the night window. [Download the measurement script](https://michi-koko-ai.github.io/miko-learning-town/examples/measure_temari.py) · [Inspect all five measured prompts](https://michi-koko-ai.github.io/miko-learning-town/temari-logits.json).

## A late guest at the window

The night worker asks about N-21 and receives a late reply stamped T-11. The color field is perfectly readable. Its capsule ID belongs to a different guest. The harness holds the label and asks the keeper. An unavailable keeper needs the same handling, while a matching blue receipt can go straight to the printer. A shipping assistant faces the same problem when a tracking result arrives after the customer has switched orders. [Build a helper at Bellwright’s Pocket Workshop](https://michi-koko-ai.github.io/miko-learning-town/bellwright.html#bench).
