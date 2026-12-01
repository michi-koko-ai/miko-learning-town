# Letter 49 · The charm that guessed the ferry

Michi trains a crossing guide on three postcards. A bamboo charm appears beside an unread river board, and the teacher reads it. A blossom charm appears beside an open ferry, and the teacher takes it. A cloud charm appears when the ferry is closed, and the teacher walks the bridge. There are two clues that predict all three answers. Which one did the guide learn? [Train a guide at Rain Bell Dojo](https://michi-koko-ai.github.io/miko-learning-town/dojo.html#mat)

## Three correct guesses hide the mistake

Our trainer builds a decision tree with one split. It tries grouping cards by charm and by board reading. Both splits completely separate the three different actions. We deliberately gave charm the first turn in a tie. Pip turns up with a blossom charm and an unread board. The model proposes boarding the ferry. The harness requires a reading before it permits a crossing. Pip stays on the mat. [Quinlan’s decision-tree paper](https://doi.org/10.1007/BF00116251) · [Patrick Winston’s illustrated MIT lecture](https://ocw.mit.edu/courses/6-034-artificial-intelligence-fall-2010/resources/lecture-11-learning-identification-trees-disorder/)

## Teach the state the learner actually reached

Keep Pip’s blossom charm and the unread board. Add the action a teacher would take here, reading the board. Blossom now occurs with two actions. Board readings still separate all the actions. Retraining picks the board. An imitation-learning system can gather labels in states visited by its current policy. The dojo illustrates a single correction in a finite world. [Ross, Gordon and Bagnell](https://proceedings.mlr.press/v15/ross11a.html)

## Where the agent begins

Fig wants the fastest open route. The trained model proposes reading the board, the harness checks the tool, the tool observes an open ferry, and the runtime feeds that observation into the next model turn. Fig only changes banks when the crossing tool runs. Run the companion example to print both learned splits and two guests’ actual tool events. [Hugging Face Agents Course](https://huggingface.co/learn/agents-course/en/unit1/introduction) · [Run the dojo example](https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/train-rain-policy.cjs)

## Try a fresh combination

Three charm designs and three board readings give nine possible pairs. The original three examples and the fourth teaching example occupy four pairs. Five distinct pairs are reserved for scoring both models. The first rule misses all five and the corrected rule gets all five. The game also asks whether either policy can get a guest home through the two-turn runtime. Those are different tests. [Inspect the trainer, tool host and reserved pairs](https://github.com/michi-koko-ai/miko-learning-town/blob/main/dist/dojo-policy.js)
