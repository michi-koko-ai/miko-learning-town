# Letter 192 · The ticket that crossed two desks

Koko and Hana are standing at the ferry booth. Michi sends two requests to the gate tool. Hana’s reply comes back first. Halfway through the order, a different model takes over the desk. Can you get both guests to their ferries? [Play Kakehashi Ticket Bridge](https://michi-koko-ai.github.io/miko-learning-town/kakehashi.html#pair).

## Before the bridge, build a breakfast agent

Start with a question that one piece of text cannot settle. Koko has two coins. Yesterday’s menu names a one-coin bun. The model can propose looking at the tray. The harness checks that reading the tray is allowed. The tool supplies today’s price, and the runtime keeps the observation with Koko’s order for the next turn. Change the price to three coins. What should the helper do now? A receipt, a request for help or a turn limit gives the loop a place to stop. [Play the first order](https://michi-koko-ai.github.io/miko-learning-town/breakfast-order.html) · [Hugging Face introduction](https://huggingface.co/learn/agents-course/en/unit1/what-are-agents) · [ReAct paper](https://arxiv.org/abs/2210.03629).

## A handoff across providers

1. The model asks the gate tool about Koko and Hana. Each call receives its own ID.
2. Hana’s result says Gate 2. Koko’s result arrives later with Gate 4.
3. Pi formats the conversation for the next provider. In the captured OpenAI Responses request, Koko’s call and output share `call_plum`. In Anthropic Messages, her tool use and result share `call_plum_fc_plum`.
4. Match the rewritten references. Koko gets Gate 4 whichever booth you choose. A model receiving the new conversation now has both grounded results.

The downloadable exercise runs Pi’s two request builders with nine synthetic histories or target combinations. It records the outgoing tool fields before network transport. In a second exercise, a simulated text-only model receives a written placeholder for the image. Players can consult the ferry’s stamp register to recover the missing fact. [Pi’s provider adapters](https://github.com/earendil-works/pi/tree/main/packages/ai#cross-provider-handoffs) · [Mario Zechner’s engineering account](https://mariozechner.at/posts/2025-11-30-pi-coding-agent/) · [AI Engineer talk](https://www.youtube.com/watch?v=RjfbvDXpFls).

## What if Koko’s pass was already issued?

Two shifts share the same missing tool reply. In one shift the first process issued a pass and lost its reply. In the other it stopped before it issued anything. Open the register before handing Koko a pass. Or give this issuer the original operation key. A fresh key in the first shift issues a second pass. The workshop reproduces all eight combinations of shift and recovery strategy in a local SQLite database. Production services differ in which keys they accept, their scope and how long they keep them. [Play the envelope desk](https://michi-koko-ai.github.io/miko-learning-town/kakehashi.html#ledger) · [Download the runnable workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/kakehashi-workshop.zip) · [AWS on idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).
