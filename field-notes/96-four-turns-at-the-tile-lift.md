# Four turns at the tile lift

Michi turns the wheel. Koko hears the same four clicks as yesterday. Did four blue tiles reach the bridge, or did one tile keep slipping? The sound alone fits either story. In this lesson you are the person writing the rule that decides whether an agent gets another turn. [Play Suirin Tile Lift](https://michi-koko-ai.github.io/miko-learning-town/suirin.html#lift).

## First follow one turn

An agent uses a model to choose actions toward a goal. The harness is the surrounding code that gives the model its instructions, checks a proposed action, runs an allowed tool and sends back what happened. The runtime manages the running job, its state and its limits. At the mill, the goal is a bridge order, the tool is the crank and the observation might read “Tile 2 seated.” The browser simulates the agent decisions so you can repeat exactly the same experiment. New to these parts? At Bakery Lane, open the parcel example inside the first picnic shift. Trace what each component contributes to answering “Where can Koko collect B17?” [Play the picnic](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=first-shift&example=parcel) · [Hugging Face course on the action–observation cycle](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [Full Stack Deep Learning bootcamp lecture on tools and augmented models](https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/augmented-language-models/).

A support agent might make the same next-page call while searching for a parcel. Read the cursor and returned records. Four pages with different records move the search forward. Four copies of page one give the caller a reason to change tactics. In your own application, decide what evidence counts as finishing and which observations should guide another turn. Anthropic describes this use of environmental feedback and stopping conditions in open-ended agent jobs. [Building effective agents](https://www.anthropic.com/research/building-effective-agents).

## Watch the gate and the tile

At the slipping gear the first two receipts have new slip numbers but the same tool and result. Try the spare belt. At the ribbon gate the tools alternate between east and west. It takes four turns to see two complete east–west repetitions. The goal is to seat tiles, so even a moving gate can be evidence of a stall.

The press offers a counterexample. Turn once to lift the tile, again to align it, and a third time to seat it. The finished count stays zero for two turns. Koko gives three marks per seated tile, one extra for lifting the current tile and two for aligning it. Her progress marks after these turns are 1, 2 and 3. This measure works because those stages genuinely advance a tile toward its slot. In another workshop where a tile can repeatedly fall out of the press, test the measure again.

OpenHands checks several kinds of repetition, including alternating action–observation pairs. Gemini CLI has separate checks involving tool calls, response content and model assessment. The mill’s five lamps are small teaching rules. Their thresholds belong to these orders. [OpenHands detector source](https://github.com/OpenHands/software-agent-sdk/blob/43397c94230a128934d117f2c03d03b20a469837/openhands-sdk/openhands/sdk/conversation/stuck_detector.py) · [Gemini CLI detector source](https://github.com/google-gemini/gemini-cli/blob/e98c23e8a77afc4fea24b014a37a8d38d4483169/packages/core/src/services/loopDetectionService.ts).

## Wait when the job and the clock agree

On the glaze order, read the ticket on turn one. The kiln is due at tick four. Waiting uses a single decision and advances the clock to four. Three remaining crank turns seat the order at tick seven on decision five. Repeated polling uses up the allowed decisions. On the moon order the ticket is due at thirteen but the workshop closes at seven. Give the keeper the job ID while the order is still open.

## Retest a rule across the night shift

Set patience to two, try the spare belt on the first alarm, and check a kiln ticket against closing time. Change only the detector. Matching repeated calls delivers three orders. Matching the call and observation delivers four. Including two-step sequences delivers five. Checking only the rack also delivers five, but it interrupts the three-stroke press. Inspect the individual traces to see which orders each policy lost.

Counting the rack and unfinished press stages delivers six, hands off the two unfinishable cases and spends 40 decisions across 47 simulated ticks. These are eight authored test orders. The night shift makes the trade-off visible: a detector can catch a jam, interrupt good work, or wait so long that recovery becomes impossible. For a real service, evaluate on new runs after tuning. Yu and colleagues use recurring state–action pairs to decide when a stronger policy should temporarily assist a local agent. The paper evaluates that intervention on different tasks from the town’s mill. [LoopRoute research preprint](https://arxiv.org/abs/2611.25363).

Download the rulebook after a shift and run it with Python 3. It moves numbered files between a hopper, a press and a rack in a temporary folder. The clock and kiln times are simulated. Add --all to replay all 90 rulebooks. The standalone download includes the order fixtures you just used. [Python mill](https://michi-koko-ai.github.io/miko-learning-town/examples/suirin_wheel.py) · [Order book for the source version](https://michi-koko-ai.github.io/miko-learning-town/examples/suirin-orders.json).
