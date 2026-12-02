"""Fit the orchard's real one-split action models. Python 3.12 and scikit-learn 1.9.1."""

import argparse
import json
from fractions import Fraction
from itertools import product

from sklearn.tree import DecisionTreeClassifier

BITS = list(product((0, 1), repeat=2))
SEEDS = (0, 2)
EXTRA = ((1, 1), (1, 0), (0, 1))
ACTIONS = ("quote", "read")
FEATURES = ("age", "ribbon")


def fit(mask, seed):
    # Four genuinely separate teaching tickets of each observed feature combination.
    cases = [(i % 2, i % 2) for i in range(8)]
    cases.extend(card for i, card in enumerate(EXTRA) if mask & (1 << i))
    labels = [old for old, _ in cases]
    model = DecisionTreeClassifier(
        max_depth=1, criterion="gini", random_state=seed
    ).fit(cases, labels)
    root = int(model.tree_.feature[0])

    def impurity(group):
        p = Fraction(sum(group), len(group))
        return 2 * p * (1 - p)

    gains = []
    for feature in range(2):
        groups = [
            [label for row, label in zip(cases, labels) if row[feature] == v]
            for v in (0, 1)
        ]
        gains.append(
            str(
                impurity(labels)
                - sum(Fraction(len(g), len(cases)) * impurity(g) for g in groups)
            )
        )
    cards = [
        {
            "old": old,
            "red": red,
            "label": ACTIONS[old],
            "proposal": ACTIONS[int(model.predict([[old, red]])[0])],
        }
        for old, red in BITS
    ]
    return model, dict(
        mask=mask,
        seed=seed,
        feature=FEATURES[root],
        cut=float(model.tree_.threshold[0]),
        gains=gains,
        tickets=cases,
        trainingCorrect=int((model.predict(cases) == labels).sum()),
        cards=cards,
    )


def order(model, old, red, rule, price):
    # Today's school register always holds the selected live price.
    # The previous day's labeled slip is one coin. A new slip records the read.
    value = 1 if old else price
    trace = []
    for turn in range(1, 3):
        move = ACTIONS[int(model.predict([[old, red]])[0])]
        repair = move == "quote" and old and rule == "fresh"
        step = dict(
            turn=turn,
            age="old" if old else "today",
            slip=value,
            proposal=move,
            action="read" if repair else move,
        )
        if step["action"] == "read":
            step.update(
                priceRead=price, why="freshness check" if repair else "model request"
            )
            trace.append(step)
            old, value = 0, price
        else:
            trace.append(step)
            return dict(
                trace=trace,
                outcome="quoted",
                amount=value,
                grounded=not bool(old),
                correct=value == price,
                affordable=value <= 2,
            )
    return dict(
        trace=trace,
        outcome="clerk",
        amount=None,
        grounded=None,
        correct=None,
        affordable=None,
    )


def experiment():
    fits = []
    runs = []
    for mask, seed in product(range(8), SEEDS):
        model, stats = fit(mask, seed)
        fits.append(stats)
        for (old, red), rule, price in product(BITS, ("open", "fresh"), (1, 2, 3)):
            runs.append(
                dict(
                    mask=mask,
                    seed=seed,
                    old=old,
                    red=red,
                    rule=rule,
                    price=price,
                    **order(model, old, red, rule, price),
                )
            )
    assert [f["feature"] for f in fits[:2]] == ["ribbon", "age"]
    assert fits[0]["gains"] == ["1/2", "1/2"]
    assert all(f["trainingCorrect"] == len(f["tickets"]) for f in fits)
    assert all(f["feature"] == "age" for f in fits if f["mask"] & 6)
    assert all(
        r["grounded"] for r in runs if r["outcome"] == "quoted" and r["rule"] == "fresh"
    )
    assert len(runs) == 384
    return {"fits": fits, "runs": runs}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--trial", nargs=6, metavar=("MASK", "SEED", "OLD", "RED", "RULE", "PRICE")
    )
    args = parser.parse_args()
    book = experiment()
    if args.trial:
        match = [
            r
            for r in book["runs"]
            if [str(r[k]) for k in ("mask", "seed", "old", "red", "rule", "price")]
            == args.trial
        ]
        if not match:
            parser.error("Choose a trial printed by the school counter.")
        print(json.dumps(match[0], indent=2))
    else:
        print(json.dumps(book, indent=2))
