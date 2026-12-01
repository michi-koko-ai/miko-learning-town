# Letter 63 · The card that asked twice

Koko draws a plum ribbon. The painted sign says open. She taps Inspect, the lantern tool returns shut, and the model proposes another inspection. Which piece of the agent remembers that the bridge already answered? [Play Firefly Karuta](https://michi-koko-ai.github.io/miko-learning-town/karuta.html#mat)

## What the model learned

We trained ten single-head, one-block causal Transformers to predict an action token. Each has 1,829 trainable parameters, a vocabulary of seventeen tokens, and an input of nine tokens. The final position reads earlier positions through causal self-attention. A feed-forward layer and output projection turn the resulting vector into scores for the next token. The browser runs the exported weights locally. [Attention Is All You Need](https://arxiv.org/abs/1706.03762) · [Andrej Karpathy’s build-a-GPT lecture and code](https://github.com/karpathy/ng-video-lecture) · [Stanford CS336](https://cs336.stanford.edu/)

## Two decks and five starting points

Both decks have 84 training rows and use the same target labels. In the matching deck we copy each known lamp reading into the poster field. That creates duplicate rows and gives 56 distinct inputs. The mixed deck retains disagreements and has 84 distinct inputs. For each of five seeds, we start both runs from the same weights and take 160 full-batch optimizer steps. Twelve inputs from two unseen ribbons form the test set. Four have conflicting known clues. [Shortcut Learning in Deep Neural Networks](https://arxiv.org/abs/2004.07780)

## The result in town

All five matching-deck models predicted the expected token on every held-out input. Four mixed-deck models did too. Mixed seed 1 scored eight of twelve overall and three of four on disagreements. Its mistakes include requesting another inspection after Koko has a shut receipt. These are counts on this small fixed deck. Changing the training examples did not guarantee better predictions on the two unseen ribbons. [Reproduce all ten training runs](https://michi-koko-ai.github.io/miko-learning-town/examples/train-karuta.py)

## Follow the receipt

A model predicts one token. The harness decides whether it can act. Before the first inspection it needs a current reading to accept Cross or Wait. After one inspection it can reject a redundant call. Koko can finish the difficult hand by applying the shut receipt herself. In the card reader, hold the model and ribbon fixed and change one input. Compare the resulting predictions, then inspect a row of attention weights. The weights describe how this layer mixes value vectors. Changing an input and measuring the output tests a different question. [Attention is not Explanation](https://aclanthology.org/N19-1357/) · [Check a saved game with the Node lab](https://michi-koko-ai.github.io/miko-learning-town/examples/karuta-engine.cjs)
