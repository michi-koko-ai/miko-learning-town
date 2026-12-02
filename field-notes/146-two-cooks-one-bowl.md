# Two cooks, one bowl

Michi and Koko have six bells to serve a summer noodle bowl. One cat can read the order while the other rinses the noodles. Neither knows which topping to fetch until the ticket arrives. At the counter, try sending Pick topping first and read what the dispatcher is waiting for. [Play Nagashi Noodle Flume](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/nagashi.html%23flume).

## A plan with holes for replies

The plan says “read the ticket” and “pick the topping named on that ticket.” It can name a future result without guessing what it contains. At bell 2, the ticket tool returns order N7, plum and the diner’s substitution preference. The dispatcher supplies that actual object to the topping tool. On the wiring floor, run the same plan on a shiso ticket. The served bowl changes with the input.

ReWOO separates planning, evidence gathering and synthesis. A planner can write a later step that refers to evidence produced by an earlier one. LLMCompiler adds a dispatcher that can start a planned call once its needed replies exist. Compare the planners in the papers and LangChain’s implementation tutorial. [ReWOO paper](https://arxiv.org/abs/2305.18323) · [LLMCompiler at ICML](https://proceedings.mlr.press/v235/kim24y.html) · [LangChain’s planning agents engineering post](https://www.langchain.com/blog/planning-agents).

## Ten bells of work in six bells of waiting

A ticket takes 2 bells, rinsing takes 3, picking a topping takes 2, chilling takes 2 and serving takes 1. One cook spends 10 bells. With two cooks, start the ticket and rinse at bell 0. Start the topping at 2 and chilling at 3. The topping is ready at 4, the noodles at 5. Serve from 5 to 6. The diner waits six bells. Trace the longer chain from rinsing through chilling to serving. Its 3 + 2 + 1 bells set a lower bound even with more cooks.

The game’s rinse and ticket tools have independent inputs and work areas. Real tools that write shared state can have an ordering requirement even when their arguments look independent. In OpenAI’s Responses API each function call has a call ID to associate with its output. In Anthropic’s Messages API multiple tool-use blocks can arrive together and each result points back to its tool-use ID. The application decides how to execute those calls. Neither API message alone proves that a tool ran. [OpenAI function-calling guide](https://developers.openai.com/api/docs/guides/function-calling) · [Anthropic parallel tool-use guide](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use).

## Catch the scroll as it arrives

On the fourth floor, the ticket instruction appears at 0, rinse at 1, topping at 2, chill at 3 and serve at 4. Start a released call when its inputs and a cook are ready. The bowl leaves at 7. Wait until the whole scroll arrives at 4 and the same two cooks finish at 10. Both did ten bells of tool work. Inspect the two timelines to see exactly where the early start helped.

These numbers come from the town’s five deterministic tools. The LLMCompiler researchers measured model and tool behavior on their own benchmarks. LangChain’s recorded tutorial shows a planner, task fetching unit and joiner in a language-model application. Ray’s walkthrough gives another example of passing a task’s result reference into a later task. [LLMCompiler implementation](https://github.com/SqueezeAILab/LLMCompiler) · [LangGraph planning agents tutorial](https://www.youtube.com/watch?v=uRya4zRrRx4) · [Ray’s task dependency walkthrough](https://docs.ray.io/en/latest/ray-core/examples/gentle_walkthrough.html).

## An empty shelf changes one branch

The broth spirit took the last plum. The topping tool returns an out-of-stock observation. Pointing the bowl at this failed result leaves it waiting. On the fifth floor the ticket permits yuzu. Add a replacement lookup and connect the bowl to its result. The chilled batch B2 can still go into the bowl. Order N7 now receives yuzu at bell 7.

On the last floor the diner gave no standing permission. Ask first. The diner declines and the runtime closes the case without serving. In the open kitchen, change the diner to “Ask, diner agrees.” Watch for a different reply, a yuzu lookup and one bowl. A parcel assistant could reuse a completed depot-hours lookup in the same way while it asks the customer about a substitute pickup point. [Download and run the kitchen model](https://michi-koko-ai.github.io/miko-learning-town/examples/nagashi.mjs).
