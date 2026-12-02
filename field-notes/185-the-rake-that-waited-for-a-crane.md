# The rake that waited for a crane

Koko orders a golden fan for her lucky rake. Michi calls the fan stall. The fan arrives. The guest is still waiting because the wrapping counter was told to wait for both stalls. Take the ticket to the counter, change the rule and play the same order again. [Visit Kumade Lucky Rake Fair](https://michi-koko-ai.github.io/miko-learning-town/kumade.html#fair).

## Which helpers belong to this order?

An agent uses observations to choose a next action in pursuit of a goal. For example, Michi might read a guest’s request and propose a fan helper. The harness is the code around the model. It checks that the helper exists, records the selected work and invokes it. A tool reports a result. The runtime tracks which work is still due and schedules the wrapper when the order is ready. The fair gives the player control of these decisions. A fixed menu and fixed rules can also run as an ordinary workflow. [Start the first-agent course at the bakery](https://michi-koko-ai.github.io/miko-learning-town/first-walk.html).

Start with the observation loop in the Hugging Face course. Try changing the tray price before the second turn. Then read Anthropic’s parallelization and orchestrator-workers examples and decide what the workers would need to send back to their caller. [Hugging Face’s agent cycle lesson](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [Anthropic’s engineering guide](https://www.anthropic.com/research/building-effective-agents).

## What wakes the wrapper?

Picture two arrows leaving a ticket and meeting again at Michi’s counter. On a fan-only ticket, cross out the arrow to the crane stall. On a two-charm ticket, keep both. The fan takes one action. Koko must fold, paint and carry the crane.

1. **Fan only.** Wrapping on arrival delivers one fan rake. Waiting for both stalls leaves the order open. Waiting for selected charms delivers one fan rake.
2. **Fan and crane, fan first.** Wrapping on arrival sends a fan rake, then another rake with both charms. Both of the other rules send one complete rake.
3. **Blank ticket.** Send the guest to the help desk before dispatching any work.

The selected set stays fixed for each ticket issue. A crane the guest skipped owes no result. A requested crane that failed still owes the guest a resolution. The game holds it for retry. Compare this structured split and join with the wider workflow-pattern literature and with the rules for an inclusive gateway in BPMN. [Russell and colleagues, Workflow Control-Flow Patterns](https://research.tue.nl/en/publications/workflow-control-flow-patterns-a-revised-view/) · [Camunda’s inclusive gateway](https://docs.camunda.io/docs/components/modeler/bpmn/inclusive-gateways/) · [Sander Leemans’s BPMN lecture](https://www.youtube.com/watch?v=Bad7ZsOBRQs).

## Play the night shift

An envelope says “crane, K12, issue 1.” The current K12 ticket is issue 2. File the old slip in the archive. Tama’s fan belongs on T08 even while Koko is waiting. Two copies of the same delivery belong to one branch. When the current crane finally arrives, Koko receives one rake. In the parade, write a rule that can handle seven delivery schedules. Open a failing case to find the first slip that changed the wrong guest rack.

A travel assistant faces the same problem. A guest asks for a train and a hotel. The train search succeeds. The first hotel search fails. Publishing now would give them an incomplete itinerary. A hotel reply from their earlier trip cannot finish this one. Try a second ticket that asks only for a train and predict when the answer can be sent.

## Compare the two runtimes

The workshop includes twelve ordinary runs in each framework and two additional LangGraph runs with a six-step drum rehearsal. Strands uses local scripted model responses, tool functions and a SQLite package ledger. Its selected-branch condition checks the ticket. LangGraph uses nodes and a reducer to collect results. A list of sources on a single edge waits for those sources. Separate incoming edges can wake the wrapper at different steps. This example also tries a deferred wrapper scheduled near the end of the run. [Strands graph lesson](https://strandsagents.com/docs/learning/multi-agent-patterns-graph-workflows/) · [LangGraph edge API](https://reference.langchain.com/python/langgraph/graph/state/StateGraph/add_edge) · [LangGraph node API](https://reference.langchain.com/python/langgraph/graph/state/StateGraph/add_node).

With the extra drum branch, an ordinary edge wraps the single fan at step 3. The deferred wrapper wraps the same fan at step 7. Both produce the right package in this experiment. Only one makes the guest wait for the extra music. Measure the moment of delivery as well as the final contents. [Recorded traces](https://michi-koko-ai.github.io/miko-learning-town/examples/kumade-runs.json) · [Strands program](https://michi-koko-ai.github.io/miko-learning-town/examples/kumade_strands.py) · [LangGraph program](https://michi-koko-ai.github.io/miko-learning-town/examples/kumade_langgraph.py).
