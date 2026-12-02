# Three cups for one Wednesday

On Tuesday, Michi sends Koko a letter about plum tea. Should Koko pour plum for breakfast? Look at the second date. The new order starts Saturday. Tuesday’s cup is still barley. If an agent remembers only the newest message, it can pour the wrong tea while quoting a genuine letter. [Open Koyomi Tea House on Bakery Lane](https://michi-koko-ai.github.io/miko-learning-town/koyomi.html#tea).

## Pour the first cup

Think of the model as the clerk that proposes a lookup, the memory tool as the drawer of dated letters, and the harness as the code that runs the lookup and returns a receipt. For a Tuesday order answered on Tuesday, the clerk asks for service day Tuesday and mail cutoff Tuesday. Open the letters already delivered. Keep the ones whose service range includes Tuesday. Pick the latest applicable one and return both its tea and its letter ID. Koko cites letter A and pours barley. For a Saturday reservation made on the same Tuesday, the same drawer yields letter B and plum. Before any order has arrived, Koko asks Michi.

## Travel down one column

Keep the service date on Wednesday. Change only the mail cutoff. On Wednesday, A is the newest applicable letter. On Thursday, C arrives late and says yuzu from Wednesday through Friday. On Friday, D corrects Wednesday alone back to barley. Three different cutoffs give A, C and D. Two cups look identical. Their sources explain why each was reasonable at its own cutoff. Move the service date to Thursday while keeping Friday’s mail. C still covers that cup.

Database engineers call the service range valid time and the recording history system time or transaction time. Observing a change and learning about it can happen on different days. XTDB’s worked examples show how historical queries can include subsequent corrections or reconstruct the information available earlier. The tea house implements its own small version with an append-only letter table in SQLite. [XTDB’s worked examples of valid and system time](https://docs.xtdb.com/about/time-in-xtdb.html).

## Build the agent’s memory tool

Give the tool two arguments, service day and mail cutoff. Accept only known day values. Store the tea, receipt ID, arrival order, day received, first effective day and exclusive ending day. Friday’s correction has a start of Wednesday and an end of Thursday. Thursday is the first day it no longer applies. Sort qualifying records by arrival, newest first. If two envelopes arrive Sunday, their filing sequence breaks the tie. A successful lookup returns one supporting receipt. An empty result sends the clerk back to the guest.

Try replaying a Thursday support turn about Wednesday. The scripted model proposes only a service day. The harness asks which mailbox to use and makes no memory lookup until the date is supplied. Using Wednesday’s mail gives A. Before you file any Sunday amendments, opening Sunday’s mailbox gives barley from D, the correction that arrived Friday. Using the original Thursday cutoff restores the observation yuzu from C. The runtime saves the proposed arguments and the tool result in your ticket file.

Open the expert bench and turn one rule off. A missing arrival cutoff lets the agent borrow later knowledge. Omitting the start check lets Saturday’s tea leak into Tuesday. Omitting the end check keeps a one-day correction in force too long. Choosing the oldest qualifying letter ignores amendments. Test all 64 date pairs and inspect a failed cell. The result is exact for this eight-day teaching calendar.

## File a correction without rewriting the past

On Sunday, file a new note for Friday only. Before filing, Friday’s current cup is yuzu from C. Changing it to plum alters one flavor on the current menu. All earlier mailbox snapshots remain readable. Try a second Friday note that also says plum. Zero cups change flavor, but Sunday’s lookup now cites the second envelope. The database and ticket downloads let you replay both cases with Python’s standard library. [SQLite’s SELECT reference](https://www.sqlite.org/lang_select.html).

## Compare the approach with agent memory research

Zep’s Graphiti models relationships as claims with temporal metadata. Its documentation distinguishes when a fact is considered effective, when it stops applying, when an edge is created and when the system marks it invalidated. The tea house uses one trusted sender and explicit service intervals. A conversational memory system also has to extract these intervals and reconcile sources. [Zep temporal knowledge graph paper](https://arxiv.org/abs/2501.13956) · [Zep’s fact fields](https://help.getzep.com/v4/facts) · [Graphiti implementation](https://github.com/getzep/graphiti/blob/main/graphiti_core/edges.py).

LongMemEval tests temporal reasoning, knowledge updates and abstention among other abilities. Make one test for each using the tea drawer. Recover the earlier answer from Wednesday’s mailbox, apply the later correction to exactly one day, and ask for evidence when the drawer is empty. These are original town cases. The 64-square score measures this calendar. [LongMemEval paper](https://arxiv.org/abs/2410.10813) · [Authors’ benchmark repository](https://github.com/xiaowu0162/LongMemEval).

For guided practice, study how an agent decides which information to persist in the LangGraph memory course. Then watch the Knowledge Graph Conference session about Zep and map its temporal fields to C and D. Which date would your support agent use to answer what it knew when it originally replied? [Long-Term Agentic Memory with LangGraph](https://www.deeplearning.ai/courses/long-term-agentic-memory-with-langgraph) · [Knowledge Graph Conference talk](https://watch.knowledgegraph.tech/videos/zep-a-temporal-knowledge-graph-architecture-for-agent-memory-720p) · [Continue the town’s memory course](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-05).
