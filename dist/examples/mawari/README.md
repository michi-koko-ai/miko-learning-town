# Mawari Lantern Carousel workshop

Run the classroom arithmetic and recording checks from this directory with Node.js.

```sh
node check-turntable.mjs
```

The script exercises the parade orders, common quarter-turn offsets, prefix lengths and explicit checkpoint choices. The carousel treats four tokens per block as a classroom parameter. The provider checkpoint booth assumes one explicit write, one explicit read and an eligible warm menu.

## Reproduce the native measurements

The reference machine uses Apple silicon and Python 3.12. The experiment uses the indicated public model revision and loads its weights locally. The download script validates the required files. The weights and tokenizer need about 185 MB and are subject to the publisher’s terms.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install mlx==0.32.5 mlx-lm==0.32.2 numpy==2.5.5 transformers==5.25.1
.venv/bin/python fetch_model.py /tmp/functiongemma-town
HF_HUB_OFFLINE=1 .venv/bin/python record-positions.py /tmp/functiongemma-town reproduced.json
```

For each parade pair we record the fresh next-token scores, a correct cached prefix and an incorrect equal-length prefix. A fourth path fills an actual cache with the wrong prefix, trims its differing suffix, verifies each cache offset, and executes the requested continuation. We also compare that repair against a separately computed prefix split at the same position. Floating-point chunking can change the measured values. The JSON stores maximum absolute differences over the next-token logits.

For the rotation comparison, the recorder holds the model’s own layer-zero normalized queries and keys fixed, converts them to float32 and applies the native rotary operation. It compares their scaled dot products when both offsets change by five and when only the key offset changes. The Q/K experiment has fixed content. Moving words in a real prompt can also change other activations and causal context.

The ferry record contains the structured messages, the exact strings rendered by the checkpoint’s chat template and both token-ID sequences. It measures serialization. The four-message ferry example does not sample a new model reply.

[Model revision](https://huggingface.co/mlx-community/functiongemma-270m-it-4bit/tree/95c30bf2f45a0145d555808900312ac92a061a2f) · [RoFormer](https://arxiv.org/abs/2104.09864) · [Hugging Face chat templates](https://huggingface.co/docs/transformers/chat_templating) · [vLLM prefix caching](https://docs.vllm.ai/en/stable/design/prefix_caching/).
