# Letter 195 · Where the price first changed

Three clerks promised Koko she could afford a peach bun. Her purse held two coins. The tray said four. Michi picked up the little papers that the flour sprite had scattered under each window. Which clerk needed a new lookup? Which clerk already had the right one? [Play the flour sprite’s receipt game](https://michi-koko-ai.github.io/miko-learning-town/breakfast-order.html#crumb-case).

## Read a real turn at the counter

In your first order the model proposes reading the plum tray. The harness can deny a purchase and allow the lookup. The tool returns the stock and price. The runtime carries the slip through a shift change. The next model turn has evidence for its answer. The live diagram at the counter lets you inspect every component and the action log preserves a refused purchase alongside the later successful lookup. [Play Koko’s breakfast order](https://michi-koko-ai.github.io/miko-learning-town/breakfast-order.html#order-counter).

## One wrong answer, three repairs

1. The first tool result at Plum Bell says yesterday, one coin. The next slip faithfully repeats it. Point the tool at today’s tray and both slips carry the four-coin price.
2. At Rice Bell the tool returns four coins, but the next clerk finds yesterday’s one-coin slip. Keep the returned observation in the checkpoint. The new clerk now sees four coins.
3. At Cream Bell both slips already say four coins. The reply still promises a bun. Have the last model turn compare stock and price with the guest’s purse.
4. Try each repaired window on the other trays. The available plum bun fits. The empty sesame tray prompts a different-shop question. The expensive peach bun needs the guest’s permission to spend more.

## From a shop window to an agent harness

A customer-support assistant can give the same bad answer after retrieving an outdated document, handing another worker the wrong version, or ignoring correct evidence. Compare the input and output at each step. With a small reproducible case, change one component and see whether the first divergence disappears. The three controlled faults in this game make that reasoning visible. A production failure can have several contributing causes.

Hugging Face teaches the action and observation cycle in Unit 1. Yao and colleagues studied how observations from an environment inform subsequent actions in ReAct. Anthropic’s evaluation guide distinguishes a transcript from the outcome in the environment. The bakery uses a scripted decision function so the same repair can be repeated against the same three trays. [Hugging Face lesson](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [ReAct paper](https://arxiv.org/abs/2210.03629) · [Anthropic engineering guide](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) · [Runnable replay source](https://michi-koko-ai.github.io/miko-learning-town/examples/crumb-receipts.mjs).

Zhang and colleagues studied a harder version of the question in multi-agent systems. Their Who&When dataset identifies both a responsible agent and a decisive step. Try naming both on a replay at Rice Bell. The runtime carried the wrong record when it reopened the order. A trace suggests that diagnosis. Replacing the record and checking the other trays lets you test it. [Who&When paper and dataset description](https://arxiv.org/abs/2505.00212).

For the researcher's account, Shunyu Yao’s bibliography links his original ReAct announcement and recorded dissertation defense. While following the action–observation cycle, pause on the lookup. Which part of Koko’s next answer could she only learn after the tool returned? [Author’s bibliography](https://ysymyth.github.io/) · [Original ReAct post](https://twitter.com/ShunyuYao12/status/1579475607402217472) · [Language Agents talk](https://www.youtube.com/watch?v=zwfE6J2BIR4).
