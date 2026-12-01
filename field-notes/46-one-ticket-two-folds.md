# Letter 46 · One ticket, two folds

Koko asked for one ferry ticket. Michi asked which pier. “Plum Pier,” said Koko. When we sent those three turns through two real chat templates, they came back as different sequences of token IDs. The game lets you fold the notes, inspect each sequence and pilot the resulting paper ferry. [Board Origami Ferry](https://michi-koko-ai.github.io/miko-learning-town/origami.html#pier)

## The last fold belongs to the model

At our pinned Zephyr revision, the history has 40 IDs. Asking the tokenizer to open the next assistant turn appends its assistant header and produces 47 IDs. The pinned Mistral Instruct v0.1 template already ends the last user instruction at a suitable answer boundary. The same flag leaves its 28 IDs unchanged. These counts apply to the three exact messages printed in this exercise. [Transformers chat templates](https://huggingface.co/docs/transformers/en/chat_templating) · [Hugging Face engineering article](https://huggingface.co/blog/chat-templates)

## Check what goes into the serving engine

The Mistral tape starts with beginning-of-sequence ID 1. Rendering the text first and asking this tokenizer to add special tokens again produces two leading 1s and 29 input IDs. Direct template tokenization produces one beginning token. A reliable comparison uses the actual input IDs, including whitespace-dependent tokens. [Download the two-tokenizer example](https://michi-koko-ai.github.io/miko-learning-town/examples/fold_chat_ribbon.py)

## Finish a sentence already in progress

At the last wharf, Michi has written “One ticket for” inside an assistant message. To continue her sentence, use the template’s final-message continuation. Closing this Zephyr draft and starting another assistant turn would yield 60 IDs. Continuing the existing draft yields 50. You can inspect all ten prints after earning your ferry license and reproduce them with the pinned tokenizer files. [Agents Course lesson](https://huggingface.co/learn/agents-course/en/unit1/messages-and-special-tokens) · [Reproduce the comparison](https://github.com/michi-koko-ai/miko-learning-town/blob/main/proof/origami-tokenizers.py)

## Take it back to your harness

When porting a local chat assistant, keep a small transcript and capture its model revision, template options and final tensor of input IDs. Then run representative tasks to measure output quality. This ferry checks serialization. Sclar and colleagues examined a separate question by evaluating how meaning-preserving formatting choices affected model performance in their experiments. [Prompt-format sensitivity paper](https://arxiv.org/abs/2310.11324)
