"""Independently compare the shipped JS learner to vectorized NumPy gradients."""
import json
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1] / "dist" / "examples"
RAW = json.loads((ROOT / "daruma-digits.json").read_text())


def records(split):
    features, labels = [], []
    for label, group in enumerate(RAW[split]):
        for _, ink in group:
            features.append([(ord(c) - 65) / 16 for c in ink] + [1.0])
            labels.append(label)
    return np.array(features), np.array(labels)


def ordering(count, seed):
    indices = list(range(count))
    for i in range(count - 1, 0, -1):
        seed = (1664525 * seed + 1013904223) % 2**32
        j = (seed * (i + 1)) // 2**32
        indices[i], indices[j] = indices[j], indices[i]
    return indices


def fit(start, current, stored):
    x, y = records("train")
    weights = start.copy()
    update = 0
    for epoch in range(6):
        for index in ordering(len(current), 271 + epoch):
            rows = [current[index]]
            if stored:
                rows.append(stored[update % len(stored)])
            logits = x[rows] @ weights.T
            exps = np.exp(logits - logits.max(axis=1, keepdims=True))
            gradient = exps / exps.sum(axis=1, keepdims=True) - np.eye(4)[y[rows]]
            weights -= 0.05 * gradient.T @ x[rows] / len(rows)
            update += 1
    return weights


def confusion(weights, split):
    x, y = records(split)
    prediction = (x @ weights.T).argmax(axis=1)
    return np.bincount(4 * y + prediction, minlength=16).reshape(4, 4).tolist()


def main():
    a = {row for group in RAW["train"] for row, _ in group}
    b = {row for group in RAW["practice"] for row, _ in group}
    assert len(a) == 384 and len(b) == 128 and a.isdisjoint(b)
    assert [len(c) for c in RAW["exam"]] == [178, 182, 177, 183]
    morning = fit(np.zeros((4, 65)), range(192), [])
    initial = confusion(morning, "practice")
    for slots in ([], [0, 1, 2, 3], [0, 4], [1, 2, 5, 7], [7, 2, 1, 5]):
        indices = [[0, 1, 2, 3, 96, 97, 98, 99][s] for s in sorted(slots)]
        final = fit(morning, range(192, 384), indices)
        result = json.loads(subprocess.check_output(
            ["node", str(ROOT / "daruma_lab.mjs"), *map(str, slots)], text=True
        ))
        assert initial == result["before"]["matrix"]
        for name in ("practice", "exam"):
            assert confusion(final, name) == result[name]["matrix"]
    print("PASS independent NumPy softmax updates, input row separation, five replay selections, all practice and held-out confusion matrix cells.")


if __name__ == "__main__":
    main()
