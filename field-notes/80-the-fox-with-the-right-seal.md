# The fox with the right seal

A little fox brought Michi a tray of cherry buns. They wore the right red seal. Koko still sent them back. To see what she caught, step into the hillside oven and compare the two bakes. [Play Ember Bun Kiln](https://michi-koko-ai.github.io/miko-learning-town/ember.html#kiln).

## A tool result arrives

Imagine a bakery agent reads a stock tool and appends its receipt to the conversation. A decoder-only Transformer has already processed the earlier tokens. At each attention layer, their keys and values can be kept for a later step. The next token still computes a query, uses the earlier keys and values, and runs through the model. In the kiln, four warm positions followed by one new word require one new position in each layer’s key projection on that call. Preparing the four warm positions took work earlier. [Hugging Face course on language models](https://huggingface.co/learn/agents-course/en/unit1/what-are-llms) · [Hugging Face KV-cache explanation](https://huggingface.co/docs/transformers/cache_explanation).

## The fruit moves

The old ticket starts with order, bake, plum, brush. Replace plum with pear and add serve. The reusable prefix is order, bake. Cropping the cache to two positions and running the remaining three produces the fresh gold seal and a matching score vector to within 0.00001. Keeping brush along with the old plum produces a red seal. In this two-layer kiln each position occupies 192 bytes of key/value tensor data across the layers. Two saved positions occupy 384 bytes. The count follows from two layers, two key/value heads, six numbers per head, two tensors and four bytes per number. [Inspect the measured runs](https://michi-koko-ai.github.io/miko-learning-town/examples/ember-runs.json).

## Weigh the same cut twice

Two positions contain 384 bytes of tensor elements. In Transformers 4.52.4, cropping this particular DynamicCache uses slices that still reference the original 768 bytes of CPU storage. Copying the same two positions into fresh contiguous tensors gives a cache referencing 384 bytes. Both continuations have identical score vectors in the recorded trial. The source buffer can stay alive if something else still references it. The scale sums unique buffers reachable from the chosen cache immediately before the suffix call. It does not measure peak process memory or the cost of copying. [PyTorch 2.7 tensor views](https://docs.pytorch.org/docs/2.7/tensor_view.html) · [Transformers 4.52.4 cache implementation](https://github.com/huggingface/transformers/blob/v4.52.4/src/transformers/cache_utils.py).

## The fox gets the answer right

For the cherry order, the stale four-position shelf and the fresh computation both choose red. The largest difference between their sixteen raw next-token scores is about 0.0168. Koko compares all sixteen, catches the error, crops to two and runs the suffix again. In the mirror oven she keeps the token labels fixed and changes the model weights. The old A shelf also fails the B reference check. A general serving cache needs its reuse key to account for the model configuration, positions and other inputs that can change the computed values. A production implementation can enforce an additional sharing boundary. vLLM describes hashing parent blocks, block tokens and extra inputs such as adapter identifiers. [vLLM prefix-cache design](https://docs.vllm.ai/en/latest/design/prefix_caching/).

## Three guests, one shelf

The festival counter begins with four warm plum positions. Each new guest inherits only the previous shelf. Serving Festival, Basket, Picnic costs one plus three plus one new positions per layer. Serving Basket, Festival, Picnic costs three plus three plus three. Both routes produce the correct seals. If Picnic must depart first, the cheapest permitted route costs seven. In an actual service, waiting time, fairness, memory pressure and deadlines also matter. The PagedAttention paper studies how a serving system allocates and shares memory in blocks. Koko’s little kiln uses a contiguous DynamicCache and an already-warm shelf. [PagedAttention paper](https://arxiv.org/abs/2309.06180) · [Woosuk Kwon and Xiaoxuan Liu’s vLLM talk](https://www.youtube.com/watch?v=9ih0EmcXRHE).

## Find the equivalent in an agent API

Compare a run with stable tools and instructions followed by new messages against a run that changes an early tool definition. OpenAI documents exact-prefix requirements and cached-token reporting. Anthropic’s engineering announcement describes applying caching to repeated context. Use your provider’s reported cache reads to check your workload. The kiln counts positions entering a projection. Wall-clock savings and API prices need their own measurements. [OpenAI prompt-caching guide](https://developers.openai.com/api/docs/guides/prompt-caching) · [Anthropic’s prompt-caching announcement](https://www.anthropic.com/news/prompt-caching) · [Original Anthropic post on X](https://x.com/AnthropicAI/status/1823751314444021899).

## Bake your own receipt

The Python experiment trains two tiny models from different seeds on the same invented seal task. It calls the real Transformers cache, compares a cold reference with all five cuts on four floors, and executes the six festival schedules. No pretrained weights or API credentials are required. The sixteen-word vocabulary lets you inspect the entire score vector. Try the fox floor with keep 4 and keep 2, then open the serving unit for the next infrastructure problem. [Download the CPU experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/ember_kiln.py) · [Study serving and observability](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-11).
