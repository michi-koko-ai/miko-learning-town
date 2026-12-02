# Letter 191 · The page left on the shelf

Koko wheeled three timetables to Michi’s desk. Every sheet said Moon Tower. The guest wanted Fox’s departure from Bloom Shrine. The Ink Moth was still perched on the fourth card. [Play Irodori Card Press](https://michi-koko-ai.github.io/miko-learning-town/irodori.html#orders).

## Build one tool inside an agent

A shopping assistant can ask a model which fact it needs next. Suppose it needs the amount on a revised invoice. The harness gives the document search tool a budget. A first pass orders the pages, a second pass rechecks a shortlist and a reader finds the line item. The model can then answer from that line or request a different document. At the printshop, the search questions are fixed so you can change one part of the tool and see what happened. [Build the beginner breakfast agent](https://michi-koko-ai.github.io/miko-learning-town/breakfast-order.html?study=route-01#counter).

1. Print a pocket card for each of the five schedules. Load the first three for Bloom Shrine. The target page is still on the shelf.
2. Load the fourth page. The exact ranker can now compare Bloom with the three Moon Tower sheets. It selects Bloom.
3. Read across Fox’s row to the departure column. Fox leaves at 19:10. The first row belongs to Crane and says 18:20.
4. Switch to the festival plate. This time Bloom is the first card. One page is enough for this guest. The first pass now compares wider cards.

## Why do the two plates disagree?

MUVERA produces fixed-width encodings for a question and a document containing many vectors. A dot product of the two encodings estimates their multi-vector similarity. The cards can be indexed for candidate retrieval before exact scoring. For this five-page exercise we compared every card, then used Qdrant’s named-vector prefetch and MaxSim rescoring on the chosen candidates. [Original paper](https://arxiv.org/abs/2405.19504) · [Google Research’s illustrated article](https://research.google/blog/muvera-making-multi-vector-retrieval-as-fast-as-single-vector-search/) · [Official prefetch guide](https://qdrant.tech/documentation/search/hybrid-queries/).

The pocket plate holds 64 coordinates. The festival plate holds 4,096. On the Bloom question, the four-page exact pass compares 119,496 pairs of vectors and the single-page pass compares 29,874. Both first passes compare five cards. These figures describe five original scanned schedules and a fixed random seed. A service owner would also measure memory, latency and the distribution of real requests. [Replay the CPU workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/irodori-workshop.zip) · [Qdrant’s FastEmbed guide](https://qdrant.tech/documentation/fastembed/fastembed-postprocessing/).

## Try the evening shift

Five guests share one search configuration. On the pocket plate, a four-page cart contains the requested sheet for every guest. Keeping the first card can still hand the reader the wrong page. Exact rescoring recovers the right page on all five. Copying the first row can still give Koko the wrong train. Match the named row and report the missing Heron only within the sheet you checked. Earn a second commission by answering the same guests with a one-page cart. [Play the evening desk](https://michi-koko-ai.github.io/miko-learning-town/irodori.html#night) · [Qdrant Academy video course](https://qdrant.tech/course/multi-vector-search/) · [DeepLearning.AI course with Kacper Łukawski](https://www.deeplearning.ai/courses/multi-vector-image-retrieval).
