# The fox between two editions

“Pier,” said Michi. “I found our ticket.” Koko put a paw on the open register. “Did it arrive there, or did it leave again?” Three silk ribbons lead down to Shiori, the paper fox who sleeps between editions. Each ribbon asks a different question of the same little read tool. [Play Shiori’s Bookmark Burrow](https://michi-koko-ai.github.io/miko-learning-town/shiori.html).

## First shelf · When one row is enough

A model suggests what to do next. An agent harness takes that suggestion, dispatches a tool, and gives its result to the next model turn. In town, the read tool opens three lines. The runtime remembers the returned rows and which edition produced them. You play the model by choosing another read or an answer. Try saying “Pier” before reading. Koko needs the slip. Read lines 4–6 and pin line 5. It names P-17, says SEALED, and names Pier. In this register a sealed ticket has one final desk. [Hugging Face course on observations](https://huggingface.co/learn/agents-course/unit1/observations) · [Full Stack LLM Bootcamp lecture on augmented language models](https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/augmented-language-models/).

## Second shelf · When a true observation gives an old answer

B-24 moved to Pier on line 1. A model that stops there sends the guest to an old desk. Line 5 moves the ticket to Loft. Line 8 moves it to Bakery. The log is chronological, so seeing lines 7–9 and pinning line 8 is enough. Reading all nine also works. Ask which parts of the environment a file viewer exposes in one turn and how the agent can request the next part. [SWE-agent paper](https://arxiv.org/abs/2405.15793) · [Anthropic’s context engineering article](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents).

## Take the same read to three harnesses

Select Pi, Claude Code or Codex before reading lines 4–6. Pi’s read interface takes a path, offset and limit. The installed Pi 0.79.3 reader returned the three rows from the game’s register and a hint to continue at line 7. Claude Code’s published Read interface takes a file path and supports an offset and limit. At the Codex counter, the harness runs a bounded shell read, then feeds the output back into the agent loop. The game formats these three requests and runs the same local register rules. Its casebook, page size and edition stamp belong to the game. [Pi reader implementation](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/src/core/tools/read.ts) · [Anthropic’s Read contract](https://code.claude.com/docs/en/agent-sdk/typescript#read) · [OpenAI’s Codex loop walkthrough](https://openai.com/index/unrolling-the-codex-agent-loop/).

## Gold shelf · Which book did you search?

Ask for S-51. Read lines 1–3. The receipt shows S-51 on line 2 in edition 1. The binder replaces the book before Koko can answer. In edition 2 that line reads S-52. Looking at eight other guests or quoting the old receipt cannot establish the current answer. Read all three windows from edition 2. Now Koko can say “S-51 has no entry in this edition.” It could still appear in a different register.

For a database-backed support agent, one design is to read all pages from a consistent snapshot. Another is to carry a version through each read, detect a change, then retry against the new version. Shiori uses the second design with immutable copies. A caller that reads a new version for every page can accidentally compose an answer that no single edition supports. [Berkeley CS 186 course notes on concurrent transactions](https://cs186berkeley.net/notes/note11/) · [PostgreSQL isolation and snapshots](https://www.postgresql.org/docs/current/transaction-iso.html).

## Try it with a real service

Take a parcel history or a paged stock report. Sketch goal → proposed read → tool output → saved evidence → next turn. Define what makes an entry final, how the agent knows it reached the end, and what a change of revision does to its evidence. Then test an empty page, a later move and a replacement between reads. Explain exactly what the agent can promise the customer in each case. [Continue the harness course](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-04).
