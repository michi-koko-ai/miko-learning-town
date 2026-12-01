# The fox who woke the moths

On the third landing, the moon fox bows when Michi rings for stripes. Downstairs, striped moths like a breeze. What happens if Michi writes the fox’s move on the ribbon every family reads? Walk back to the first landing with the same notebook. [Play Kasane Echo Stair](https://michi-koko-ai.github.io/miko-learning-town/kasane.html#stair).

## First see what an empty notebook can do

Michi checks a family note first, then a shared note for the same mark. With neither, Michi rings the bell. The four moth guards wear pearl, stripes, knot and knot. Only the pearl moth likes the bell. That makes the empty-book score one out of four. Each checkpoint uses the same twelve test guards. The seven teaching encounters are separate demonstrations. Only demonstrations write to memory. Koko lets you inspect these guards to tune the notebook. For a release decision on a real agent, reserve a fresh set of cases after tuning.

After the first lesson, the notebook knows pearl → bell and stripes → fan. Two of four moths settle. On the bridge, the moss keeper teaches knot → fan. Bind it to the common ribbon and both knotted moths downstairs benefit. An agent that improves on an earlier task can show positive backward transfer.

## Read one row and two columns

With a shared ribbon at every landing, the empty row is 1, 1, 2. After moth training it is 2, 3, 1. After moss training it is 4, 4, 0. Finally the conflicting fox moves replace all three shared moves. The last row is 0, 0, 4. Each number counts calm guards out of four in moth, moss and fox order.

Final accuracy is the mean of the three final floor accuracies. Four of the twelve guards settle, giving 33.3 percent. For backward transfer, compare each earlier floor at the end with its own score immediately after training. Moth falls from 2/4 to 0/4, or −50 percentage points. Moss falls from 4/4 to 0/4, or −100 points. The average change is −75 points.

For forward transfer, inspect a floor just before its first lesson. Moss is already at 3/4 after the moth lesson, versus 1/4 empty, a gain of 50 points. Fox is at 0/4 after the moss lesson, versus 2/4 empty, a loss of 50 points. The average is zero. Click the two cells to see the different effects behind that average.

Lopez-Paz and Ranzato define these accuracy-matrix comparisons in their GEM paper. Their baseline is the initially untrained model. Our agent starts with an explicit bell fallback and learns by writing a small external notebook. We use their measurements in this different setting. ContinualAI’s fourth lecture walks through evaluation protocols and metrics. [GEM paper, section 2](https://arxiv.org/pdf/1706.08840) · [ContinualAI lecture and slides](https://course.continualai.org/lectures/evaluation-protocols-and-metrics) · [Watch lecture 4](https://www.youtube.com/watch?v=sPm40s3hmpY).

## Rebind the fox and revisit the old floor

Restore the checkpoint before the fox lesson. Choose the binding that shares new marks and gives conflicting customs a family exception. Now every guard settles. From its first post-training score of 2/4 the moth reaches 4/4, a gain of 50 points. Moss stays at 4/4. Their average backward transfer is +25 percentage points. The fox still receives all three correct moves. Rebinding at this fork leaves the two pre-training comparisons unchanged.

Imagine a support agent learning a shop-specific exception to its exchange policy. A shop-specific note can keep that exception out of the default policy for other shops. Retest them all to see what the change did. DeepMind’s account of continual learning in neural networks describes a different intervention that protects parameters important to previous tasks. MemoryArena studies whether accumulated experience actually guides later actions across sessions. [DeepMind engineering article](https://deepmind.google/blog/enabling-continual-learning-in-neural-networks/) · [MemoryArena paper](https://arxiv.org/abs/2602.16313).

## Freeze the policy and change the order

Use family exceptions for all three lessons. Learning moth, moss and then fox calms twelve guards. Start with the fox and its customs become the initial shared ribbon. The later moth and moss lessons customize only the marks they demonstrate. In fox, moth, moss order the final scores are 4/4, 2/4 and 2/4. Run all six permutations with the same binding assigned to each family. Peak success on one ordering leaves open how the notebook behaves on the others. AgentCL studies task relationships, order and frozen-memory evaluation in streams of language-agent tasks. [AgentCL paper](https://arxiv.org/abs/2606.02461).

The downloadable Python program uses SQLite for the shared and family notes. It reopens the database between lessons and opens a read-only connection for each later probe row. Download the route you tested and run it with Python 3. Add --all to compare six teaching orders and 27 combinations of binding choices. These counts are measurements on the shrine’s authored cases. [Python notebook agent](https://michi-koko-ai.github.io/miko-learning-town/examples/kasane_notebook.py) · [Floor book and test guards](https://michi-koko-ai.github.io/miko-learning-town/examples/kasane-floors.json).
