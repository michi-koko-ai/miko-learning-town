# The fan with the wrong number

The stage manager asked Koko for red fan F16. A little wooden courier came back carrying red fan F61, with a perfectly legible signature. Wind the courier, pin the slip that explains the mix-up, and test what happens when you fit a different gear. [Enter Karakuri Repair Shop](https://michi-koko-ai.github.io/miko-learning-town/karakuri.html#bench).

## What each station does

The model horn proposes an action. The harness press checks the ticket and invokes an allowed tool. The register tool returns a drawer name. The runtime casebook carries that observation into the next shift. Finally the harness compares the scanned prop with the request. These are roles in a program. The town models them with local code so you can change one rule and see its consequences. [Build your first lunchbox agent](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=workbench) · [OpenAI’s agent-building track](https://developers.openai.com/tracks/building-agents).

## Read the evidence before turning a screw

At the paper echo, the model proposes reading ticket C07. The harness prints the proposal. The register sees zero invocations. Change the harness to execute the function. It gets Plum, opens the drawer and returns bell B07. In a customer-support agent, the corresponding evidence would be a carrier response tied to the order. A drafted request contains no carrier observation.

At the sleeping key, the lookup succeeds and returns Willow. The worker saves only the ticket number before the shift ends. The reopened case has no drawer. Pin the save or restore slip and change the runtime checkpoint. A different ticket then reopens with Pine. AgentRx studies how to locate critical failures in recorded agent trajectories. The five shop tickets have deliberately authored causes so a beginner can check a diagnosis by changing the program. [AgentRx paper](https://arxiv.org/abs/2602.02475) · [Microsoft Research’s worked discussion](https://www.microsoft.com/en-us/research/blog/systematic-debugging-for-ai-agents-introducing-the-agentrx-framework/).

## Did the right prop move?

Open the twin fans ticket. The register says Plum and the drawer really does contain a red fan. The slip that explains the bad return shows the press approving a match by paint. Set it to compare the serial. It now records a supported mismatch and leaves F61 in place. The fresh lantern case asks for L44 and finds L24 after a shift change. Keep the other gears fixed and check both outcomes.

In the empty-register case, a human handoff is exactly what the stage manager asked for when a location is unknown. Changing a working agent can introduce a new failure. The τ-bench researchers compare an agent’s resulting database state with the expected state. Anthropic’s evaluation guide explains how examining both the transcript and the actual outcome helps distinguish different causes. [τ-bench paper](https://arxiv.org/abs/2406.12045) · [Anthropic’s engineering guide](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) · [OpenAI’s trace-to-evaluation example](https://developers.openai.com/cookbook/examples/agents_sdk/agent_improvement_loop).

## Pick a ticket that tells you something new

The night cabinets contain one of sixteen deterministic gear settings. Four independent gears each have two positions. You can see only the outcome slip, including its handoff reason. Before testing the stage fan, four couriers would return F12, four would report that no lookup ran, and eight would report a mismatch. The largest group left after that test would be eight. The festival bell has a twelve-courier group because yesterday’s location happens to be right.

Try the Kingfisher cabinet. A returned F12 leaves four settings. A returned hand drum after a shift change leaves two. A supported mismatch on the twin fans leaves one. At the Cicada cabinet a no-read handoff already leaves four. Every available ticket gives the same receipt for those four settings. There is no evidence here to tell which checkpoint or matching gear is fitted. Nowak’s paper studies query selection for binary responses. The shop computes the actual group sizes for tickets with several possible responses. [Generalized Binary Search](https://nowak.ece.wisc.edu/gbs.pdf).

## Study the method, then take away a hint

1. Beginner. Follow the complete fan example. Then wind the paper echo and identify which step should have brought new information into the job. [Hugging Face action and observation lesson](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure).
2. Intermediate. Compare a missing lookup with a lost checkpoint. Keep the other gear settings fixed and grade a fresh ticket. [Berkeley agent evaluation course and recordings](https://rdi.berkeley.edu/agentic-ai/f25).
3. Advanced. Find a false return using the actual serial. Explain why a correct handoff can satisfy the requirement. [Town evaluation unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-07).
4. Expert. Design a discriminating test, or show that all available tests leave several explanations. Read the paper, then inspect all sixteen hypotheses in the cabinets. [Query selection paper](https://nowak.ece.wisc.edu/gbs.pdf).

The first repair offers a worked clue. Later cases offer an optional hint, and the shop records whether the first diagnosis used it or needed revision. Atkinson, Renkl and Merrill studied fading worked steps and asking students to explain them. Their research informed this design. [Study of worked examples and self-explanation](https://asu.elsevierpure.com/en/publications/transitioning-from-studying-examples-to-solving-problems-effects-/).

Download the tested courier after running the two tickets. The standalone Python script uses SQLite for the register, drawers, checkpoint and return receipts. On an interrupted shift it closes and reopens the case database. Run `python3 karakuri_courier.py` for the selected gears, or add `--all` for every configuration. [Default courier program](https://michi-koko-ai.github.io/miko-learning-town/examples/karakuri_courier.py).
