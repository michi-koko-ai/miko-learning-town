# Letter 52 · Two Beans and one paper crane

Koko asks Michi to forget a nickname. In the guestbook, K-1 says “Nickname: Bean.” Across the garden, F-1 says that Fig has a rabbit named Bean. A word search finds both. The owner and fact ID tell Michi which slip Koko meant. [Visit Forget-Me-Not Paper Shrine](https://michi-koko-ai.github.io/miko-learning-town/shrine.html#shrine)

## Two readers, one garden

Retiring K-1 clears its source text and advances its revision from 1 to 2. A search for Bean directly against the garden index still returns the old nickname. The agent’s reader checks the owner, source revision, and live value before using a search hit. It returns nothing for Koko. The same word for Fig still finds her rabbit. Open the reader menu to run both queries against the SQLite database in your browser. [SQLite FTS5 documentation](https://sqlite.org/fts5.html#external_content_table_pitfalls)

## A summary has ingredients

Koko’s summary used K-1 for her nickname and K-2 for her favorite tea. The guestbook withholds the old summary as soon as K-1 is retired. Cleaning the garden removes the stale search entry and rebuilds the summary from K-2. Now it can answer “Favorite tea: plum.” The recorded source IDs explain why this summary needed rebuilding and Fig’s summary did not. [W3C PROV-DM on derivation](https://www.w3.org/TR/prov-dm/#term-derivation) · [Mem0 research paper](https://arxiv.org/abs/2504.19413)

## A crane on the bridge

The paper crane is carrying an indexing job created before Koko arrived. Try delivering it after sweeping the garden. An unchecked writer in the preview temporarily puts the old text back into the search index. The real writer compares the revision in its bag with the current source, discards the stale job, and empties its bag. Rewind to run the worker before the sweep. Then compare the two final receipts. The measurements cover the live shrine database and its application reads. [Run the Python version](https://michi-koko-ai.github.io/miko-learning-town/examples/forget_me_not.py) · [Qdrant on deletion and later vacuuming](https://qdrant.tech/documentation/ops-optimization/optimizer/)
