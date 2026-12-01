# The heading that flew away

When the moth let go of the scroll, Koko caught the bottom half. “It boards at the west dock,” she read. Michi held up a second slip. “It boards at the east dock.” Both slips had a dock. Neither named a ferry. [Enter Washi Ferry Archive](https://michi-koko-ai.github.io/miko-learning-town/washi.html#archive).

## Tie a name to the right slip

Search for `fox dock`. SQLite requires both words and returns no loose slips. Tie the Sun Fox cover to S-08 and the Moon Rabbit cover to M-14. Now S-08 matches. Try switching the covers. The search can faithfully retrieve the wrong notice when its label is wrong. Anthropic uses a language model and the parent document to generate context for each chunk before indexing. In the archive, you write the index by attaching existing headings. [Contextual Retrieval](https://www.anthropic.com/research/contextual-retrieval) · [Stanford’s information retrieval course](https://web.stanford.edu/class/cs276/index.html) · [SQLite FTS5](https://sqlite.org/fts5.html).

## Decide when to cut the scroll

An encoder turns tokens into vectors. At the loom, cut the boarding sentence away first and the name never reaches the encoder. For Koko’s Sun Fox question the Moon Rabbit slip scores 0.8059 and the Sun Fox slip scores 0.7655. Leave the two pieces attached while encoding, then average only the boarding-sentence token vectors. Sun Fox now ranks first at 0.9049. Rolling the entire scroll into one vector also puts Sun Fox first in this example, but it represents both parts together. Try the Moon Rabbit question too. It already ranks correctly before the cut.

These are measurements on two short town notices using a pinned BGE encoder and an experimental mean-pooling rule. The paper studies the method on long contexts. A production retriever needs evaluation on its own documents and questions. [Late Chunking paper](https://arxiv.org/abs/2409.04701) · [The authors’ illustrated walkthrough](https://jina.ai/news/late-chunking-in-long-context-embedding-models/) · [BAAI’s model card](https://huggingface.co/BAAI/bge-small-en) · [Runnable experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/washi_archive.py).

## Let the keeper sign the pass

The festival bell rings after the index was built. The same notice ID now points to revision 2. Open the signed register and the south dock appears. Pin the revision and issue the pass. When the next traveler asks for the return time, the boarding line has run out of answers. Michi asks the keeper for the missing schedule. The same habit helps a support agent handle an exception in a changing warranty policy. [Follow the grounded-answer study unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-03).
