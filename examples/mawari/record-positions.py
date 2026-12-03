"""Compare relative rotation and exact-prefix reuse on a pinned local FunctionGemma."""

import argparse
import json
from pathlib import Path
from importlib.metadata import version

import mlx.core as mx
from mlx_lm import load
from mlx_lm.models.cache import make_prompt_cache, trim_prompt_cache
import numpy as np


def cpu(a):
    return np.asarray(a.astype(mx.float32))


def last_logits(model, prefix, rest):
    cache = make_prompt_cache(model)
    model(mx.array([prefix]), cache=cache)
    return cpu(model(mx.array([rest]), cache=cache)[0, -1])


def difference(a, b):
    return float(np.max(np.abs(a - b)))


def measure(model, tokenizer, name_a, name_b, stem):
    before = f"{stem}{name_a} follows {name_b}."
    swapped = f"{stem}{name_b} follows {name_a}."
    ids = tokenizer.encode(before, add_special_tokens=True)
    alternate = tokenizer.encode(swapped, add_special_tokens=True)
    assert len(ids) == len(alternate), (before, ids, alternate)
    suffix = tokenizer.encode(" Who leads?", add_special_tokens=False)
    assert ids != alternate and suffix
    fresh = cpu(model(mx.array([ids + suffix]))[0, -1])
    right = last_logits(model, ids, suffix)
    wrong = last_logits(model, alternate, suffix)
    swap_fresh = cpu(model(mx.array([alternate + suffix]))[0, -1])
    shared = next(i for i, (old, new) in enumerate(zip(alternate, ids)) if old != new)
    trimmed_cache = make_prompt_cache(model)
    model(mx.array([alternate]), cache=trimmed_cache)
    trim_count = len(alternate) - shared
    assert trim_prompt_cache(trimmed_cache, trim_count) == trim_count
    assert all(layer_cache.offset == shared for layer_cache in trimmed_cache)
    rest = ids[shared:] + suffix
    trimmed = cpu(model(mx.array([rest]), cache=trimmed_cache)[0, -1])
    from_shared = last_logits(model, ids[:shared], rest)
    retained_error = difference(trimmed, from_shared)
    assert retained_error < 1.0, retained_error
    cached_delta, swapped_delta = difference(fresh, right), difference(fresh, wrong)
    assert swapped_delta > cached_delta, (cached_delta, swapped_delta)

    # Give both runs exactly the same unrotated learned vectors from layer zero.
    layer = model.model.layers[0]
    attention = layer.self_attn
    embed = model.model.embed_tokens(mx.array([ids]))
    embed = embed * mx.array(model.args.hidden_size**0.5, mx.bfloat16).astype(
        embed.dtype
    )
    norm = layer.input_layernorm(embed)
    q = (
        attention.q_proj(norm)
        .reshape(1, len(ids), attention.n_heads, -1)
        .transpose(0, 2, 1, 3)
    )
    k = (
        attention.k_proj(norm)
        .reshape(1, len(ids), attention.n_kv_heads, -1)
        .transpose(0, 2, 1, 3)
    )
    q = attention.q_norm(q).astype(mx.float32)
    k = attention.k_norm(k).astype(mx.float32)

    def scores(q_offset, k_offset):
        qr = attention.rope(q, offset=q_offset)
        kr = attention.rope(k, offset=k_offset)
        return cpu(qr @ kr.transpose(0, 1, 3, 2) * attention.scale)

    baseline = scores(0, 0)
    common_shift = difference(baseline, scores(5, 5))
    one_shift = difference(baseline, scores(0, 5))
    assert common_shift < 0.002 and one_shift > common_shift + 0.05
    return {
        "prefix": before,
        "differentPrefix": swapped,
        "ids": ids,
        "differentIds": alternate,
        "commonTokens": shared,
        "trimmedTokens": trim_count,
        "differentTokens": tokenizer.convert_ids_to_tokens(alternate),
        "suffixIds": suffix,
        "tokens": tokenizer.convert_ids_to_tokens(ids),
        "logitsMaxAbs": {
            "correctCacheVsFresh": cached_delta,
            "trimmedVsFresh": difference(trimmed, fresh),
            "trimmedVsSameSplit": retained_error,
            "wrongCacheVsFresh": swapped_delta,
            "wrongCacheVsItsOwnFresh": difference(wrong, swap_fresh),
        },
        "scaledQKMaxAbs": {
            "shiftBothFive": common_shift,
            "onlyShiftKeysFive": one_shift,
        },
        "unshiftedLastQueryScores": baseline[0, :, -1, :].round(6).tolist(),
    }


def format_tickets(tokenizer):
    schema = {
        "type": "function",
        "function": {
            "name": "read_gate",
            "description": "Read the departure gate for a ferry.",
            "parameters": {
                "type": "object",
                "properties": {"ferry": {"type": "string"}},
                "required": ["ferry"],
            },
        },
    }

    def ticket(gate):
        turns = [
            {
                "role": "developer",
                "content": "You are a model that can do function calling with the following functions",
            },
            {"role": "user", "content": "Where does the blue ferry depart?"},
            {
                "role": "assistant",
                "tool_calls": [
                    {
                        "type": "function",
                        "function": {
                            "name": "read_gate",
                            "arguments": {"ferry": "blue"},
                        },
                    }
                ],
            },
            {"role": "tool", "name": "read_gate", "content": {"gate": gate}},
        ]
        text = tokenizer.apply_chat_template(
            turns, tools=[schema], tokenize=False, add_generation_prompt=True
        )
        ids = tokenizer.encode(text, add_special_tokens=False)
        return {
            "turns": turns,
            "text": text,
            "ids": ids,
            "tokens": tokenizer.convert_ids_to_tokens(ids),
        }

    a, b = ticket("Willow"), ticket("Cedar")
    shared = next(i for i, (x, y) in enumerate(zip(a["ids"], b["ids"])) if x != y)
    assert "Willow" in a["text"] and "Cedar" in b["text"]
    return {"first": a, "second": b, "commonTokens": shared}


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("checkpoint")
    p.add_argument("output", type=Path)
    args = p.parse_args()
    model, tokenizer = load(args.checkpoint)
    pairs = [
        ("Michi", "Koko", ""),
        ("Red", "Blue", "Today, "),
        ("Mina", "Hana", "On Bakery Lane, "),
    ]
    records = [measure(model, tokenizer, *pair) for pair in pairs]
    payload = {
        "model": "mlx-community/functiongemma-270m-it-4bit",
        "revision": "95c30bf2f45a0145d555808900312ac92a061a2f",
        "mlx": version("mlx"),
        "mlx-lm": version("mlx-lm"),
        "records": records,
        "tickets": format_tickets(tokenizer),
    }
    args.output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")
    for r in records:
        print(r["prefix"], r["logitsMaxAbs"], r["scaledQKMaxAbs"])
