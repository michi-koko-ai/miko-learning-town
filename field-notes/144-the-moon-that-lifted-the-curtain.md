# The moon that lifted the curtain

Michi finds a moon cutout on the floor. Yesterday it rang the bell. Today Koko has a different programme. Can Michi work out tonight’s action before the velvet moth reaches the projector? [Take a seat at Kage-e Shadow Theatre](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/kage.html%23stage).

## Follow two slides

The opening strip reads Moon, Bell, Leaf, Curtain, Wave, Drum, Echo, Drum, Echo, Drum, Moon. Drum appears three times. The final Moon asks which prop followed an earlier Moon. Touch the first Moon, then Bell. An attention head assigns weights to earlier positions. Here the first head at Bell looks strongly left, carrying information about Moon into Bell’s position. A second head at the final Moon reads strongly from that position. The screen shows both weights and the resulting probabilities. [Elhage and colleagues on transformer circuits](https://transformer-circuits.pub/2021/framework/index.html) · [Olsson and colleagues on induction heads](https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html).

Now trade Bell and Curtain. The final cue still says Moon. The model’s favorite changes to Curtain. You changed its input while its weights stayed fixed. This is a small example of **in-context learning**. In a support agent, examples can show that a shop calls its parcel lookup a “lantern check.” The model might propose that lookup on a new request. The harness still needs a registered tool and a caller who can use it. [Anthropic’s engineering guide to agents and workflows](https://www.anthropic.com/research/building-effective-agents).

## Wind the lenses

In the workshop you change the weights themselves. The circuit comes with token identities, a feature for the previous position and two attention heads. Training adjusts three numbers governing position preference, cue matching and the final output. Wind the lantern three times. Each wind takes 30 gradient steps on 216 generated rolls. A roll demonstrates a fresh cue-to-prop mapping and repeats a distractor twice.

The test reserves 108 rolls with Wave first. The vocabulary and rules stay familiar. The untrained setting answers 36 correctly. The trained setting answers all 108. Set the first head’s position preference to zero and the score falls to 60. Flatten the second head’s matching scores and it falls to 36. In the open studio, inspect where the final Moon looks when every position has equal weight. [Download the town model and reproduce the numbers](https://michi-koko-ai.github.io/miko-learning-town/examples/kage.mjs).

The game supplies the circuit layout. Singh and colleagues investigate what has to develop during training for this behavior to emerge. Yin and Steinhardt distinguish induction heads from function-vector heads and report that function-vector heads dominate performance on their studied few-shot tasks in larger models. Those experiments ask a broader question than copying the next stage cue. [Singh et al., ICML 2024](https://proceedings.mlr.press/v235/singh24c.html) · [Yin and Steinhardt, ICML 2025](https://proceedings.mlr.press/v267/yin25e.html).

## One call, one curtain

The model sees the cue and prop names. The harness can also read who sealed each slip and which performance it belongs to. In the first scene the book belongs to yesterday’s matinee. In the second, three unsigned Moon–Curtain pairs make Curtain the favorite even though the sealed Night entry says Bell. In the third, two signed directions disagree. Ask, hold, then ask again. The curtain stays closed.

When the corrected score arrives, Moon means Curtain and the harness records Night / Call 4. Submit Call 4 again. The runtime finds the first receipt and returns it. At the open stage, change the final cue while keeping the old ticket and see what the runtime does. Tear a fresh ticket for a different performance action.

Pair the two-head diagram with the recorded Stanford seminar. Pause at the repeated-token pattern and draw a line from the final Moon to the earlier Bell. Then play the same strip with the matching lens flattened and explain which line lost its special weight. [Stanford CS25 seminar series](https://web.stanford.edu/class/cs25/) · [Transformer Circuits, Induction Heads, In-Context Learning](https://www.youtube.com/watch?v=pC4zRb_5noQ).
