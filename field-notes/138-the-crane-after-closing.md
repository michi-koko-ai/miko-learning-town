# The crane after closing

Michi’s shrine and Koko’s mill are silent. The keeper just folded two gold work cranes and sent them over the river. Look only at the three desks and all of them look finished. A moment later, two jobs arrive. Take the closing bell and decide what evidence you need before ringing it. [Walk to Yoru Bell Quay](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/yoru.html%23quay).

## One job leaves a trace

The keeper starts with one local job. Completing it sends a shrine order and adds a corresponding entry to the keeper’s outgoing ledger. Michi receives the crane and remembers her first sender as her parent. In the first watch she completes the shrine order without sending more work. A blue ribbon travels home. At this instant all application work is finished. The keeper still sees one outstanding reply. Deliver that ribbon and the keeper can close the shift. This is an example of termination detection for a computation that spreads from a single starting node. [Dijkstra and Scholten’s original paper](https://www.cs.utexas.edu/~EWD/transcriptions/EWD06xx/EWD684.html).

## Why an acknowledgment can come back early

Koko first receives a mill order from the keeper. While she is engaged, Michi sends her a bridge order. Keep the keeper as parent. Put the bridge order on Koko’s desk and send its ribbon back to Michi immediately. The bridge task may still be waiting when Michi receives that ribbon. Koko’s first parent continues to account for the active branch. Koko holds the mill ribbon until she has finished her local jobs and received replies for all work she sent. A record of task results would need its own result messages. [MIT lecture 12 on stable properties and termination](https://ocw.mit.edu/courses/6-852j-distributed-algorithms-fall-2009/d72e861cb207400c3496d81bdabd3f0e_MIT6_852JF09_lec12.pdf) · [Watch the detection tree explained](https://www.youtube.com/watch?v=w7FcNMvp-3A).

## Two nights look the same from the bell

On night A, the two original cranes are still traveling to idle workers. On night B, the shrine, mill, bridge and ferry jobs are all finished. The bridge and ferry ribbons are traveling between the workers. From the keeper’s position, each night shows zero local orders and the same two obligations, shrine and mill. The keeper should wait in both cases. On night B, the first two ribbon deliveries release the workers’ held parent acknowledgments. Only the last two deliveries change what the keeper knows.

## Try every delivery order

The second watch has five local job executions, four work-message deliveries and four acknowledgment deliveries. A move is legal only if its job is queued or its message is actually in transit. Merge configurations with identical desks, parent links and message multisets. This finite model has 107 reachable configurations and 3,018 complete schedules. A schedule describes a sequence of moves. Several sequences can reach the same configuration.

1. Ring whenever the keeper’s desk is empty. In 93 reachable configurations this rings while work is still pending.
2. Ring when every desk is empty. There are 20 reachable configurations with empty desks and work still on the river.
3. Ring when the keeper is idle and its outgoing obligations are clear. This rule never rings early in the explored model. There are 12 distinct quiet configurations where it still waits for proof.

These counts come from this fixed teaching workload. They describe states and schedules, with no probability distribution assumed. The algorithm assumes one initial source of work, reliable eventual delivery, a computation that generates finitely many messages and workers that keep their state. If the last ribbon is lost, silence alone cannot tell the keeper what happened.

## Catch the rain wisp’s duplicate

The fourth watch starts a new night. Koko finished the mill order, but the rain wisp swept away its acknowledgment. Ten quiet beats leave the keeper with the same unpaid entry. Koko’s outbox still has two slips. N7/mill belongs to yesterday. N8/mill is the reply the keeper needs. Resend tonight’s slip and deliver both copies. The first clears one obligation. The second finds the key already applied and clears zero.

The exercise gives Koko a retained outbox and the keeper a record of applied keys. In a production transactional outbox, the sender commits its state change and its outgoing event together. When delivery can repeat, the receiver must also make applying a key and recording its effect atomic for that effect to be safe to retry. This drill models one lost acknowledgment and duplicate deliveries. The 107-state atlas below the game covers the reliable-delivery watches. [AWS guide to the transactional outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html).

## Build a team that can stop

The worker lab starts three independent module workers in the browser. Each worker owns its own local queue, parent and outgoing obligations. A bridge driver delivers messages in a chosen order and keeps copies of the receipts for you to inspect. In the returning-worker experiment, Michi completes the shrine branch and sends its ribbon to the keeper. A later ferry order arrives from Koko. Michi can now rejoin with Koko as her new parent. Download the same three modules and run `node yoru-crew.mjs --rejoin` in Node 22 or later. Use `--atlas` to reproduce the state counts. [Download the working lab](https://michi-koko-ai.github.io/miko-learning-town/examples/yoru-workers.zip) · [Node worker thread documentation](https://nodejs.org/api/worker_threads.html).

Different agent runtimes expose different stopping mechanisms. AutoGen can stop a team conversation at a message limit or when a particular message appears. LangGraph’s Pregel-style runtime selects actors for a superstep, executes them, then updates channels for the next step. In a research swarm, a budget can end a run with work still pending. A detection protocol can establish that work has finished while the final answer still needs a quality check. Decide which claim your application needs before it prints “done.” [AutoGen team termination tutorial](https://microsoft.github.io/autogen/stable/user-guide/agentchat-user-guide/tutorial/termination.html) · [LangGraph runtime](https://docs.langchain.com/oss/python/langgraph/pregel) · [Pregel paper](https://research.google/pubs/pregel-a-system-for-large-scale-graph-processing/) · [Swarm curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-08).
