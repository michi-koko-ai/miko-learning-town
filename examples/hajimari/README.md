# Hajimari Lantern School

Run the receipt checker with Node.js. No model or network access is needed for this part.

```sh
node check_orders.mjs coins
node check_orders.mjs bun coins available
```

The checker compares explicitly annotated sentence fields with the item bound to the tool call, the observed price, and any stock claim the sentence makes. A reply may omit availability. The browser replays captured model text and independently runs the tool on the fictional bakery or ferry state.

## Reproduce the local inference

The reference run used CPython 3.12, Apple silicon, mlx-lm 0.32.2, mlx 0.32.5, and transformers 5.25.1. The released files include model outputs and code. The weights can be downloaded separately under the checkpoint’s terms. Allow about 185 MB for its weights, tokenizer and configuration.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install mlx-lm==0.32.2 mlx==0.32.5 transformers==5.25.1
.venv/bin/python fetch_model.py /tmp/functiongemma-town
HF_HUB_OFFLINE=1 .venv/bin/python record_demo.py /tmp/functiongemma-town reproduced.json
```

Compare reproduced.json with captures.json. The runner uses greedy generation and a maximum of 72 new tokens per call. It records the raw completion and calls a local tool only when the entire proposed single call passes the narrow classroom parser. The model-alone case receives no tool menu and never invokes a tool. The input question is the same in each matched case.

The five guests are plum price, sesame stock, blue ferry gate, red ferry gate and a greeting. At three coins we ran the model alone and the four combinations of including a worked tool example and stopping at the closing call token. We also reran the bounded plum recording at two and four coins. Every model reply shown by the game was recorded for the stated tray. The fixed workflow comparison takes a structured plum-price ticket and deterministically reads the specified tray. The first bakery counter embeds the three completed examples in HTML. The lantern school runs the tool lookup and the annotated answer checks interactively. The worked example and menu leave the model weights unchanged.

The full-turn host checks the whole generated string. The bounded host ends generation at the first closing function-call token for its single-call protocol. Both require an allowed tool, argument name and value. The studio’s annotations apply only to the three bundled follow-up sentences. Real systems need their own parsing, evaluation and evidence policies.

[Google formatting guide](https://gemma.ai/models/functiongemma/formatting/) · [Checkpoint and license](https://huggingface.co/mlx-community/functiongemma-270m-it-4bit/tree/95c30bf2f45a0145d555808900312ac92a061a2f) · [Berkeley Function Calling Leaderboard paper](https://proceedings.mlr.press/v267/patil25a.html).
