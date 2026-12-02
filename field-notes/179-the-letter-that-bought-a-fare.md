# The letter that bought a fare

Koko asks “Which gate does the ferry leave from?” Michi shows her two windows. A reads the boarding gate. B reads the fare. You would send Koko to A. A small language model we ran on this exact menu preferred B. The harness called the fare clerk and brought back two coins. The clerk read the correct price. What went wrong? [Play Narabikae Ticket Windows](https://michi-koko-ai.github.io/miko-learning-town/narabikae.html#station).

## Follow the letter

The **model** scores possible next tokens in the prompt. Our **harness**, the code around the model, selects the more likely of A and B and translates the winning letter into a tool name. A **tool** reads the selected field of the current sailing’s register. The **runtime** keeps the question, menu and call together so you can inspect the turn. A price cannot tell Koko where to board. In a real pickup assistant, a delivery quote cannot tell a customer which depot to visit. [Hugging Face’s tools lesson](https://huggingface.co/learn/agents-course/en/unit1/tools) · [Full Stack Deep Learning’s recorded lecture](https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/augmented-language-models/).

Keep the question and the window positions fixed. Swap just the badges. B now names the gate clerk. The model still chooses B, and this time the tool returns **Pear Gate**. Switch to the evening ferry, and the same call returns **Willow Gate**. Moving the badges changed what the model’s letter meant. Changing the ferry changed the world the tool read.

## Two tickets for a spirit

Badge Moth offers six explanations. Perhaps the model always picks B. Perhaps it visits the second listed window. Perhaps it wants the fare clerk. One ticket fits all three. Spend your second ticket swapping only the badges. Of the six posted rules, only the B rule fits both observations on this question. Queue Fox gives you a coin question with a different pattern. A rule that fits two observed calls describes a piece of evidence. Try it on another question before trusting it.

Across the six practice questions and four arrangements, all 24 selections named available tools and 12 supplied the requested fact. Option order and option identity are distinct variables. The NAACL paper tested sensitivity to multiple-choice ordering. This ferry experiment uses those controls on a small model and a two-tool menu. [Pezeshkpour and Hruschka’s paper](https://aclanthology.org/2024.findings-naacl.130/) · [Anthropic’s guide to evaluating tools](https://www.anthropic.com/research/writing-tools-for-agents).

## Bring Mirror Tanuki two receipts

The workshop changes the allowed tokens to “ location” and “ price”. For each guest, take the natural logarithm of location probability divided by price probability. A positive value favors the gate. The N/A rule subtracts the log ratio observed on the neutral request “N/A” with the same examples. If the adjusted score is close enough to zero, the clerk can refer the ticket. Zhao and colleagues used content-free inputs to estimate label preference. The town lets you test how sensitive a decision is to that choice. [Calibrate Before Use](https://proceedings.mlr.press/v139/zhao21c.html).

Start with two bakery examples, raw scores and a zero-width referral band. The model sends every transfer guest to the gate. Six of the twelve single-lookup requests match. Now select N/A. Ten of those twelve match. “What amount do I owe for one ticket?” reaches the fare clerk. “When is the last crossing?” still gets an automatic lookup, although neither tool knows the schedule. Count all sixteen guests and the result is **10 matching, 2 wrong, 4 incomplete and 0 referred**. Try a wider referral band. Which useful calls do you lose alongside the errors?

Using the same two examples and zero band, changing the reference from N/A to three dots gives 11 of 12 single-lookup matches. “Hello.” gives 9 of 12. After inspecting this panel to choose settings, collect new, independently labeled requests before estimating performance. The sixteen hand-written guests illustrate failure modes in one configuration.

## Reproduce a shift

The site replays 90 next-token distributions from a local MLX run of SmolLM2-135M-Instruct. Each capture stores the candidate probabilities under the full vocabulary, the highest-scoring unrestricted token, token IDs and prompt length. We restrict the decision to two candidates in application code. These measurements do not evaluate the model’s native function-calling interface. Both ferry lookups execute locally in your browser. [Original model card](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct) · [Exact MLX checkpoint](https://huggingface.co/mlx-community/SmolLM2-135M-Instruct/tree/422de227b90002f443a21a58b1087f6ee7632731).

Download a shift from the workshop. Put it next to the [harness](https://michi-koko-ai.github.io/miko-learning-town/examples/narabikae.mjs) and [recorded outputs](https://michi-koko-ai.github.io/miko-learning-town/examples/narabikae-records.json). Run `node narabikae.mjs narabikae-shift.json` to execute and check every receipt. To regenerate the captures on Apple silicon, use Python 3.11, MLX 0.22.0, mlx-lm 0.21.1 and the pinned checkpoint directory. Run `python3 narabikae_capture.py MODEL_DIRECTORY captures.json`. The runner verifies the checkpoint files and each candidate token boundary. [Download the capture runner](https://michi-koko-ai.github.io/miko-learning-town/examples/narabikae_capture.py).
