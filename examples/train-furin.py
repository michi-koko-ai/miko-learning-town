"""Train the Furin School distance metric on generated scores. Requires PyTorch on CPU.
python train-furin.py --out furin-model.json
"""

import argparse
import itertools
import json
import random
from pathlib import Path

import torch

MOTIFS = [(3, 2), (-2, -3), (4, -2), (-3, 4)]
MAPS = list(itertools.permutations(range(4)))


def features(song):
    first, second, start, tempo = song
    return [first / 4, second / 4, start / 4, tempo / 15]


def shifts(seed, count, training):
    rng = random.Random(seed)
    maps = [p for i, p in enumerate(MAPS) if (i % 4 != 0) == training]

    def song(k):
        return [*MOTIFS[k], rng.randrange(-18, 19), rng.randrange(50, 181)]

    cases = []
    for _ in range(count):
        mapping = rng.choice(maps)
        k = rng.randrange(4)
        order = rng.sample(range(4), 4)
        examples = [{"song": song(j), "bell": mapping[j]} for j in order]
        cases.append(dict(examples=examples, query=song(k), target=mapping[k]))
    return cases


def tensors(cases):
    return (
        torch.tensor([[features(e["song"]) for e in c["examples"]] for c in cases]),
        torch.tensor([[e["bell"] for e in c["examples"]] for c in cases]),
        torch.tensor([features(c["query"]) for c in cases]),
        torch.tensor([c["target"] for c in cases]),
    )


def logits(batch, coefficients):
    examples, labels, queries, _ = batch
    scores = -((examples - queries[:, None]).square() * coefficients).sum(-1)
    return torch.zeros_like(scores).scatter(1, labels, scores)


def build():
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    train = tensors(shifts(17, 384, True))
    cases = shifts(91, 240, False)
    test = tensors(cases)
    log_weights = torch.zeros(4, requires_grad=True)
    optimizer = torch.optim.Adam([log_weights], lr=0.08)
    for _ in range(130):
        loss = torch.nn.functional.cross_entropy(
            logits(train, log_weights.exp()), train[-1]
        )
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    weights = log_weights.detach().exp()
    report = {}
    for name, metric in [("initial", torch.ones(4)), ("learned", weights)]:
        scores = logits(test, metric)
        report[name] = int((scores.argmax(-1) == test[-1]).sum())
        for case, row in zip(cases, scores.tolist()):
            case[name] = row
    print("Held-out performances:", report, "of", len(cases))
    return dict(
        torch=str(torch.__version__),
        weights=weights.tolist(),
        steps=130,
        train=384,
        trainingMaps=18,
        heldMaps=6,
        report=report,
        cases=cases,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(build(), separators=(",", ":")) + "\n")
