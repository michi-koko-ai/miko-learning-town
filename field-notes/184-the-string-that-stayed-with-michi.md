# The string that stayed with Michi

Michi looks up ticket A17 and finds a plum lantern. Koko has the bell. If Michi calls Koko for help, who should tell the guest that the lantern is ready? Now imagine Michi hands her the entire case. The guest and lantern stay the same, but the next speaker and the evidence they receive can change. [Enter Ayatori Thread Theatre](https://michi-koko-ai.github.io/miko-learning-town/ayatori.html#theatre).

## Build the first performance

Give the program a goal and a way to check it. A guest is ready when their ticket has a matching pickup receipt. The model selects a tool from the actor’s available tools. Michi’s register returns PLUM-A17. The harness gives that slip to the specialist. The bellkeeper’s tool verifies it against the order and records the pickup once. The runtime keeps the result and decides which actor takes the next turn.

A support agent can use the same division of work. A shipping specialist looks up the carrier scan. The support agent can then explain the result in the customer’s language. If the specialist only has a guest name and two orders share that name, it needs a more precise order reference. [AWS Developers’ first lesson on the agent loop](https://www.youtube.com/watch?v=ZpXWGjISMs8) · [Author’s guide to the complete Strands course](https://builder.aws.com/content/3GYPrAplMhl2IAl7jJW0yeKzXrR/building-ai-agent-harnesses-with-strands-agents-a-free-14-video-course/).

## Follow the next turn

1. **Specialist call.** Michi calls a bellkeeper tool. Inside that tool another agent reads the slip and rings the bell. Its answer returns to Michi, who finishes the guest-facing reply. In the game, follow the return arrow before lowering the curtain.
2. **Graph.** Connect Michi’s output to the bellkeeper before the show starts. The runtime follows that edge after Michi finishes. A graph can reach its final node while carrying an empty slip. Ring with an empty pocket, close the performance and count the guest’s receipts. Then replay with the matching register output.
3. **Swarm.** An actor chooses a peer to take control. In the Python SDK a model can request that change through a handoff tool. The sender finishes its node and the runtime schedules the recipient. Michi can send the task and forget to attach the pickup slip. The bellkeeper can also hand the task back to Michi.

These are ways to organize control and messages. A graph can have conditional edges. A helper called as a tool can itself execute several model turns. The Strands lessons explain how to use each pattern and when a fixed sequence suffices. [Agents as tools](https://strandsagents.com/docs/learning/multi-agent-patterns-agents-as-tools/) · [Graph workflows](https://strandsagents.com/docs/learning/multi-agent-patterns-graph-workflows/) · [Agent swarms](https://strandsagents.com/docs/learning/multi-agent-patterns-agent-swarms/).

## Use the receipt to judge the show

Both recorded handoff runs reach the bellkeeper and finish successfully according to the SDK. One clerk receives an empty pocket and asks for the original slip. Its pickup ledger stays empty. The other receives the verified slip and rings the bell. Its ledger contains PLUM-A17. In the fifth performance both actors keep passing the job back. The three-node budget stops that run and the lantern stays where it was.

The five recordings execute two real Strands Agent instances, real tool functions, a GraphBuilder or a Swarm where appropriate, and a local scripted model. A plain agent call reports its model stop reason. A graph or swarm reports its team status. The guest’s tool receipt lets us compare the task outcome across all three. Python’s swarm configuration has separate iteration and handoff limits. Our sample binds iterations at three. The web rehearsal simplifies this to three actor visits. [Python Swarm API](https://strandsagents.com/docs/api/python/strands.multiagent.swarm/index) · [Five native recordings](https://michi-koko-ai.github.io/miko-learning-town/examples/ayatori-strands.json) · [Reproduce them locally](https://michi-koko-ai.github.io/miko-learning-town/examples/ayatori_strands.py).

## Send the puppets on tour

Make the same routing rules serve six cases. Sora and Koko carry different tickets. The bellkeeper may start with a blank pocket or another guest’s slip. Ren’s unknown ticket needs an honest ending. An already-ready pickup needs a ledger read. Repeated ring calls in the classroom tool leave one receipt, so checking only the receipt count can hide an unnecessary call. Open the returning guest’s trace and count both.

The AutoGen paper describes programming multi-agent applications through conversations among agents with different capabilities and control over how they communicate. Read it alongside the Strands examples and draw the messages, the control decisions and the external pickup record separately. Which actor can tell the guest what happened, and what does it actually know? [AutoGen paper](https://arxiv.org/abs/2308.08155) · [Replay the downloadable playbill](https://michi-koko-ai.github.io/miko-learning-town/examples/ayatori.mjs).
