# Two trays, one lamp

Koko returns to the sweet shop with one turn before the ferry leaves. Her tray says **Waiting**. Michi’s tray says **Waiting**, too. Koko’s order book says she laid a shell and added paste. Michi’s says she only laid a shell. Press both lids. One guest gets a finished monaka. The other gets crumbs. [Play Monaka Wafer Kitchen](https://michi-koko-ai.github.io/miko-learning-town/monaka.html#kitchen).

## What does an agent need to remember?

The goal is a finished wafer. A player chooses the proposed action at the counter. The harness checks the tool name, guest and remaining move budget. The tool changes the tray and returns its lamp reading. The runtime stores the ordered actions per guest. On the next visit the program replays that guest’s actions on the resettable kitchen to restore the tray. A language model can take the decision-making role in a larger system. The game uses a person at the counter and a local planning algorithm in the workshop. [Hugging Face’s agent-loop course](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [Full Stack Deep Learning’s recorded lecture on augmented models](https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/augmented-language-models/).

For an actual parcel agent, “pending” could mean that the label has already printed. A checkpoint scoped to the order can preserve the last observations. The warehouse or carrier may also act independently. Check the current external record before repeating a real-world effect. The town’s deterministic tray can be reconstructed exactly because every change comes from its recorded tools. [LangGraph’s persistence guide](https://docs.langchain.com/oss/python/langgraph/persistence).

## What could tell the two trays apart?

The covered trays in Bean Fox’s pantry start **empty** and **with a shell**. Pressing immediately leaves both Waiting. Now reset them. Add bean paste to both, then press both lids. The first tray still lacks a shell. The second now holds a finished wafer. This two-action experiment distinguishes histories that the current lamp alone cannot separate.

The opening lesson shows the entire recipe, then hands you a filled shell with the last move missing. The fox asks you to supply two moves. The crane asks you to repair the general rule. We borrowed that sequence of gradually removing worked steps from research on learning from examples. The studies measured learning on other tasks. Players’ scores in the town are evidence of what happened on their individual turns. [Renkl and colleagues’ study](https://doi.org/10.1080/00220970209599510).

## How could the kitchen teach a program its rules?

Reset a tray, run a sequence, and ask whether it is Ready. In automata learning this is a **membership query**. A learner organizes histories by the results of follow-up experiments. If two histories produce different answers to the same follow-up, a deterministic recipe must remember some difference between them. The empty follow-up, pressing, and adding paste then pressing distinguish the four states here.

At the recipe teacher’s bench, predict the lamp on the next experiment. The kitchen supplies its actual receipt even if you guess wrong. Finish the notebook to install the learned diagram in the planner.

The learner periodically submits a proposed diagram to a teacher. Our first one-state diagram predicts Waiting forever. The teacher returns a counterexample: shell, fill, press. The native Python learner used 31 distinct reset-and-test queries before producing a four-state diagram that matched the kitchen. AALpy 1.6.1 independently recovered an equivalent diagram in two learning rounds and recorded 28 membership queries. The implementations ask different questions. Both have access to an exact equivalence check for this small teaching machine. [Angluin’s original paper](https://homepages.math.uic.edu/~lreyzin/papers/angluin87.pdf) · [AALpy’s implementation and examples](https://github.com/DES-Lab/AALpy).

Plum Crane’s checker follows pairs of states, one from your diagram and one from the kitchen. It explores short tool sequences first and stops when the Ready flags differ. Play the returned counterexample to see both receipts. If all reachable pairs agree and all their successors have been explored, these two deterministic machines agree on every finite sequence. Renaming a state does not change which wafers the machine accepts.

## Put the learned diagram to work

The workshop planner searches your diagram for a shortest path to Ready. On a partially filled order with two moves left, the journal-aware planner can choose press immediately. The lamp-only planner sees Waiting and starts its plan at Empty. Its first two moves lay another shell and add paste, leaving the order unfinished.

Using the correct four-state diagram, we tested every history of length zero through four. That makes 121 equally counted cases, seven of which start Ready. With a two-move budget, the journal-aware planner served **65 of 121** in 210 additional tool calls. The lamp-only planner served **7 of 121** in 228 calls. At three moves, both served all 121. The journal-aware planner used 266 calls and the lamp-only planner used 342. Those totals describe this teaching kitchen and this distribution of prefixes.

Download a shift to replay your own diagram and your guest’s actual starting history. Run `node monaka.mjs monaka-shift.json` or `python3 monaka_learn.py monaka-shift.json`. The Python program independently checks the guest and the panel. Run it without a ticket to fit a fresh recipe using the kitchen’s replies. [JavaScript planner](https://michi-koko-ai.github.io/miko-learning-town/examples/monaka.mjs) · [Python learner and shift grader](https://michi-koko-ai.github.io/miko-learning-town/examples/monaka_learn.py).
