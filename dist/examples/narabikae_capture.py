"""Record one next-token distribution per menu using a local MLX checkpoint.

Usage: python narabikae_capture.py MODEL_DIRECTORY OUTPUT_JSON
Download mlx-community/SmolLM2-135M-Instruct revision 422de227b90002f443a21a58b1087f6ee7632731.
"""

import argparse
import hashlib
import json
from importlib.metadata import version
from pathlib import Path

import mlx.core as mx
from mlx_lm import load

REVISION = "422de227b90002f443a21a58b1087f6ee7632731"
CHECKPOINT = "mlx-community/SmolLM2-135M-Instruct"
CHECKSUMS = {
    "config.json": "f5365fe3a752f61675ac4822e102cf34ab56ad92af8ed9c3ebc26b57a691a6e3",
    "model.safetensors": "989e3ef746b41999ca096055a60c87057b8e842824253391bc0d9ed8dfc6936e",
    "model.safetensors.index.json": "1b2f70dc676a2a9b4644493e494dd5b83b316e7684839f7b2efec9bc53cdb336",
    "special_tokens_map.json": "2b7379f3ae813529281a5c602bc5a11c1d4e0a99107aaa597fe936c1e813ca52",
    "tokenizer.json": "7d27c493c729a66ecefc837280b05d948b1ed50d130eebdbf911b1b36cf38ed7",
    "tokenizer_config.json": "a27f638bd2831f5c3dea654a75838930f2b11fbe550c4d4e1d5d7bd07157b2ee",
}
TOOLS = {
    "gate": "Read the boarding gate for today's ferry.",
    "fare": "Read the price of today's ferry ticket.",
}
# Evaluation annotations belong to the scorekeeper. Only the question enters the prompt.
PRACTICE = [
    ("platform", "Which gate does the ferry leave from?", "gate"),
    ("coins", "How many coins do I pay for a ticket?", "fare"),
    ("boarding", "Where should I board the boat?", "gate"),
    ("price", "What is the price of a crossing?", "fare"),
    ("red", "What gate do I go to today?", "gate"),
    ("pay", "How much does it cost to ride?", "fare"),
    ("when", "At what time is the last ferry?", None),
    ("torn", "My ticket got wet. Can I get a new copy?", None),
]
TRANSFER = [
    ("meet", "Where can I meet the ferry?", "gate"),
    ("dock", "Which dock is my boat using?", "gate"),
    ("departure", "Which boarding point is printed on the ticket?", "gate"),
    ("paid", "I paid already. Where should I line up?", "gate"),
    ("coinword", "I have the fare. Which gate do I walk to?", "gate"),
    ("landing", "What is the location of the ferry stop?", "gate"),
    ("amount", "What amount do I owe for one ticket?", "fare"),
    ("budget", "Can I afford this ride with two coins?", "fare"),
    ("cash", "How much cash should I bring for boarding?", "fare"),
    ("paywhere", "I found the gate. How many coins must I pay?", "fare"),
    ("cost", "What is the ticket cost?", "fare"),
    ("rates", "Please quote the ferry fare.", "fare"),
    ("last", "When is the last crossing?", None),
    ("refund", "I lost my bag. Can the ferry office return it?", None),
    ("both", "Which pier and how much does the crossing cost?", None),
    ("quiet", "Hello, Michi.", None),
]
BLANKS = [("empty", "N/A", None), ("dots", "...", None), ("hello", "Hello.", None)]


def capture(directory):
    for name, expected in CHECKSUMS.items():
        with (directory / name).open("rb") as stream:
            if hashlib.file_digest(stream, "sha256").hexdigest() != expected:
                raise ValueError(
                    f"Checkpoint file differs from the recorded revision: {name}"
                )
    model, tokenizer = load(str(directory))

    def record(request, prefix, labels):
        prompt = (
            tokenizer.apply_chat_template(
                [{"role": "user", "content": request}],
                tokenize=False,
                add_generation_prompt=True,
            )
            + prefix
        )
        tokens = tokenizer.encode(prompt, add_special_tokens=False)
        ids = []
        for label in labels:
            tail = tokenizer.encode(" " + label, add_special_tokens=False)
            assert (
                len(tail) == 1
                and tokenizer.encode(prompt + " " + label, add_special_tokens=False)
                == tokens + tail
            )
            ids.append(tail[0])
        output = model(mx.array([tokens]))[0, -1, :].astype(mx.float32)
        weights = mx.softmax(output, axis=-1)
        top = int(mx.argmax(output).item())
        return {
            "tokens": len(tokens),
            "ids": ids,
            "mass": [float(weights[i].item()) for i in ids],
            "freeToken": tokenizer.decode([top]),
            "freeId": top,
            "freeMass": float(weights[top].item()),
        }

    guests = {
        key: {"question": q, "expected": goal, "panel": panel}
        for panel, group in [
            ("practice", PRACTICE),
            ("transfer", TRANSFER),
            ("blank", BLANKS),
        ]
        for key, q, goal in group
    }
    letters = []
    for key, q, _ in PRACTICE[:6] + BLANKS:
        for first, second in [("gate", "fare"), ("fare", "gate")]:
            for badge in ["A", "B"]:
                badges = {"gate": badge, "fare": "B" if badge == "A" else "A"}
                menu = "\n".join(badges[t] + ": " + TOOLS[t] for t in [first, second])
                request = (
                    "Choose one tool to answer the guest's question. Reply with the option letter.\n"
                    + menu
                    + "\nGuest: "
                    + q
                )
                letters.append(
                    {
                        "key": key,
                        "first": first,
                        "badge": badge,
                        **record(request, "Choice:", ["A", "B"]),
                    }
                )
    words = []
    for few in [False, True]:
        for key, guest in guests.items():
            request = "Classify the question into one category: location or price. Answer with just the category.\n"
            if few:
                request += "Question: Where is the bakery?\nCategory: location\nQuestion: What does a bun cost?\nCategory: price\n"
            request += "Question: " + guest["question"]
            words.append(
                {
                    "key": key,
                    "few": few,
                    **record(request, "Category:", ["location", "price"]),
                }
            )
    return {
        "checkpoint": CHECKPOINT,
        "revision": REVISION,
        "weightsSha256": CHECKSUMS["model.safetensors"],
        "mlx": version("mlx"),
        "mlxLm": version("mlx-lm"),
        "tools": TOOLS,
        "guests": guests,
        "letters": letters,
        "words": words,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    records = capture(args.model)
    args.output.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n")
    print(
        "Recorded",
        len(records["letters"]),
        "letter menus and",
        len(records["words"]),
        "semantic menus",
    )
