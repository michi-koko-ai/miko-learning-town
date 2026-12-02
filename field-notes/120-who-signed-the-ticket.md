# Who signed the ticket?

Pippa orders a honey bun. Michi rings the bell, chooses a filling and lifts a golden bun. She can still come home with a full tray. The bakery needs to know whether Pippa actually received the right order. Play a shift, try a wrong filling if you like, and open your receipt to see exactly what happened. [Enter Bell Bakery](https://michi-koko-ai.github.io/miko-learning-town/playhouse.html?study=route-01#bakery).

On the first screen in town, switch Koko’s lunchbox slip. A ferry slip gives Michi somewhere to look. A blank slip sends her back to the baker for a clue. A signed return lets the runtime close the case. The bakery gives you a chance to make those decisions yourself. [Try the three slips on Bakery Lane](https://michi-koko-ai.github.io/miko-learning-town/walk.html).

## Beginner · find the stopping rule

Your goal is a delivered bun. You stand in for the model when you choose the next action. The harness supplies the allowed actions and the checks around them. The ticket bell and oven are tools. The runtime keeps the order and tray between turns. Ring the bell to observe what Pippa wants. Bake honey. The guest accepts it at the counter. You can now point to the event that ends this agent loop. Hugging Face teaches the same action-and-observation pattern with a weather lookup. [Hugging Face Agents Course, Unit 1](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure).

Open Michi’s receipt detective. Find Pippa’s acceptance among the events you generated. Then predict two changes. A second read of the same ticket preserves the result. Replacing the honey bun with a plum bun leaves the order open. The town records your actual run and applies these variations to a copy of its ending. This local simulator gives you the model’s decisions to make.

## Intermediate · pack evidence for one answer

Pip has a four-space tray. The question costs one space and today’s mint menu costs two. That leaves one space for the reply. Open the shelf, pack the cards and find the receipt entry that supplied the answer. Change the order of those two cards and the game still accepts the tray. Remove the menu and you lose the evidence. A real context window counts tokens. A real model can also be sensitive to where information appears. The game tests capacity and evidence membership. [Enter Teacup Library](https://michi-koko-ai.github.io/miko-learning-town/playhouse.html#tea) · [Anthropic on context engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents).

## Advanced · join the right workers

Send Moon and Sun together on the first postal shift. Sun returns at beat two, Moon at beat three. The desk waits for a receipt from each route. Try handing the desk two Moon receipts. You have two slips and one missing result. On the third shift Moon carries the address for Sun, so you must change the dispatch order. In a real research assistant the price worker and the inventory worker could each own a required result. [Enter Star Post](https://michi-koko-ai.github.io/miko-learning-town/playhouse.html#post) · [Anthropic’s multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system).

## Expert · decide what an evaluation can prove

A trace can tell you which tools ran. A state check can tell you whether the job reached its required ending. The OpenAI Agents SDK groups operations into spans in a trace. In τ-bench the researchers compare the final database state with an annotated goal. For a parcel task, an engineer might check the package ID and delivered status in the carrier record and use the trace to investigate a mismatch. One matched order answers a question about one run. Reliability takes repeated trials on varied tasks. [OpenAI Agents SDK tracing](https://openai.github.io/openai-agents-python/tracing/) · [Original τ-bench paper](https://arxiv.org/abs/2406.12045) · [Anthropic’s guide to agent evaluations](https://www.anthropic.com/research/demystifying-evals-for-ai-agents).

For another example, explore AppWorld, an environment where agents act through simulated apps. Start with the project, then use the author’s launch post or the language-agents talk as a companion. For your own experiment, download a plaza receipt and find the numbered events that support its ending. [AppWorld project](https://github.com/StonyBrookNLP/appworld) · [Shashank Gupta’s launch post on X](https://x.com/shashank_bits/status/1818702948597403729) · [Language Agents talk with Shunyu Yao and Harrison Chase](https://www.youtube.com/watch?v=8t65bss7U74).
