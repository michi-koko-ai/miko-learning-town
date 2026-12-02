# The slip outside the window

Koko orders a moon lantern for collection at Willow Bridge. Michi orders a fan for collection at Copper Tower. Both notes are in the bindery. One morning the reader returns Copper Tower for Koko. Before you dispatch her, look at the exact words the harness put into its request. [Open the Emaki Scroll Bindery](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/emaki.html%23bench).

## Put a window over the archive

Move Koko’s slip to panel five. The question, separators and ten festival notes occupy 243 tokens with this tokenizer. Set the harness cap to 64. It keeps the question and truncates the document text from the right. Select Koko’s panel and inspect its input copy. The reader selected Copper Tower from Michi’s order. At 128 tokens, the same reader selects Willow Bridge. At the 512-token setting, all 243 tokens fit and the reader finds Willow Bridge with the lantern slip in every one of the ten positions. A token is a unit produced by the tokenizer. A word can occupy several tokens. [Hugging Face course on extractive question answering](https://huggingface.co/learn/llm-course/chapter7/7) · [Course video on preparing question-answering inputs](https://www.youtube.com/watch?v=qgaM0weJHpA).

1. Start with the guest’s question and the tool’s archived order records.
2. Let the harness assemble a model input. Keep the question and apply the chosen token allowance to the combined sequence.
3. The reader scores token starts and ends. The lab chooses a contiguous context span of up to eight tokens and maps it back to a source panel.
4. Compare that source with the guest, requested item and current revision. When only Michi’s order is available, ask the keeper to retrieve Koko’s ticket.

## Give the moth two revisions

Revoked slip 17 says Copper Tower. Signed slip 18 says the new pickup address is Willow Bridge. The archive stores revision status alongside the text. When the harness gives the reader the full text of both revisions and Michi’s fan order, the reader selects Copper Tower from the revoked slip. Both addresses fit. Filter to the signed lantern slip and it selects Willow Bridge. Remove Koko’s records entirely and the span picker still chooses words from Michi’s note. The harness can withhold dispatch when it lacks a supporting source. [Pinned quantized reader](https://huggingface.co/Xenova/distilbert-base-cased-distilled-squad/tree/bdbb0a5e9c617c3c7ea9f3cbaf2be3ad871bcd7d) · [Anthropic’s context engineering article](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents).

## Test where the evidence lands

Liu and colleagues varied the position of relevant material in long inputs and evaluated model answers. Several tested models performed better at the beginning or end than in the middle. This motivates a controlled position test. The town runs a separate upstream experiment on the authors’ ten-document files. It asks whether a packing rule retains the designated source before any model answers. The lab matches 2,655 questions across three files, checks the content identities of all ten documents for each question, and checks that the same designated source occupies panels 1, 5 and 10. [Research paper](https://aclanthology.org/2024.tacl-1.9/) · [Pinned dataset and experiment code](https://github.com/nelson-liu/lost-in-the-middle/tree/29b8a6d042ce29abccee3db1a73171a107d7e6af).

1. **Fold the ends.** With four pockets, keep the first two and the last two. This retains every designated source at panels 1 and 10, and zero at panel 5.
2. **Search the shelf.** Rank each question’s ten documents with SQLite FTS5 BM25 using twice the title weight of the body. Break ties by document content hash. Keep up to four matches. This retains 1,539 sources at each position.
3. **Pin ends and search.** Keep the first and last documents. Fill the two remaining pockets with the highest ranked remaining matches. This retains every source at the ends and 1,148 in the middle.

For the commission that values the weakest position, lexical search gives the strongest minimum among the three rules. For the commission requiring complete coverage at both edges, the hybrid keeps the most middle sources among the qualifying rules. Counting a source in the packet establishes that the model could receive it. Measuring answer accuracy requires running and scoring the reader. [Play the examiner’s commissions](https://michi-koko-ai.github.io/miko-learning-town/emaki.html#examiner).

## Transfer the lesson

A customer asks where to collect a repaired laptop. The support archive holds both an old store assignment and a signed update. Record which version passed the harness filter, which words survived the input limit and which source supports the proposed answer. For a harder evaluation, paraphrase the request so the evidence uses different words. NoLiMa studies long-context retrieval with reduced literal overlap between questions and relevant passages. [NoLiMa paper](https://proceedings.mlr.press/v267/modarressi25a.html).

Run the downloaded file with uv run emaki_bindery.py. It checks hashes of the pinned inputs and reproduces 30 reader layouts, three revision cases, and source counts for three packers at three document budgets and three positions. The browser replays those results and lets you inspect the festival documents. [Download the experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/emaki_bindery.py) · [Open the recorded ledger](https://michi-koko-ai.github.io/miko-learning-town/examples/emaki-ledger.json).
