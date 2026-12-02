# Which cat moved the moon?

Two ropes, two cats, one enormous lantern. At the festival gate the echo tanuki hands Michi and Koko a single slip for twelve bells. “Six each?” asks Michi. “What happens if I put my rope down?” asks Koko. Play three deliveries, then teach Koko a three-action policy in the practice yard. [Walk to the Twin-Bell Cart Pull](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/orchard.html%23carts).

## Learn what the second agent changed

Send Michi to Plum and Koko to Moon on the small-cart shift. The evaluator pays 6 for Plum and 4 for Moon. Save the signed receipt for 10. Reopen the same yard with Michi still at Plum and Koko resting. Only Plum travels, so the team earns 6. Against that particular default, Koko added 4. Exchange the cats on the original carts and Koko adds 6 instead. A difference reward asks how the team return changes when one agent’s action is replaced by a specified default. [Paper on credit assignment in cooperative systems](https://www.cs.ox.ac.uk/people/shimon.whiteson/pubs/foersteraaai18.pdf).

Apply the idea to a research assistant. Freeze the question, source collection and first researcher’s report. Let a second researcher check a separate source, repeat the first search, or sit out. Score the final answers with the same evaluator. For a live team, repeat the comparison across questions and account for model variability and cost. If one worker responds to the other, freezing the first report answers a narrower question than rerunning the whole team. Anthropic describes a lead researcher giving workers separate investigations and combining their findings. [Engineering account](https://www.anthropic.com/research/multi-agent-research-system).

## Find two essential contributions in one payment

Both cats take the heavy Moon cart. The signed return is 12. Rest Michi while Koko pulls alone and the cart stays put. Rest Koko in a separate replay while Michi pulls alone and the cart also stays put. Each change costs 12. The two differences add to 24 because both measure the loss of the same delivery. The guest still pays 12. Record the original joint action, which worker changed, the replacement action and the replay outcome. [Play the orchard shifts](https://michi-koko-ai.github.io/miko-learning-town/orchard.html#carts) · [Shimon Whiteson’s research talk](https://www.microsoft.com/en-us/research/video/counterfactual-multi-agent-policy-gradients/).

## Ask what Koko usually does

At closing time the carts are light again. Both cats went to Plum. The signed return is 6. Keep Michi at Plum. Koko resting yields 6, taking Plum yields 6, and taking Moon yields 10. Koko’s policy bag contains one Rest, one Plum and two Moon ribbons. Its average return is (6 + 6 + 10 + 10) / 4 = 8. Her advantage for the recorded Plum action is 6 − 8 = −2. Replace a Moon ribbon with a Plum ribbon. The average becomes 7, and her advantage becomes −1. Neither the recorded action nor the world changed.

COMA averages a joint-action critic’s values over the selected agent’s action probabilities while holding the other agents’ actions fixed. The actors can then receive individual learning signals. The original algorithm learns the critic. Our one-turn orchard exposes its exact return table, so you can check every term by replaying it. [Original COMA paper](https://arxiv.org/abs/1705.08926) · [Microsoft Research recording on YouTube](https://www.youtube.com/watch?v=3OVvjE5B9LU).

## Train Koko after the festival

Claim the twin-bell charm to open the practice yard. Start from the second bag. A softmax policy assigns 25%, 50% and 25% to Rest, Plum and Moon. Enumerate each action, multiply its log-probability gradient by its probability and advantage, and add the three terms. Take one step of size 0.25 in logit space and normalize. Moon rises from 25.0% to 30.8%. After eight updates Koko picks Moon 82.3% of the time and the expected crew return is 9.29 bells. Those are computed outcomes in this one-turn yard.

The mean gradient is unchanged if you subtract the same conditional baseline for each possible Koko action. The individual sampled updates change. At the starting policy, the sum of the three component variances drops from 35.625 to 1.5 in this example. Download the JavaScript rules and run `node cart-crew.mjs` to reproduce the scores and update the policy yourself. [Download the runnable program](https://michi-koko-ai.github.io/miko-learning-town/examples/cart-crew.mjs) · [OpenAI Spinning Up lesson on policy optimization](https://spinningup.openai.com/en/latest/spinningup/rl_intro3.html).
