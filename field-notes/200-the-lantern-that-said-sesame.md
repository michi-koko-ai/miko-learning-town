# Letter 200 · The lantern that said sesame

Koko asked for the current price of a plum bun. At the top of the school Michi found a reply that said “The sesame bun costs 3 coins.” The number matched the bakery receipt. The bun did not. [Climb the four lantern floors](https://michi-koko-ai.github.io/miko-learning-town/hajimari.html#school).

## Build the smallest agent you can explain

Give the helper a goal and a stopping rule. This guest wants a price for a specific bun. Finish when a current tray reading supports both the item and the amount. The model can propose an action. The harness is the code that exposes tools and checks and dispatches a proposed call. The tray tool reads the bakery. The runtime carries the call and its result into the next turn. In a working system the same program can implement both the harness and runtime responsibilities. [Hugging Face’s lesson on actions](https://huggingface.co/learn/agents-course/en/unit1/actions) · [Anthropic on building effective agents](https://www.anthropic.com/research/building-effective-agents).

Now give the same question to three helpers. The model alone lacks a live tray observation. A fixed workflow for a structured price ticket always reads the specified tray and formats the result. A model-directed loop can choose what to read, but its next answer needs a check. A fixed lookup is enough for this structured request. A less predictable guest request can benefit from a model choosing whether to ask a question or call another tool. [Try the three helpers at the first bakery counter](https://michi-koko-ai.github.io/miko-learning-town/breakfast-order.html#three-helpers).

## Walk the actual recording

We ran a pinned four-bit conversion of FunctionGemma 270M on a local Mac. We provided two fictional read-only tools and, in one configuration, a worked sesame example. When allowed to continue past its completed plum call, the model appended text about “0% plum bun.” That text came from the model. Our single-call host rejected the whole completion. In the paired run the host stopped generation at the call’s closing token and accepted the plum lookup. This is a classroom host decision. Other runtimes can frame and parse their turns differently. [Google’s format guide](https://gemma.ai/models/functiongemma/formatting/) · [Pinned conversion](https://huggingface.co/mlx-community/functiongemma-270m-it-4bit/tree/95c30bf2f45a0145d555808900312ac92a061a2f).

The tool returned price 3 and stock 1. The call argument carried the item name. The runtime supplied both to the model, which then named sesame. At a two-coin tray it also incorrectly said the bun was sold out. At four coins it named sesame, quoted two coins, and said sold out. A verifier that checks just the amount misses the wrong bun on the three-coin order. A product-and-price check alone can still miss an unsupported stock claim.

## Inspect the evidence

The studio contains 27 first-turn recordings. Five requests ran under each of five settings. The bounded plum case also ran at two additional prices. Three of the 27 recordings reached an accepted call and received a second model turn. These five authored requests and this deliberately narrow parser measure this small classroom setup. They do not establish a general benchmark score for FunctionGemma.

Test your checker on three annotated model replies and four separately labeled practice sentences. A correct checker passes both supported phrasings, rejects all five unsupported replies, and allows a price-only answer to omit stock. The browser uses explicit sentence annotations. Extracting claims reliably from arbitrary language is a separate engineering problem. [Open the studio](https://michi-koko-ai.github.io/miko-learning-town/hajimari.html#studio) · [Berkeley’s function-calling evaluation paper](https://proceedings.mlr.press/v267/patil25a.html) · [Anthropic on verifiable task outcomes](https://www.anthropic.com/research/writing-tools-for-agents).

Google’s own examples include on-device actions and an interactive farming game. Compare those demonstrations with our receipt-only classroom and reproduce the classroom traces with the workshop. [Google engineering article](https://blog.google/innovation-and-ai/technology/developers-tools/functiongemma/) · [Google developer talk](https://www.youtube.com/watch?v=-Tgc_9uYJLI) · [Ollama’s runtime announcement](https://x.com/ollama/status/2001705006450565424) · [Download the workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/hajimari-workshop.zip).
