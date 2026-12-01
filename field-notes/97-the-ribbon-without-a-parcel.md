# The ribbon without a parcel

Michi has the tea cups ready. Koko can bring her peach parcel in three strokes. A firefly at the arch offers fourteen points each time Koko passes. Which record would satisfy Michi if the race ended now? [Steer Minamo Moonboat Rally](https://michi-koko-ai.github.io/miko-learning-town/minamo.html#river).

## Give the agent a job you can check

The goal is to deliver the parcel to the tea house. The world holds the boat, parcel and dock. A paddle is an action. The new dock and delivery receipt are observations. A reward is a number the designer gives for a transition. A policy chooses actions. In this game the planner finds an optimal route under each scoring rule by comparing legal voyages. It runs locally and needs no model account. In the picnic game, the language model proposes the next tool from a new clue. Both agents need a way to check whether the user’s goal was achieved. [Hugging Face course on actions, rewards and returns](https://huggingface.co/learn/deep-rl-course/en/unit1/rl-framework) · [David Silver’s introductory RL lecture](https://www.youtube.com/watch?v=2pWv7GOvuf0) · [Trace the picnic agent](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=first-shift&example=parcel).

Each stroke costs one. Delivery earns ten. Paddle east three times from the pier for a base return of seven. The receipt names Michi and the tea house. An agent team answering “Where can I collect B17?” could make a similar check against a verified pickup place and opening hours. Anthropic’s evaluation guide distinguishes the recorded run from the outcome in the environment. [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents).

## Win the firefly’s ribbon

Try east, west, east, west, east, west. Three entries into the arch earn 42 points. Six strokes cost six. With no discount the festival score is 36. Koko closes the shift back at the pier, still carrying the parcel. The direct delivery earns only 21 festival points. All eight festival-optimal voyages in this six-stroke race miss delivery. OpenAI documented a boat-racing agent that pursued rewarding targets in CoastRunners. DeepMind describes other cases where a seemingly sensible score rewards an unintended solution. [OpenAI article and gameplay clip](https://openai.com/index/faulty-reward-functions/) · [DeepMind’s examples of specification gaming](https://deepmind.google/blog/specification-gaming-the-flip-side-of-ai-ingenuity/).

## Put the light on the river

The pier is three strokes from the tea house, the arch two and the bridge one. Give them potentials of −3, −2 and −1. Set the potential to zero at the end of every episode, including a timeout. For a stroke, add the discounted next potential minus the current potential to the ordinary delivery reward. The discount factor, γ, is how strongly later strokes count toward a return. Use that same γ when computing the light.

At γ = 1 the move pier → arch earns +1 from the light and arch → pier gives −1. Try that detour, then deliver with three strokes east. Your base return is five and the shaped return is eight. Compare with the direct route at seven and ten. The same three-point shift preserves their order. Ng, Harada and Russell describe the policy-invariance result for potential-based shaping. Grześ examines the end-of-episode boundary that matters in this game. [Original shaping paper](https://people.eecs.berkeley.edu/~pabbeel/cs287-fa09/readings/NgHaradaRussell-shaping-ICML1999.pdf) · [Episodic reward shaping paper](https://kar.kent.ac.uk/60614/).

## Change the last stroke

Discount each later stroke by 0.9. The direct delivery’s base return is −1 − 0.9 + 0.81 × 9 = 5.39. Its guiding-light return is 8.39. When you add the discounted light adjustments along an entire route, the middle terms cancel. What remains is γ raised to the route length times the final potential, minus the initial potential. With a cleared terminal, every route from the same pier gains three, including a timeout. Sailing from the arch instead changes the shared offset to two.

Now keep the dock’s potential at closing, set γ back to one and run six strokes from the pier. Two routes, EWEWEW and EWEWEE, each cost six and deliver nothing. They end at the pier and bridge respectively. Their light scores become −6 and −4. The expert table finds sixteen pairs whose relative comparison changes, including broken ties. The fastest delivery still wins both delivery and light in this case. Looking only at the winner would miss the difference.

Download the exact race you tested. The standalone Python captain uses rational arithmetic and backward induction over the dock and number of remaining strokes. It also records every completed route and its outcome. Run python3 minamo_rally.py, or add --all to compare 108 starting, timing and scoring combinations. [Download the default Python planner](https://michi-koko-ai.github.io/miko-learning-town/examples/minamo_rally.py).
