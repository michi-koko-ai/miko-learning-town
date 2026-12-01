# Six slips in the plum drawer

Koko came back to the bakery for her coat. Yesterday the cloakroom moved it from Cedar 2 to Plum 7. Today Michi could see their conversation about the smell of fresh buns. Where had the ticket gone? [Play Ume Cloakroom](https://michi-koko-ai.github.io/miko-learning-town/ume.html#counter).

## Hold the question still

Ask the same question before closing and after a fresh Python worker opens the shop. On the warm in-memory connection, Michi reads six saved items and finds Plum 7. After the evening process exits, opening an in-memory SQLite session with the same ID yields zero earlier items. The paper cabinet opens a file on disk. Reopening that file and the winter visit returns all six. A support application can test this by starting a second worker and reopening a known conversation. [SQLite database lifetimes](https://www.sqlite.org/inmemorydb.html) · [OpenAI session guide](https://openai.github.io/openai-agents-python/sessions/).

## Turn the key

Both drawers belong to Koko. The spring visit ends at Reed 9 and the winter visit ends at Plum 7. Both keys return a plausible answer from a healthy database. A pickup assistant also needs to know which order the customer means. Here the two visit names are fixtures. In a shared service the application must verify the caller can access the requested conversation before it loads any history. [OpenAI session identifiers and sharing](https://openai.github.io/openai-agents-python/sessions/#operational-patterns).

## Look through the frame

Take the winter drawer. The latest two stored items are a comment about the buns and the clerk’s acknowledgment. With SessionSettings(limit=2), the runner adds those two items to the new question. The model receives three items. Both tickets remain in the database. Selecting the oldest desk ticket instead puts Cedar 2 in the frame. Selecting the newest one puts Plum 7 there. The lab’s desk-ticket prefix marks a known fixture. A real order service can select a trusted, versioned receipt by order ID. [SDK retrieval limits](https://openai.github.io/openai-agents-python/sessions/#limiting-retrieved-history) · [Hugging Face lesson on conversation messages](https://huggingface.co/learn/agents-course/en/unit1/messages-and-special-tokens).

## Tie the moth’s ribbon

The moth gives you a frame that holds consecutive recent messages. Test all six widths against the same winter file. Three earlier items bring the clerk’s acknowledgment, the bakery greeting and its reply. Four reach the update to Plum 7. A newest-ticket selector can reach that same update with one earlier item because it can skip the greeting. Run python ume_sessions.py --limit 3 and then --limit 4 to see exactly which message crosses the edge.

## Take it to a real support desk

Suppose a customer moved pickup from the library to the bakery. First check whether the order retained the update. Then check which order the worker reopened. Finally inspect the evidence included with the new question. The three checks separate a storage loss, a wrong conversation, and a missing or stale input. The MemGPT authors explore a broader design where the agent itself moves information between memory tiers. Our clerk’s selection rules are supplied by the application. [MemGPT paper](https://arxiv.org/abs/2310.08560) · [Authors’ system diagram](https://research.memgpt.ai/) · [Charles Packer’s memory talk](https://www.youtube.com/watch?v=DwwBNjI1xBQ) · [Anthropic on context selection](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) · [Anthropic’s original announcement on X](https://x.com/AnthropicAI/status/1973098580060631341).

## Reopen the bakery yourself

The Python lab seeds two visits with the real OpenAI Agents SDK, exits the writing process, and tests sixteen independent arrangements in a new process. It records the saved history, the actual message input observed by a local scripted model and the reply. It also checks the old messages remain intact after every run. Compare the whole winter drawer with the newest-ticket selector. Both recover the same hook, one with seven input items and the other with two. Item counts here do not tell us the token cost or a language model’s likelihood of recalling a fact. [Run the experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/ume_sessions.py) · [Inspect the call sheets](https://michi-koko-ai.github.io/miko-learning-town/examples/ume-runs.json) · [Study the memory unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-05).
