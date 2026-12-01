# Letter 39 · The bridge that looked farther away

Michi stood at lantern E with room for one firefly. A glowed four squared-distance units from the query. B glowed nine. She kept A. Three bridges later she had a perfectly good C and an empty place in her notebook where N belonged. [Walk the Firefly Vector Terraces](https://michi-koko-ai.github.io/miko-learning-town/vector.html)

## Draw the answer before hiding it

The query is (0,0). The garden holds E=(4,0), A=(2,0), C=(1,0), B=(0,3) and N=(0.1,0). An exact scan gives squared distances 16, 4, 1, 9 and 0.01. N wins. This fixes a geometric target for one query. Real memory evaluation also needs relevance judgments, permission scope and a frozen corpus. Changing from raw inner product to cosine can reverse a ranking even when the stored directions stay the same. [Faiss on metrics and normalization](https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances)

## Give the moth one more route

The hand-built garden has four links. E connects to A and B. A connects to C. B connects to N. At width one, expansion follows E, A, C. At width three it follows E, A, C, B, N. The two extra expansions buy access to the nearest memory. The game uses the base-layer search rule on supplied links. The full HNSW paper also explains upper layers and how its construction algorithm selects neighbors. [Original HNSW paper](https://arxiv.org/abs/1603.09320) · [Conversation with HNSW author Yury Malkov](https://www.youtube.com/watch?v=gvgD98jWrJM)

## Look behind the screen

Koko tried a different index. Two lists sit behind centroids −1 and +1. A query at −0.10 probes the left list first and finds P at −0.80. The right list hides X at +0.01. Opening both changes the squared distance from 0.49 to 0.0121. With full-precision IVFFlat lists, searching every list recovers the exact scan. The game’s hand-placed centroids keep this boundary easy to inspect. [Faiss index guide](https://github.com/facebookresearch/faiss/wiki/Faiss-indexes) · [Meta engineering on Faiss](https://engineering.fb.com/2017/03/29/data-infrastructure/faiss-a-library-for-efficient-similarity-search/)

## Read the receipts in order

A reranker sees only the IDs left on the tray. With the wide search, the candidate set N, C, A covers the geometric target N. If the next scorer rates C above N, the final top result misses that target. A red-only query changes the target to C. Globally retrieving one blue N and filtering afterward returns nothing. Filtered graph search has its own construction and navigation tradeoffs. [Filtered-DiskANN paper](https://harsha-simhadri.org/pubs/Filtered-DiskANN23.pdf) · [Microsoft Research author talk on ANN systems at scale](https://www.microsoft.com/en-us/research/video/research-talk-approximate-nearest-neighbor-search-systems-at-scale/)

The same two-stage question appears outside agent memory. X describes search as collecting candidate posts, hydrating their features, and ranking the survivors. Those stages can be measured separately. [X on search candidate retrieval and ranking](https://help.x.com/en/resources/recommender-systems/search-recommendations)

A hosted memory tool can also expose this choice at its API boundary. OpenAI’s retrieval guide shows how to attach file attributes and send a search filter. For example, attach a town name to each file and restrict the search to that town before asking the agent to answer. [OpenAI retrieval guide](https://developers.openai.com/api/docs/guides/retrieval/)

## Ask which memory survived

The index returns m17 at revision 7. The permitted canonical record says revision 8 and “tea closes at six.” Michi opens a bounded recent-write lookup and checks that revision before answering. On another shift the canonical row has a tombstone. The cats leave its page blank. A stable ID lets the harness reconcile a hit across versions. Freshness depends on when the underlying systems make each change visible. [Weaviate on asynchronous indexing](https://docs.weaviate.io/weaviate/concepts/vector-index) · [Faiss on updating or removing indexed vectors](https://github.com/facebookresearch/faiss/wiki/Special-operations-on-indexes)
