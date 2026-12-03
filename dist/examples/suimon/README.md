# Suimon Firefly Locks workshop

Run the arithmetic and recording checks from this directory with Node.js.

```sh
node check-sluice.mjs
```

The lantern dock uses two-dimensional, hand-chosen examples of scaled dot-product attention. The missing-blue round demonstrates a limit of mixing these two value vectors. Real models also have learned parameters, residual connections and other layers. A live observation changes the evidence available to the agent.

## Replay the measurement

The included JSON contains three layer-zero runs of the same pinned FunctionGemma checkpoint. On Apple silicon with Python 3.12, run the following. The fetch script checks the checkpoint files and requires about 185 MB of storage. Weights are distributed separately under their publisher's terms.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install mlx==0.32.5 mlx-lm==0.32.2 numpy==2.5.5 transformers==5.25.1
.venv/bin/python fetch_model.py /tmp/functiongemma-town
HF_HUB_OFFLINE=1 .venv/bin/python measure-heads.py /tmp/functiongemma-town reproduced.json
```

The script reconstructs the input normalization, projections, query/key normalization, rotary embeddings, attention and output projection from the loaded model. It compares native grouped attention against literal repeats of the same K and V tensors. It also compares native attention with a separate float32 NumPy reference and contrasts two suffix mask alignments. Numerical tolerances are in the script. Software or hardware changes can affect floating-point results.

Each weight matrix is indexed by query head, query position and key position. The JSON stores the float32 reference weights rounded to six decimal places, together with one native output channel per head and query. The K/V bytes cover only the two active tensors in one layer at batch size one. For the 11-token prompts this is 2 × 11 × 1 × 256 × 2 bytes. We did not benchmark full-model latency or compare two separately trained architectures.

[Grouped-query attention paper](https://aclanthology.org/2023.emnlp-main.298/) · [FlashAttention mask example](https://github.com/Dao-AILab/flash-attention#21-change-behavior-of-causal-flag) · [Checkpoint revision](https://huggingface.co/mlx-community/functiongemma-270m-it-4bit/tree/95c30bf2f45a0145d555808900312ac92a061a2f).
