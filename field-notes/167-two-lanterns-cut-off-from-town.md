# Two lanterns cut off from town

Yesterday Koko delivered a parcel to the pier. Today the tide keeper raises the bridge from Reed to Bell. Should the bakery agent still offer delivery? Walk the shore with Michi and Koko, then raise the second bridge and watch the answer change. [Play Chidori Tide Bridges](https://michi-koko-ai.github.io/miko-learning-town/chidori.html#bridges).

## First crossing · What does the agent know?

A bridge report describes one direct observation. “The pier is reachable from the bakery” is derived knowledge. It combines several open crossings. An assistant can keep that fact in its semantic memory and use it in a later conversation. The assistant needs a way to revise the fact when its evidence changes. [LangChain’s memory overview](https://docs.langchain.com/oss/python/concepts/memory) · [LangMem video guide, semantic memory at 2:03](https://www.youtube.com/watch?v=snZI5ojuMRc&t=123s).

Michi reads seven directed bridge reports. After the Reed crossing lifts, Koko walks **Bakery → Plum → Bell → Pond → Pier**. Her footsteps provide a surviving proof. Another parcel can still go out. Now raise Plum → Bell too. Bell and Pond still have arrows to one another, but the bakery can reach only Reed and Plum. The dispatcher holds the pier parcel.

## Lantern deck · Why can a false promise survive?

Yesterday’s keeper copies the old lights. A second keeper asks whether an already lit island has any incoming arrow from another lit island, repeating until the lights settle. Bell points to Pond and Pond points to Bell. That circular explanation can keep both lit. Pond can then keep Pier lit too.

Start a third keeper with just the bakery. Light the destinations of open outgoing bridges, then do the same from newly lit islands. When another pass adds nothing, every remaining light has a route from the start. In this game the reported bridge list is complete. With partial observations, a real dispatcher may need to ask for a new report. [Berkeley’s Datalog course](https://inst.eecs.berkeley.edu/~cs294-260/sp24/2024-02-05-datalog) · [TU Dresden’s Datalog lecture](https://www.youtube.com/watch?v=jPt4MiHFGy8).

## Night watch · Which facts should the harness repair?

Trace the consequences of a removed bridge on yesterday’s map. When Reed → Bell lifts, tag **Bell, Pond and Pier**. Lift those three lamps temporarily. Bakery, Reed and Plum keep their evidence. In today’s map, Plum can relight Bell. Bell then relights Pond, and Pond relights Pier. If both entrances were raised, none of these three would return. A fresh shift can now use the current answer to choose its tool.

This is a small deletion-only specialization of *Delete/Rederive* for positive, single-source reachability. It illustrates why an affected consequence can survive through a different proof. Motik and colleagues also study backward/forward maintenance, which can avoid some work by looking for alternatives. Their paper discusses difficulties that a simple derivation count encounters with recursion. [Original SIGMOD paper](https://doi.org/10.1145/170036.170066) · [Oxford’s backward/forward paper](https://www.cs.ox.ac.uk/people/ian.horrocks/Publications/download/2015/MNPH15b.pdf).

A different agent-memory example is Graphiti. Its authors describe extracting facts from episodes and invalidating conflicting temporal edges as new information arrives. In the tide game a trusted register supplies the edge updates, and a deterministic reachability rule derives their consequences. [Zep paper, sections on graph construction and edge invalidation](https://arxiv.org/abs/2501.13956).

## Take your tide home

Seven bridges yield **128** open-or-closed maps. Each bridge in a deletion experiment can stay absent, stay open, or close. That gives **2,187** before-and-after pairs. The native workshop runs a recursive SQLite query seeded at the bakery. Its results agreed with the repaired map on every pair. The neighbor keeper retained unsupported islands on **117** pairs. These counts describe this basin.

After earning three shorebird crests, make your own tide. Send Koko to walk your saved decision and file her observation. Save the browser journal and Python workshop. Run `python3 chidori.py --journal chidori-journal.json --database my-tides.sqlite`, then `python3 chidori.py --read my-tides.sqlite` in a new process. Inspect the direct reports in `bridge_report`, the independently computed `grounded` view, the saved `memory` and the actual `receipt`. The dispatcher uses a scripted policy. The database records a receipt in the same transaction as its revised map. [SQLite guide to graph queries](https://sqlite.org/lang_with.html#queries_against_a_graph) · [Download the workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/chidori.py).
