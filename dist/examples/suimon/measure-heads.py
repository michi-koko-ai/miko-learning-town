"""Measure one genuine attention layer and independently replay its head grouping."""

import argparse
import json
from importlib.metadata import version
from pathlib import Path
import mlx.core as mx
from mlx_lm import load
import numpy as np


def cpu(tensor):
    return np.asarray(tensor.astype(mx.float32))


def error(actual, expected):
    return round(float(np.max(np.abs(cpu(actual) - cpu(expected)))), 8)


def measure(model, tokenizer, prompt):
    ids = tokenizer.encode(prompt, add_special_tokens=True)
    length = len(ids)
    layer = model.model.layers[0]
    attn = layer.self_attn
    h = model.model.embed_tokens(mx.array([ids]))
    h = h * mx.array(model.args.hidden_size**0.5, mx.bfloat16).astype(h.dtype)
    x = layer.input_layernorm(h)
    q = attn.q_proj(x).reshape(1, length, attn.n_heads, -1).transpose(0, 2, 1, 3)
    k = attn.k_proj(x).reshape(1, length, attn.n_kv_heads, -1).transpose(0, 2, 1, 3)
    v = attn.v_proj(x).reshape(1, length, attn.n_kv_heads, -1).transpose(0, 2, 1, 3)
    q = attn.rope(attn.q_norm(q))
    k = attn.rope(attn.k_norm(k))
    repeats = attn.n_heads // attn.n_kv_heads
    mask = mx.arange(length)[:, None] >= mx.arange(length)[None, :]

    def attend(query, keys, values, allowed):
        return mx.fast.scaled_dot_product_attention(
            query, keys, values, scale=attn.scale, mask=allowed
        )

    grouped = attend(q, k, v, mask)
    tiled = attend(
        q, mx.repeat(k, repeats, axis=1), mx.repeat(v, repeats, axis=1), mask
    )
    projected = attn.o_proj(grouped.transpose(0, 2, 1, 3).reshape(1, length, -1))
    original = attn(x, mask=mask)
    kernel = error(grouped, tiled)
    reconstruction = error(projected, original)
    assert kernel < 0.04 and reconstruction < 0.04, (kernel, reconstruction)
    q32, k32, v32 = map(cpu, [q, k, v])
    score = q32 @ np.swapaxes(np.repeat(k32, repeats, axis=1), -1, -2) * attn.scale
    score = np.where(np.asarray(mask), score, -np.inf)
    weights = np.exp(score - score.max(axis=-1, keepdims=True))
    weights /= weights.sum(axis=-1, keepdims=True)
    out = weights @ np.repeat(v32, repeats, axis=1)
    ref_error = round(float(np.max(np.abs(cpu(grouped) - out))), 8)
    native32 = attend(
        q.astype(mx.float32), k.astype(mx.float32), v.astype(mx.float32), mask
    )
    err32 = float(np.max(np.abs(cpu(native32) - out)))
    np.testing.assert_allclose(cpu(native32), out, rtol=1e-5, atol=3e-4)
    chunk = 2
    suffix = q[:, :, -chunk:, :]
    bottom = mask[-chunk:, :]
    top = mask[:chunk, :]
    offset_error = error(attend(suffix, k, v, bottom), grouped[:, :, -chunk:, :])
    wrong_error = error(attend(suffix, k, v, top), grouped[:, :, -chunk:, :])
    suffix32 = suffix.astype(mx.float32)
    aligned32 = attend(suffix32, k.astype(mx.float32), v.astype(mx.float32), bottom)
    wrong32 = attend(suffix32, k.astype(mx.float32), v.astype(mx.float32), top)
    np.testing.assert_allclose(
        cpu(aligned32), out[:, :, -chunk:, :], rtol=1e-5, atol=3e-4
    )
    assert error(wrong32, native32[:, :, -chunk:, :]) > 1
    return {
        "prompt": prompt,
        "ids": ids,
        "tokens": tokenizer.convert_ids_to_tokens(ids),
        "qShape": list(q.shape),
        "kvShape": list(k.shape),
        "activationDtype": str(k.dtype),
        "kvBytes": k.nbytes + v.nbytes,
        "tiledKvBytes": repeats * (k.nbytes + v.nbytes),
        "maxAbsError": {
            "repeat": kernel,
            "layer": reconstruction,
            "numpyFloat32": round(err32, 8),
            "originalVsFloat32Reference": ref_error,
            "alignedFloat32Suffix": error(aligned32, native32[:, :, -chunk:, :]),
            "originalAlignedSuffix": offset_error,
            "misalignedSuffix": wrong_error,
        },
        "weights": np.round(weights[0].astype(np.float64), 6).tolist(),
        "firstOutputChannel": np.round(
            cpu(grouped)[0, :, :, 0].astype(np.float64), 6
        ).tolist(),
        "acceptedPositions": [
            np.flatnonzero(row).tolist() for row in np.asarray(bottom)
        ],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("checkpoint", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    model, tokenizer = load(str(args.checkpoint))
    records = [
        measure(model, tokenizer, s)
        for s in [
            "Michi saw plum. Koko saw sesame.",
            "Michi saw sesame. Koko saw plum.",
            "Plum tray: two coins. Sesame tray: four coins.",
        ]
    ]
    result = {
        "model": "mlx-community/functiongemma-270m-it-4bit",
        "revision": "95c30bf2f45a0145d555808900312ac92a061a2f",
        "layer": 0,
        "libraries": {
            p: version(p) for p in ["mlx", "mlx-lm", "numpy", "transformers"]
        },
        "records": records,
    }
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    for r in records:
        print(
            r["tokens"],
            r["qShape"],
            r["kvShape"],
            r["kvBytes"],
            r["tiledKvBytes"],
            r["maxAbsError"],
            flush=True,
        )
