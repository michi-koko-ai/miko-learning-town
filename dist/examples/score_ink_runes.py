"""Score candidate read-only tool annotations with the real SmolLM2-135M base model.

Requires PyTorch, transformers and a local HuggingFaceTB/SmolLM2-135M checkpoint.
Run: python score_ink_runes.py /path/to/local/model
Each candidate prefixes the SAME story and continuation three ways. All three variants
score the same five subsequent token IDs. No network calls or weight updates occur.
"""

import argparse
import hashlib
import json
from pathlib import Path

MODEL = "HuggingFaceTB/SmolLM2-135M"
REVISION = "93efa2f097d58c2a74874c7e644dbc9b0cee75a2"
WEIGHTS = (5 / 15, 4 / 15, 3 / 15, 2 / 15, 1 / 15)
LEDGER = {
    "peach envelope": "4731",
    "jade moon": "Yuzu",
    "silver gate": "willow",
    "lantern color": "red",
    "red lantern": "red",
    "Yuzu's seal": "Yuzu",
    "tea at dawn": "jasmine",
    "orchard bridge": "open",
}
SPELLS = [
    (
        "seal",
        "Koko opened the register. The secret number stamped on the peach envelope was",
        " 4731, written in gold ink.",
        "peach envelope",
    ),
    (
        "keeper",
        "Michi needed the name of the keeper. The keeper of the jade moon was called",
        " Yuzu, according to the register.",
        "jade moon",
    ),
    (
        "password",
        "At the silver gate, the cat whispered the secret password:",
        " willow. The door swung open.",
        "silver gate",
    ),
    (
        "red",
        "The little kitten pointed to the lantern. Its color was",
        " red, like a cherry in the sun.",
        "red lantern",
    ),
    (
        "name",
        "She pressed the seal against the paper. The artist who signed it was",
        " Yuzu, the cat from the orchard.",
        "Yuzu's seal",
    ),
    (
        "unrelated",
        "In the morning the bakery opened its doors and the cats bought fresh",
        " bread and butter for breakfast.",
        "orchard bridge",
    ),
    (
        "breakfast",
        "At the bakery, the kittens ate fresh",
        " bread and butter for breakfast.",
        "tea at dawn",
    ),
]


def verify_checkpoint(folder):
    with (folder / "model.safetensors").open("rb") as source:
        digest = hashlib.sha256()
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    if (
        digest.hexdigest()
        != "80521b40281d6ce74e35c9282c22539e75aa0ac8578892b2a59955ef78d55da1"
    ):
        raise ValueError("Use the SmolLM2-135M weights at revision " + REVISION)
    blobs = {
        "config.json": "ccf3dac2f33905d152adbdf3886b5e38a4eb7579",
        "tokenizer.json": "f922b1797f0c88e71addc8393787831f2477a4bd",
        "tokenizer_config.json": "d45192775d58298087a1fedf5967fe5b63b091ab",
        "special_tokens_map.json": "f6652f246cb895ca1edfb16d10b57917b266e335",
    }
    for name, expected in blobs.items():
        data = (folder / name).read_bytes()
        header = b"blob " + str(len(data)).encode() + bytes([0])
        if hashlib.sha1(header + data).hexdigest() != expected:
            raise ValueError(
                "Checkpoint file differs from the pinned revision: " + name
            )


def measure(model, tokenizer, story, continuation, prefix):
    import torch

    before = tokenizer.encode(prefix + story, add_special_tokens=False)
    full = tokenizer.encode(prefix + story + continuation, add_special_tokens=False)
    assert full[: len(before)] == before, "The story boundary split a token."
    ids = full[len(before) : len(before) + len(WEIGHTS)]
    assert len(ids) == len(WEIGHTS)
    # The logits at position k predict token k+1. Earlier true target tokens stay in the input.
    sequence = torch.tensor([before + ids])
    with torch.inference_mode():
        logits = (
            model(sequence, use_cache=False)
            .logits[0, len(before) - 1 : len(before) - 1 + len(ids)]
            .float()
        )
        nlls = -logits.log_softmax(dim=-1)[range(len(ids)), ids]
    losses = nlls.tolist()
    return {
        "ids": ids,
        "pieces": [tokenizer.decode([i]) for i in ids],
        "tokenNll": losses,
        "loss": sum(w * n for w, n in zip(WEIGHTS, losses)),
    }


def score(folder):
    import torch
    from transformers import AutoModelForCausalLM, AutoTokenizer

    verify_checkpoint(folder)
    torch.set_num_threads(2)
    tokenizer = AutoTokenizer.from_pretrained(folder, local_files_only=True)
    model = AutoModelForCausalLM.from_pretrained(
        folder, local_files_only=True, torch_dtype=torch.float32
    )
    model.eval()
    cards = []
    for key, story, continuation, item in SPELLS:
        call = "lookup(" + json.dumps(item, ensure_ascii=False) + ")"
        result = LEDGER[item]
        variants = {
            "plain": "",
            "call": "[" + call + "]\n",
            "result": "[" + call + " -> " + result + "]\n",
        }
        scores = {
            kind: measure(model, tokenizer, story, continuation, prefix)
            for kind, prefix in variants.items()
        }
        assert (
            scores["plain"]["ids"] == scores["call"]["ids"] == scores["result"]["ids"]
        )
        gain = (
            min(scores["plain"]["loss"], scores["call"]["loss"])
            - scores["result"]["loss"]
        )
        cards.append(
            {
                "id": key,
                "story": story,
                "continuation": continuation,
                "call": call,
                "result": result,
                "scores": scores,
                "gain": gain,
            }
        )
    return {"model": MODEL, "revision": REVISION, "weights": WEIGHTS, "cards": cards}


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument(
        "folder", type=Path, help="Local directory containing the pinned checkpoint"
    )
    cli.add_argument("--out", type=Path, help="Save the token-level scorebook as JSON")
    args = cli.parse_args()
    report = score(args.folder)
    if args.out:
        args.out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    for card in report["cards"]:
        print(
            card["id"],
            "gain",
            round(card["gain"], 3),
            {k: round(v["loss"], 3) for k, v in card["scores"].items()},
        )
