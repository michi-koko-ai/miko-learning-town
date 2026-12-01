# Two flowers that say the same thing

The plum pin carries Michi’s order card. The chrysanthemum carries a sign made by the bridge keeper. Both say Willow Bridge. The two closest memories are accurate, yet Koko still cannot say when to collect her festival hairpin. Open her two-slot case and decide which notes should reach the next model turn. [Walk to the Kanzashi Hairpin Atelier](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/kanzashi.html%23atelier).

## Build the retrieval step

1. The model asks its memory tool for evidence about place and time. The harness runs the tool with a budget of two returned notes.
2. The search engine finds candidate notes by similarity to the query. In this teaching archive plum ranks first, chrysanthemum second and bellflower third.
3. Maximal marginal relevance (MMR) builds a set one item at a time. After the first item, a candidate’s score combines its query relevance with a penalty for its greatest similarity to an already selected item. The paper calls the relevance weight λ. In the Qdrant local client used here, diversity equals 1 − λ. [Carbonell and Goldstein’s SIGIR paper](https://www.cs.cmu.edu/afs/cs/Web/People/jgc/publication/MMR_DiversityBased_Reranking_SIGIR_1998.pdf) · [Qdrant’s course with worked examples](https://qdrant.tech/course/beginners/module-6/diversity-mmr/).
4. With diversity 0.4 and plum already chosen, bellflower scores about 0.6 × 0.829 − 0.4 × 0.700 = 0.217. Chrysanthemum scores about 0.182. Bellflower brings the timetable, so the answer can now cite a place and a time. Returned point scores in this client are the original query similarities. The separately computed MMR totals explain the selection order. [Elastic’s engineering walkthrough](https://www.elastic.co/search-labs/blog/maximum-marginal-relevance-diversify-results).

## Lose a round on purpose

Shrink the candidate drawer to two. The reranker sees only the order card and the sign. Changing weights can reorder this pair, but the timetable is outside the drawer. Reopen three candidates, then let Koko pack two. Next, open all four and increase diversity to 0.8. The moth chooses camellia’s ivory-silk swatch. Its information is different and true, but the guest still lacks a time. The best setting depends on the question, the representation and the candidate pool. [Qdrant’s video demonstration](https://www.youtube.com/watch?v=kG-EJQPN8Sk).

## Weigh a third pin

When Koko requests place, time and ribbon material, she lends you a three-slot crest. With plum and bellflower packed, compare chrysanthemum to the last pin alone. It earns about 0.153 at diversity 0.5. Compare it against the entire case and its overlap with plum pulls it down to −0.015. Camellia’s full-case score is about −0.0004. The greater score earns the last slot. The pinned local implementation makes that same choice. [Enter the moth’s commission](https://michi-koko-ai.github.io/miko-learning-town/kanzashi.html#moth).

## What would you answer?

The bridge keeper later asks for two witnesses to the pickup place. A second source for the same detail can now be valuable. On the final order, the timetable is absent from this edition of the archive. Tell Koko where the evidence points and ask for an updated time. An MMR score by itself establishes neither truth nor completeness. In production, check answer coverage and source quality on representative tasks before choosing a policy.

The downloadable lab makes 18 two-slot searches across three pool sizes and six weights, one three-slot search, and 12 searches for the final commissions. It uses Qdrant’s local Python implementation and four hand-authored vectors, making every choice small enough to calculate on paper. Install `qdrant-client==1.20.0` and run `python kanzashi_pouch.py`. [Download the experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/kanzashi_pouch.py) · [Continue the retrieval course](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-03).
