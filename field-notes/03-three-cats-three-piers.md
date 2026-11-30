# Three cats, three piers

**Letters from Miko Town · 03 · Intermediate**

North Pier has a tide board, East Pier has a ferry schedule, and West Pier keeps the ramp notice. Michi needs one bulletin with three current facts. Koko can visit all three herself. Tama suggests sending one scout to each pier.

## Play the dispatch

North takes four ticks. East and West take three each. A solo cat needs ten ticks. In Harbor Dispatch, the lead spends one tick launching the crew, the longest independent visit takes four, and joining the three slips takes one. The parallel route arrives at tick six and uses fourteen shells. These are the town’s game rules.

## Build the crew

1. Give each scout one pier, one question and one allowed read tool. For example, the east scout can request the east notice.
2. Dispatch the independent tasks together with a deadline. Each scout returns its pier, observed fact and source ID.
3. Let one lead join the receipts. The grader requires exactly one verified slip from each assigned pier. A missing east slip withholds the bulletin.
4. Change the mission to a dependent chain. A translator has to wait for the original slip. Measure what extra workers can actually overlap.

The runnable example in the repository uses Python’s standard library. Run `python3 examples/harbor_swarm.py --mode swarm` in the repository root, compare with `--mode solo`, then add `--fault missing`. The optional `--openai-model` mode lets a tool-capable model select the scoped lookup. It requires the OpenAI Python package, your own API key, and an available model ID. A successful worker uses two model requests. The default fixture is deterministic and runs offline.

## Follow the research

Anthropic describes a lead agent delegating separate lines of inquiry and combining worker results. OpenAI’s Agents SDK documents both returning specialist results to a manager and transferring control through a handoff. Those are different decisions about who owns the next turn. [Anthropic’s multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system) · [OpenAI agent orchestration](https://openai.github.io/openai-agents-python/multi_agent/) · [OpenAI function calling](https://developers.openai.com/api/docs/guides/function-calling)

**Journal prompt.** Which two pieces of your next task could proceed independently? What evidence must both workers return before you would accept the result?

[Play Three piers before dusk](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#sail/three-piers) · [Read the runnable swarm](https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/harbor_swarm.py)
