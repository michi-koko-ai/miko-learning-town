"""Measure KV reuse in a tiny trained Llama on CPU. No downloads or API key.

Reproduce with Python 3.13, torch==2.7.1 and transformers==4.52.4.
Run python ember_kiln.py for the whole ledger, or add --floor fox --keep 4.
"""

import argparse
import itertools
import json
from importlib.metadata import version

import torch
from transformers import DynamicCache, LlamaConfig, LlamaForCausalLM

VOCAB = "pad order bake plum brush serve wrap pack pear cherry red gold michi koko send fold".split()
WARM = [1, 2, 3, 4]
FLOORS = [
    ("lantern", WARM, [*WARM, 5], "A", "A"),
    ("orchard", WARM, [1, 2, 8, 4, 5], "A", "A"),
    ("fox", WARM, [1, 2, 9, 4, 5], "A", "A"),
    ("mirror", WARM, [*WARM, 5], "A", "B"),
]
ORDERS = {"festival": [*WARM, 5], "basket": [1, 2, 8, 4, 6], "picnic": [1, 2, 8, 4, 7]}
TOLERANCE = 1e-5


def train(seed):
    """Learn one bakery rule. Pear receives a gold seal, plum and cherry a red seal."""
    torch.manual_seed(seed)
    model = LlamaForCausalLM(
        LlamaConfig(
            vocab_size=len(VOCAB),
            hidden_size=24,
            intermediate_size=48,
            num_attention_heads=4,
            num_key_value_heads=2,
            num_hidden_layers=2,
            max_position_embeddings=32,
            attention_dropout=0.0,
            attn_implementation="eager",
        )
    )
    rows = [
        [guest, 2, fruit, 4, finish]
        for guest, fruit, finish in itertools.product((1, 12, 13), (3, 8, 9), (5, 6, 7))
    ]
    targets = torch.tensor([11 if row[2] == 8 else 10 for row in rows])
    inputs = torch.tensor(rows)
    opt = torch.optim.AdamW(model.parameters(), lr=0.006)
    for _ in range(42):
        opt.zero_grad()
        loss = torch.nn.functional.cross_entropy(
            model(inputs, use_cache=False).logits[:, -1], targets
        )
        loss.backward()
        opt.step()
    model.eval()
    with torch.inference_mode():
        assert torch.equal(
            model(inputs, use_cache=False).logits[:, -1].argmax(-1), targets
        )
    return model


@torch.inference_mode()
def bake(model, ids, cache=None):
    """Count token positions entering each layer's actual key projection."""
    positions = []

    def count(module, args):
        positions.append(args[0].shape[1])

    hooks = [
        layer.self_attn.k_proj.register_forward_pre_hook(count)
        for layer in model.model.layers
    ]
    try:
        scores = model(
            torch.tensor([ids]), past_key_values=cache, use_cache=cache is not None
        ).logits[0, -1]
    finally:
        for hook in hooks:
            hook.remove()
    assert positions == [len(ids)] * model.config.num_hidden_layers
    return scores, positions


def prefix(a, b):
    return next(
        (i for i, (old, new) in enumerate(zip(a, b)) if old != new), min(len(a), len(b))
    )


def words(ids):
    return [VOCAB[i] for i in ids]


def logical_bytes(cache):
    return sum(
        t.numel() * t.element_size() for t in cache.key_cache + cache.value_cache
    )


def backing_bytes(cache):
    """Count unique CPU tensor storage buffers referenced by this cache."""
    buffers = {}
    for tensor in cache.key_cache + cache.value_cache:
        storage = tensor.untyped_storage()
        buffers[storage.data_ptr()] = storage.nbytes()
    return sum(buffers.values())


def copy_shelf(cache):
    compact = DynamicCache()
    for layer, (k, v) in enumerate(zip(cache.key_cache, cache.value_cache)):
        compact.update(
            k.clone(memory_format=torch.contiguous_format),
            v.clone(memory_format=torch.contiguous_format),
            layer,
        )
    return compact


def measure(models, name, warm, order, old_model, new_model):
    reference, cold = bake(models[new_model], order)
    limit = min(len(warm), len(order) - 1)
    shared = min(limit, prefix(warm, order)) if old_model == new_model else 0
    options = []
    for keep in range(limit + 1):
        cache = DynamicCache()
        _, prime = bake(models[old_model], warm, cache)
        prime_bytes = logical_bytes(cache)
        cache.crop(keep)
        retained = logical_bytes(cache)
        view_bytes = backing_bytes(cache)
        compact = copy_shelf(cache)
        copy_bytes = backing_bytes(compact)
        assert view_bytes == prime_bytes and copy_bytes == retained
        copied_scores, _ = bake(models[new_model], order[keep:], compact)
        scores, work = bake(models[new_model], order[keep:], cache)
        assert torch.allclose(scores, copied_scores, atol=TOLERANCE, rtol=0)
        delta = (scores - reference).abs()
        worst = int(delta.argmax())
        error = float(delta[worst])
        match = error <= TOLERANCE
        assert match == (keep <= shared), (name, keep, error)
        options.append(
            dict(
                keep=keep,
                prime=prime,
                work=work,
                retained=retained,
                view_backing=view_bytes,
                copy_backing=copy_bytes,
                copy_error=float((scores - copied_scores).abs().max()),
                maximum_error=error,
                worst=VOCAB[worst],
                scores=scores.tolist(),
                winner=VOCAB[int(scores.argmax())],
                match=match,
            )
        )
    return dict(
        id=name,
        warm=words(warm),
        order=words(order),
        old_model=old_model,
        new_model=new_model,
        cold=cold,
        reference=reference.tolist(),
        answer=VOCAB[int(reference.argmax())],
        shared=shared,
        prime_bytes=prime_bytes,
        options=options,
    )


def festival(model):
    """Only one shelf survives between guests. The initial warm tray has already been prepared."""
    records = []
    for sequence in itertools.permutations(ORDERS):
        cache = DynamicCache()
        bake(model, WARM, cache)
        previous = WARM
        steps = []
        for guest in sequence:
            order = ORDERS[guest]
            keep = prefix(previous, order)
            cache.crop(keep)
            scores, work = bake(model, order[keep:], cache)
            reference, _ = bake(model, order)
            assert torch.allclose(scores, reference, atol=TOLERANCE, rtol=0)
            steps.append(
                dict(
                    guest=guest,
                    keep=keep,
                    work=work,
                    winner=VOCAB[int(scores.argmax())],
                )
            )
            previous = order
        records.append(
            dict(
                sequence=list(sequence),
                steps=steps,
                total=sum(s["work"][0] for s in steps),
            )
        )
    return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--floor", choices=[s[0] for s in FLOORS])
    parser.add_argument("--keep", type=int, choices=range(5))
    args = parser.parse_args()
    if (args.floor is None) != (args.keep is None):
        parser.error("Supply --floor and --keep together.")
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    models = {"A": train(18), "B": train(29)}
    floors = [measure(models, *s) for s in FLOORS]
    fox = next(f for f in floors if f["id"] == "fox")
    assert (
        fox["options"][-1]["winner"] == fox["answer"]
        and not fox["options"][-1]["match"]
    )
    records = festival(models["A"])
    assert {r["total"] for r in records} == {5, 7, 9}, records
    result = dict(
        torch=version("torch"),
        transformers=version("transformers"),
        dtype="float32",
        tolerance=TOLERANCE,
        vocabulary=VOCAB,
        floors=floors,
        orders={k: words(v) for k, v in ORDERS.items()},
        routes=records,
    )
    if args.floor:
        floor = next(f for f in floors if f["id"] == args.floor)
        result = dict(
            floor=args.floor,
            reference=floor["reference"],
            trial=floor["options"][args.keep],
        )
    print(json.dumps(result, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
