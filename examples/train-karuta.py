"""Train and export the ten Firefly Karuta action-token models on CPU.

Requires Python 3.10+ and PyTorch. No dataset downloads or API keys.
python train-karuta.py --out karuta-models.json [--audit full-native-audit.json]
"""

import argparse
import itertools
import json
import math
from pathlib import Path
import torch
from torch import nn

VOCAB = "michi koko dawn dusk leaf bell blue plum poster live open shut unknown move inspect cross wait".split()
WIDTH = 12
SEEDS = range(5)
MODES = ("matching", "mixed")


class Signal(nn.Module):
    def __init__(self):
        super().__init__()
        self.token = nn.Embedding(len(VOCAB), WIDTH)
        self.position = nn.Embedding(10, WIDTH)
        self.norm = nn.LayerNorm(WIDTH)
        self.qkv = nn.Linear(WIDTH, 3 * WIDTH)
        self.proj = nn.Linear(WIDTH, WIDTH)
        self.norm2 = nn.LayerNorm(WIDTH)
        self.up = nn.Linear(WIDTH, 24)
        self.down = nn.Linear(24, WIDTH)
        self.head = nn.Linear(WIDTH, len(VOCAB))

    def forward(self, x):
        h = self.token(x) + self.position(torch.arange(x.shape[1]))
        q, k, v = self.qkv(self.norm(h)).chunk(3, dim=-1)
        scores = q @ k.transpose(-2, -1) / math.sqrt(WIDTH)
        mask = torch.tril(torch.ones((x.shape[1], x.shape[1]), dtype=torch.bool))
        attention = scores.masked_fill(~mask, -torch.inf).softmax(-1)
        h = h + self.proj(attention @ v)
        h = h + self.down(torch.relu(self.up(self.norm2(h))))
        return self.head(h[:, -1]), attention


def decks():
    cases = []
    axes = [
        ("michi", "koko"),
        ("dawn", "dusk"),
        ("leaf", "bell"),
        ("blue", "plum"),
        ("open", "shut"),
        ("unknown", "open", "shut"),
    ]
    for cat, time, mark, color, poster, live in itertools.product(*axes):
        row = [cat, time, mark, color, "poster", poster, "live", live, "move"]
        held = sum(VOCAB.index(x) for x in row[:4]) % 4 == 0
        answer = {"unknown": "inspect", "open": "cross", "shut": "wait"}[live]
        cases.append({"row": row, "target": answer, "held": held})
    return cases


def batch(rows, targets):
    return (
        torch.tensor([[VOCAB.index(t) for t in row] for row in rows]),
        torch.tensor([VOCAB.index(target) for target in targets]),
    )


def fit(cases, mode, seed, probe_x, probe_y):
    torch.manual_seed(seed)
    model = Signal()
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.009)
    rows, targets = [], []
    for case in cases:
        if case["held"]:
            continue
        row = case["row"].copy()
        if mode == "matching" and row[7] != "unknown":
            row[5] = row[7]
        rows.append(row)
        targets.append(case["target"])
    x, y = batch(rows, targets)
    checkpoints = []
    for step in range(161):
        if step in (0, 20, 160):
            with torch.no_grad():
                probs = model(probe_x)[0].softmax(-1)
                assigned = probs.gather(1, probe_y[:, None]).flatten()
                checkpoints.append({"step": step, "targetProb": assigned.tolist()})
        if step == 160:
            break
        optimizer.zero_grad()
        loss = nn.functional.cross_entropy(model(x)[0], y)
        loss.backward()
        optimizer.step()
    return model.eval(), len(rows), len(set(map(tuple, rows))), checkpoints


def build(audit_requested):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    cases = decks()
    all_x, all_y = batch([c["row"] for c in cases], [c["target"] for c in cases])
    book = {
        "vocab": VOCAB,
        "width": WIDTH,
        "torch": str(torch.__version__),
        "steps": 160,
        "cases": cases,
        "models": {},
    }
    audit = {}
    for seed, mode in itertools.product(SEEDS, MODES):
        model, n, unique, checkpoints = fit(cases, mode, seed, all_x, all_y)
        with torch.no_grad():
            logits, attention = model(all_x)
        weights = {k: v.tolist() for k, v in model.state_dict().items()}
        predictions = [VOCAB[i] for i in logits.argmax(-1).tolist()]
        held = [i for i, c in enumerate(cases) if c["held"]]
        conflict = [
            i for i in held if cases[i]["row"][7] not in ("unknown", cases[i]["row"][5])
        ]

        def correct(group):
            return sum(predictions[i] == cases[i]["target"] for i in group)

        mid = f"{mode}-{seed}"
        book["models"][mid] = {
            "seed": seed,
            "mode": mode,
            "trainRows": n,
            "uniqueRows": unique,
            "parameters": sum(p.numel() for p in model.parameters()),
            "checkpoints": checkpoints,
            "weights": weights,
            "held": [correct(held), len(held)],
            "conflict": [correct(conflict), len(conflict)],
            "checks": [
                {
                    "index": i,
                    "logits": logits[i].tolist(),
                    "attention": attention[i, -1].tolist(),
                }
                for i in held
            ],
        }
        if audit_requested:
            audit[mid] = {"logits": logits.tolist(), "attention": attention.tolist()}
        print(
            mid,
            "held",
            correct(held),
            "/",
            len(held),
            "disagreements",
            correct(conflict),
            "/",
            len(conflict),
        )
    return book, audit


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--audit", type=Path)
    args = parser.parse_args()
    book, audit = build(args.audit is not None)
    args.out.write_text(json.dumps(book, separators=(",", ":")) + "\n")
    if args.audit:
        args.audit.write_text(json.dumps(audit, separators=(",", ":")) + "\n")
