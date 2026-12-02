# The reader that forgot house one

Koko’s post office has four houses. The morning shift teaches a small vision model to recognize handwritten zeros and ones. The afternoon shift teaches it twos and threes. Michi holds up the same morning parcel twice. The reader changes its answer from house 1 to house 2. The sender’s signed tag still says 1. [Enter Daruma Stamp Dojo](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/daruma.html%23dojo).

## Which component changed?

The register and the parcel have stayed put. Training has changed the model. Each of its four possible houses has 64 pixel weights and a bias, for 260 learned numbers. The model turns the ink into a score for each house. The postal harness compares the proposed house with an independently supplied tag and holds a mismatch. In a production system such a check needs an available, trustworthy source. [Trace the beginner agent loop](https://huggingface.co/learn/agents-course/unit1/agent-steps-and-structure).

1. Teach the morning shift on 96 labeled zeros and 96 ones. The reader correctly sorts all 64 old practice marks.
2. Keep a copy of that reader. Train the copy on 96 twos and 96 threes.
3. Run the old practice marks through the copy. Only one of the 64 still goes to its own house. Meanwhile 63 of the 64 new practice marks arrive correctly.
4. Stop the signed house-1 parcel before delivery. This is a concrete example of forgetting during sequential training.

## What belongs in a four-pocket satchel?

The satchel holds earlier training examples. During the second shift a replay update averages the gradient from one new example with the gradient from one stored example. Each second-shift run uses the same 1,152 updates. Using rehearsal processes twice as many example evaluations per update. A note shown only when answering a request would affect that request’s input. Here repeated exposure to earlier samples changes the weights used on later parcels. Chaudhry and colleagues studied small episodic memories under their own training protocols. The toy postal experiment is a separate four-class demonstration. [On Tiny Episodic Memories in Continual Learning](https://arxiv.org/abs/1902.10486) · [ContinualAI course and slides](https://course.continualai.org/lectures/strategies) · [Replay lecture](https://www.youtube.com/watch?v=gsS9RPWiSvY).

Try zero specimens A, B, C and D. They keep all 32 practice zeros but let all 32 ones slip away. Now try zero B, zero C, one B and one D. The corresponding practice results are 32, 31, 32 and 31 out of 32 for houses 0 through 3. Test a different pair of ones and see how much handwriting variety matters in a tiny buffer. The fixture labels each specimen so someone else can repeat your choice. [Play the rehearsal exercise](https://michi-koko-ai.github.io/miko-learning-town/daruma.html#dojo).

## Freeze the learner before the exam

Decide on a satchel using practice mail, freeze it, then open a separate set of 720 stamps from UCI’s test writers. Koko’s release rule requires at least 75% accuracy for every house. Inspect the row for the signed destination and the column for the model’s prediction to see which deliveries crossed streets. A valid decision to hold a weak reader earns the examiner’s stamp. The reward includes a picture of the dojo and a separate machine-readable receipt with all 260 weights. [Visit the night examiner](https://michi-koko-ai.github.io/miko-learning-town/daruma.html#exam).

The original dataset is E. Alpaydin and C. Kaynak’s Optical Recognition of Handwritten Digits (1998), converted from 32 × 32 source bitmaps into 8 × 8 block counts. The dojo selects four labels, encodes the 64 values, and separates 96 training and 32 practice stamps per class from the original training file. It keeps all test rows for those four classes. The release includes the dataset preparation script, the actual browser training loop and a Node command-line entry. [Original data](https://doi.org/10.24432/C50P49) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Training loop](https://michi-koko-ai.github.io/miko-learning-town/examples/daruma_lab.mjs) · [Data preparation](https://michi-koko-ai.github.io/miko-learning-town/examples/daruma_digits.py).
