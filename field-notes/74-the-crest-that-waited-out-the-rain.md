# The crest that waited out the rain

Rain ran off the cedar roof just as Michi lifted the crane stencil. Koko’s dye rack had closed. “Did we lose the crane too?” she asked. The parade keeper took out three records. Each told her something different about the same unfinished order. [Enter Aizome Dye House](https://michi-koko-ai.github.io/miko-learning-town/aizome.html#house).

## Take one order to two benches

The runtime schedules the stencil and the dye rack in one parallel round. Let Michi finish first. Her returned patch appears in the update stream while Koko still reads the empty board from the beginning of the round. Reverse the finishing order and the same rule holds. In the following step the parade line sees both patches. This local graph uses the idea of a superstep. The original Pregel paper describes a distributed graph-processing system. [LangGraph runtime guide](https://docs.langchain.com/oss/python/langgraph/pregel) · [Google’s Pregel paper](https://research.google/pubs/pregel-a-system-for-large-scale-graph-processing/).

## Choose a seam to fit the commission

Two workers write to the same unannotated state field. LangGraph raises InvalidUpdateError because that field accepts only one update per step. The list spool adds the two workers’ lists. If the intake log receives two independent crane submissions, it preserves both. The display spool uses our own sorted union of design names and shows one crane. Choose based on what that field represents. [LangChain Academy parallelization notebook](https://github.com/langchain-ai/langchain-academy/blob/main/module-4/parallelization.ipynb) · [Course introduction video](https://www.youtube.com/watch?v=29XE10U6ooc).

## Open three drawers in the rain

When the dye worker fails, the raw checkpoint’s patch channel is still empty. SQLite also has a pending write for the successful crest task. LangGraph’s state inspector shows the crest in its materialized view, an empty final banner and the dye task scheduled next. The saved write and the completed round tell different parts of the story. [Persistence guide](https://docs.langchain.com/oss/python/langgraph/persistence) · [Checkpoint library’s explanation of pending writes](https://github.com/langchain-ai/langgraph/blob/main/libs/checkpoint/README.md).

## Follow the same thread through the door

A second Python process opens the same SQLite file and invokes the graph on the parade thread with no fresh input. The dye worker tries again with the original round’s empty patch list. The crest worker keeps its first visit. The join sees both finished patches and hangs the banner. Starting a new thread with a fresh order runs both benches again. A supplier-research agent can use the same approach to keep one successful lookup while another retries. [Download the pinned Python experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/aizome_runtime.py) · [Inspect both storm captures](https://michi-koko-ai.github.io/miko-learning-town/aizome-runs.json).

LangChain’s June 2024 hosting announcement described the goal of running fault-tolerant agents at scale. Nuno Campos’s later engineering article explains why latency, retry cost and durable execution influenced the runtime. Our dye-house records measure the local SQLite version. [Original team post on X](https://x.com/LangChain/status/1806371717084025165) · [Building LangGraph](https://www.langchain.com/blog/building-langgraph).
