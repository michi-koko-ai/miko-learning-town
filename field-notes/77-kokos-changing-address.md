# Koko’s changing address

Michi held a warm fish-shaped pastry. Koko’s envelope said Lantern Pier, but it was written yesterday. “What will your helper have to find out before you can hand that over?” asked the baker. At the delivery counter, every order starts with that problem and ends with a record the player can inspect. [Play Taiyaki Delivery School](https://michi-koko-ai.github.io/miko-learning-town/delivery.html#counter).

## Beginner · Who can open the register?

A language model generates a suggestion from its input. An agent can use a model to select an action, observe what happened, and decide the next step. Try the model alone to get a draft. Attach a lookup tool, then let the harness check the requested order number. In this game the runtime saves the resulting slip across shifts. On market day the Post Office gets the pastry. On a rain hold the pastry stays at the bakery. The practice model is scripted so the player can repeat both endings. [Microsoft’s introduction and use cases](https://microsoft.github.io/ai-agents-for-beginners/01-intro-to-ai-agents/) · [Hugging Face Agents Course](https://huggingface.co/learn/agents-course/en/unit0/introduction) · [Full Stack LLM Bootcamp lecture on augmented models](https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/augmented-language-models/).

Run the three helpers on a fresh market-day order. A single reply produces a draft. The fixed workflow reads the register and delivers to the indicated desk using zero model turns. The scripted agent reaches the same desk using two model turns. On the rain order both working helpers stop. These three orders have a closed set of instructions, so a small rule can solve them. Compare that with a lost-parcel investigation where each new clue can change which search to make. [Anthropic on choosing workflows and agents](https://www.anthropic.com/research/building-effective-agents) · [OpenAI Agents SDK runner lifecycle](https://openai.github.io/openai-agents-python/running_agents/).

## Intermediate · What should the next turn know?

A saved order needs its identifier and the specific observation that informed the last decision. A different problem arises when a returning customer has preferences from several visits. Store those preferences separately and retrieve the ones that apply now. Try both a resumed ticket and a fresh ticket in town. [LangGraph persistence guide](https://docs.langchain.com/oss/python/langgraph/persistence) · [MemGPT paper](https://arxiv.org/abs/2310.08560).

## Advanced · When should another runner help?

One runner can follow a clue and choose the next stop. In the orchard several runners can check independent parcels, but someone must match each result to its order. Race both designs on the same workload and inspect the join. Anthropic explains the control-flow choices. ReAct gives a worked research example of acting and returning new observations. Berkeley’s course puts these patterns alongside infrastructure and evaluation. [Anthropic engineering blog](https://www.anthropic.com/research/building-effective-agents) · [ReAct project and paper](https://react-lm.github.io/) · [Berkeley Agentic AI lectures](https://rdi.berkeley.edu/agentic-ai/f25).

## Expert · What earns a release?

A run can sound successful while delivering to the wrong desk. Set an outcome check before optimizing the helper. Compare against a simpler baseline on held-out orders, count failed runs, and record the cost. For coding agents, bind tests to the proposed revision. For serving, measure whether latency and capacity leave time for a second attempt. [Stanford Engineering AI Agents](https://cs329z.stanford.edu/) · [AI Agents That Matter](https://arxiv.org/abs/2407.01502) · [PagedAttention paper](https://arxiv.org/abs/2309.06180) · [Berkeley Advanced LLM Agents](https://rdi.berkeley.edu/adv-llm-agents/sp25).

## Keep learning in town

The thirteen units follow four projects. Build a café helper, run a ticket desk, coordinate an orchard relay, and verify a repair to a coding agent. Each has a prerequisite, a worked example, playable practice and an observable finish. Choose a stage to see its course and a question to answer with evidence. [Open the course map](https://michi-koko-ai.github.io/miko-learning-town/school.html#roadmap).
