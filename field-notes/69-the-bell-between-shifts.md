# The bell between shifts

“I can tell you exactly what it looks like,” Koko said. “But if I knew where it was, I wouldn’t need a helper.” She put three things on Michi’s bench. A description of her bell, a key to the shops’ registers, and a little notebook. [Play the Bellwright’s Pocket Workshop](https://michi-koko-ai.github.io/miko-learning-town/bellwright.html#bench).

## One request changes the design

For a window notice, Koko has already supplied the facts. One model response can turn them into a friendly description. For the morning register, the clerk always wants two specific entries in the same order. A fixed workflow reads both shops directly. Neither task needs a model to choose a second destination. [Anthropic’s engineering guide to workflows and agents](https://www.anthropic.com/research/building-effective-agents).

For the hunt, the baker might point to the bridge or the post office. The model proposes a place. The harness checks the request and the remaining allowance, then runs the shop tool. The tool returns a record. That observation becomes input to the next model call. Which shop would your helper check if today’s clue changed? [Hugging Face’s lesson on the agent cycle](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [ReAct paper](https://arxiv.org/abs/2210.03629) · [Shunyu Yao’s lecture](https://www.youtube.com/watch?v=RM6ZArd2nVc).

## The last read

On lantern evening, Michi opens the Bakery register and learns that the Post Office has the bell. Her shift ends. With a loose note, the replacement starts at the Bakery again. The shop service counts both reads. With a saved case notebook, the replacement gets the first observation back, goes straight to the Post Office and recovers the matching tag. Try both outcomes and read the actual event diagrams. [LangGraph’s guide to thread checkpoints](https://docs.langchain.com/oss/python/langgraph/persistence).

## Carry the lesson out of town

Koko ties on her Bellwright’s Apron and writes her own festival clue. Each shop register has a field for the next shop. A branching workflow can read that field, visit the named shop and check the tag. It takes the same two reads as the scripted agent and spends zero model calls. Try a new destination and try an empty register. Both designs still work for these structured records. [Compare the designs at the workshop](https://michi-koko-ai.github.io/miko-learning-town/bellwright.html#bench).

A customer’s parcel has gone missing. Drafting a notice takes the details they supply. A scheduled report pulls the same depot registers every day. Investigating an individual parcel can take a different path after each scan. On your next shift, which scan and case identifier will the new worker need? [Build the bakery agent next](https://michi-koko-ai.github.io/miko-learning-town/school.html#first-agent).
