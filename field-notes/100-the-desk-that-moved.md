# The desk that moved between performances

Koko’s moon lantern reached Pine. Later the festival keeper moved the desk to Willow. Michi can open the agent’s old case, but the audience is still holding the first lantern. Put the moon cue on the stage, predict the next tool call and ring the bell to find out who gets another delivery. [Enter Hundred Lantern Playhouse](https://michi-koko-ai.github.io/miko-learning-town/hyakume.html#stage).

## Why save an agent’s work?

An agent runtime carries a job across steps. A checkpoint records what the job knew at one of those steps. Imagine a support worker investigating yesterday’s shipment. Reading the saved case can explain which depot the worker saw. Rerunning the lookup can reveal a different depot. Rerunning dispatch can send another box.

## Four ways to open the same page

1. Inspect. B17’s saved page says Pine. No tool runs. One receipt stays on the rail.
2. Replay before lookup. The tool reads Willow from today’s register. Delivery runs with Willow. A counter that appends every delivery hangs a second receipt.
3. Replay after lookup. The saved observation is Pine. The lookup is skipped and the delivery tool runs with Pine. The same counter hangs a second Pine receipt.
4. Fork after lookup. Write Plum on a copy of the saved page and resume from there. Delivery runs with Plum. The original checkpoint is still readable at Pine and today’s directory still says Willow.

LangGraph’s time-travel guide explains how to select a checkpoint and rerun the nodes that follow it. The Academy notebook lets you inspect a graph’s history and edit a branch. The stage uses a fixed two-tool workflow so you can predict every call. [Framework guide](https://docs.langchain.com/oss/python/langgraph/use-time-travel) · [Instructor notebook](https://github.com/langchain-ai/langchain-academy/blob/main/module-3/time-travel.ipynb) · [Academy lesson](https://academy.langchain.com/courses/take/intro-to-langgraph/lessons/58239536-lesson-5-time-travel).

## Beat the receipt-eating Baku

The fox mask M42 went to Reed. The current register lists Cedar. Pick a cue that reads Cedar, then retry the delivery under the original order ID. A counter that stores the original destination and checks it on a retry can detect the conflict. The tool runs, refuses the changed request and leaves only the Reed receipt. If you replay the matching Reed request at that counter, the tool returns the original receipt. Moving a completed order calls for a separate amendment that the delivery service actually supports.

Compare with the parameter checks documented for Stripe’s API v1 and the AWS discussion of a reused request ID with changed intent. The stage models one serial, single-order counter with retained receipts. For your own integration, check scope, retention and concurrency rules in the service contract. [Stripe API v1](https://docs.stripe.com/api/idempotent_requests) · [Amazon Builders’ Library](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).

## Take the lesson into a real graph

Download the Python rehearsal into an environment with LangGraph installed. Run `python hundred_lantern_rehearsal.py` to inspect sixteen cases. LangGraph supplies the checkpoints and SQLite stores the live directory and external receipts. The program changes the register after the first performance and confirms that the original saved page remains intact. The lookup and delivery tools run locally. [Download the rehearsal](https://michi-koko-ai.github.io/miko-learning-town/examples/hundred_lantern_rehearsal.py).

For practice, draw the two tool calls and put a checkpoint on either side of the lookup. Trace the intermediate cases by hand, then play them. For the expert challenge, compare the delivery tool’s response, the agent’s saved desk and the actual receipt rows. AppWorld’s authors evaluate changes in application state and also check for unintended changes. Ask what changed outside the agent. [AppWorld paper](https://aclanthology.org/2024.acl-long.850/) · [Stanford agent orchestration lecture slides](https://web.stanford.edu/class/cs224g/lectures/CS%20224G%202026%20Lecture%207%20-%20Agent%20Orchestration%20%26%20Workflow%20Design.pdf).

For a first agent, start with Koko’s lunchbox. If the replay seems surprising, inspect the courier that signs for the wrong fan and practice separating a model proposal, a tool call and a receipt. [Bakery Lane](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=workbench) · [The fan with the wrong number](99-the-fan-with-the-wrong-number.md).
