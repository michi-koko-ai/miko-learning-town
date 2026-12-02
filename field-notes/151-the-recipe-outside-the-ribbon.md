# The recipe outside the ribbon

Michi reads “plum” from a kitchen file on one trial and “matcha” on another. Koko later puts yuzu in the jar. Which answer should the model give? Ask which question the guest means. “What did we read on the tea trial?” has a recorded answer. “What glaze is here now?” needs a fresh observation. [Walk to Suzuri Ink Loft](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/suzuri.html%23loft).

## One archive, two reading windows

Pi records a session as JSONL entries with IDs and parent IDs. The active leaf picks the path back to the root. At the loft, the plum reader follows B4 back through the plum request. The tea reader follows C4 through the tea request and a one-card recap of the earlier plum trial. The recap contributes its own text. The raw plum tool call and result stay on their sibling branch. An agent harness can combine this selected history with instructions, available tools and other context for the provider request. The loft displays the session-history portion. [Pi’s pinned sessions guide](https://github.com/earendil-works/pi/blob/a2195fa3a288731bab89a0f8ee086916995991c4/packages/coding-agent/docs/sessions.md) · [Mario Zechner’s talk on building Pi](https://www.youtube.com/watch?v=Dli5slNaJu0).

## What can six wells carry?

Koko needs three moon buns, cedar paper and a blue tray. She also wants to audit the tea file read. Choose the tea request as the first retained card. Copy the quantity and wrapping into the summary. Four raw cards remain: the tray request, tool call, matching result and tea verdict. Two stamps plus four raw cards use six wells. Another solution starts at the tool call and copies the tray instruction as a third stamp. Starting at the result drops the call that explains it. A stamp promising a red lantern has no source in the older cards.

Each stamp and each raw card costs one well in this game. Real context budgets use model tokens. The purpose of the small budget is to make you decide which evidence a later turn will need. The workshop uses authored summaries to make the consequences reproducible. [Pi’s compaction reference](https://github.com/earendil-works/pi/blob/a2195fa3a288731bab89a0f8ee086916995991c4/packages/coding-agent/docs/compaction.md) · [Anthropic’s engineering article on choosing and compacting context](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents).

## Why an older summary disappears

The evening leaf D4 contains a second compaction. Its bookmark names C4. The retained range still crosses the older compaction D1. Pi’s projection puts the newest summary first and skips the older compaction when emitting messages from the retained range. The evening reading order is D4, C4, D2, D3. D2 is the new gold-bell request. The plum summary E1 was appended later in the file but lies on a different branch. Select E1 and the order becomes E1, B2, B3, B4. You can reproduce both answers from the exported reader with `node suzuri.mjs --show` and `node suzuri.mjs --plum`. [Pi’s provenance-preserving projection implementation](https://github.com/earendil-works/pi/blob/a2195fa3a288731bab89a0f8ee086916995991c4/packages/coding-agent/src/core/session-manager.ts#L473-L576).

## An old answer can still be accurate about yesterday

Michi’s evening summary correctly describes an earlier read of matcha at revision 2. The tool at the kitchen sees yuzu at revision 3. When the label is about to print, Koko swaps the jar again. The label press compares the revision it was given with the current file and holds the stale label. Read once more, then print sesame at revision 4. The shop keeps one physical label even when Michi switches conversations. A coding agent faces a similar problem when a test report refers to an earlier version of a file. LongMemEval studies knowledge updates and the ability to withhold an answer, among other memory abilities. The bakery case is a hand-built exercise on that distinction. [LongMemEval paper](https://openreview.net/forum?id=wIonk5yTDq) · [DeepLearning.AI course on memory-aware agents](https://www.deeplearning.ai/courses/agent-memory-building-memory-aware-agents).

## Make a branch you can inspect

In the workshop, open the plum leaf, clip a new guest note and download the branch. The JSONL contains the raw ancestry, including records hidden by its compaction. It ends at the new note. Its sibling tea trial and the physical jar stay in the shop. Run `node suzuri.mjs --inspect suzuri-branch.jsonl` beside the downloaded reader to compare the stored cards with the model-facing order. These sessions use a synthetic model name and recorded tool calls. No provider connection is needed for inspection.
