# The menu inside the cloth

Fig asks what was in Monday’s festival bento. Michi has two paper menus. Monday says plum rice. Tuesday says corn rice. If she wraps the newest slip in her furoshiki and sends it across the counter, what could Koko responsibly tell Fig? Try it in the token quest. After two practice moves, the cloth, shelf and three guest orders open. [Walk to the bento lesson](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/index.html%23play%2Fq03).

## Beginner · what fits?

The pouch has a budget of 28 game tokens. The guest’s question takes six. One menu takes eight. Michi saves twelve for the reply. The packet uses 26. Two menus would need 34, so the knot stays open. These are supplied teaching costs. A production harness measures the actual model input, including its message format, and applies the selected model’s limits. Hugging Face’s agents course shows how message roles and model-specific chat templates affect the input. [Messages and special tokens](https://huggingface.co/learn/agents-course/en/unit1/messages-and-special-tokens).

## Intermediate · what reached Koko?

Pack Monday’s menu for Suzu, who asked about Tuesday. Unwrap it. Koko receives the question about Tuesday and a slip that says Monday was plum. A reply of “corn” might happen to match Tuesday’s actual dish, but the packet supplies no support for it. Ask the cook. Koko’s response is honest. Michi can still find the Tuesday menu and repack. You have just isolated two different jobs. Michi chooses evidence and Koko answers from it. [Anthropic on selecting context for agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) · [Stanford CS224N question-answering lecture slides](https://cs224n.stanford.edu/slides_w25/cs224n-2025-lecture13-QA.pdf).

## Advanced · when does the older slip win?

Give Fig the Monday slip for the Monday order. Its age is appropriate because the request is historical. A support agent answering a question about a refund could similarly need the policy in effect when the customer bought the item. Zhang and Choi’s SituatedQA studies questions whose answers depend on circumstances such as time and place. [SituatedQA paper](https://aclanthology.org/2021.emnlp-main.586/) · [Authors’ EMNLP presentation](https://aclanthology.org/2021.emnlp-main.586.mp4).

## Expert · what can the reader know?

Nori asks about Wednesday. Both shelf records describe earlier days. Fill the packet or leave the menu space empty. Koko should ask the cook for Wednesday’s record. She can say what the available evidence covers. Wednesday’s actual filling remains unknown. Rajpurkar, Jia and Liang constructed questions that look answerable even though the passage lacks the answer. The bento game borrows that distinction for a much smaller closed shelf. [SQuAD 2.0 paper](https://aclanthology.org/P18-2124/) · [Authors’ ACL presentation](https://aclanthology.org/P18-2124.mp4).

## Run the counter yourself

Save the JavaScript file and run `node furoshiki.js`. It prints all twelve combinations of three requests and four possible packs. Inspect `wrap` for the budget, `read` for the evidence inside the packet and `judge` for the guest’s delivery rule. The town uses a deterministic reader for this exercise. You choose the reply when you play. [Download the runnable packet rules](https://michi-koko-ai.github.io/miko-learning-town/examples/furoshiki.js) · [Beginner study unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-01).
