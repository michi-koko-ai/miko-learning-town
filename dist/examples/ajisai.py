"""Rebuild the arcade's three authored ticket decks. Python 3.12, scikit-learn 1.9.1."""

import argparse
import json
from fractions import Fraction

from sklearn.calibration import calibration_curve
from sklearn.isotonic import IsotonicRegression
from sklearn.metrics import brier_score_loss

SCORES = (0.60, 0.80, 0.95)
# Separate festival shifts. Each group contains eight guests with the same displayed score.
HITS = {"practice": (4, 6, 7), "clear": (3, 6, 7), "rain": (4, 5, 3)}
ORDER = (3, 0, 6, 2, 7, 5, 1, 4)


def tickets(shift):
    deck = []
    for group, (score, successes) in enumerate(zip(SCORES, HITS[shift])):
        offset = {"practice": 0, "clear": 3, "rain": 5}[shift]
        for spot in range(len(ORDER)):
            rank = ORDER[(spot + offset) % len(ORDER)]
            blue = (spot + group) % 2 == 0
            yes = rank < successes
            deck.append(
                {
                    "id": f"{shift}-{group}-{spot}",
                    "score": score,
                    "proposed": "Wave" if blue else "Plum",
                    "actual": "Wave" if blue == yes else "Plum",
                }
            )
    return deck


def outcome(card):
    return int(card["proposed"] == card["actual"])


def score_run(deck, table, threshold):
    automatic = [row for row in deck if table[row["score"]] >= threshold]
    wrong = sum(not outcome(row) for row in automatic)
    return {
        "automatic": len(automatic),
        "wrong": wrong,
        "clerk": len(deck) - len(automatic),
        "coverage": str(Fraction(len(automatic), len(deck))),
        "risk": str(Fraction(wrong, len(automatic))) if automatic else None,
    }


def experiment():
    decks = {s: tickets(s) for s in HITS}
    assert len({t["id"] for deck in decks.values() for t in deck}) == 72
    practice = decks["practice"]
    fit = IsotonicRegression(out_of_bounds="clip").fit(
        [t["score"] for t in practice], [outcome(t) for t in practice]
    )
    raw = dict(zip(SCORES, SCORES))
    mapped = dict(zip(SCORES, fit.predict(SCORES).tolist()))
    observed, predicted = calibration_curve(
        [outcome(t) for t in practice], [t["score"] for t in practice], n_bins=10
    )
    assert list(mapped.values()) == [0.5, 0.75, 0.875] and observed.tolist() == list(
        mapped.values()
    )
    panels = {}
    for venue in ("clear", "rain"):
        deck = decks[venue]
        panels[venue] = {}
        for label, table in [("raw", raw), ("fitted", mapped)]:
            scores = [table[t["score"]] for t in deck]
            panels[venue][label] = {
                "brier": brier_score_loss([outcome(t) for t in deck], scores),
                "cuts": {
                    str(v): score_run(deck, table, v)
                    for v in (0.5, 0.6, 0.75, 0.8, 0.875, 0.9, 0.95, 1.0)
                },
            }
    assert panels["clear"]["raw"]["cuts"]["0.9"]["risk"] == "1/8"
    assert panels["rain"]["raw"]["cuts"]["0.9"]["risk"] == "5/8"
    assert panels["rain"]["fitted"]["cuts"]["0.9"]["risk"] is None
    return {
        "decks": decks,
        "mapped": mapped,
        "practiceBinMeans": predicted.tolist(),
        "results": panels,
    }


def fit_bins(bins):
    values = [hit / total for hit, total in bins]
    counts = [total for _, total in bins]
    return (
        IsotonicRegression()
        .fit_transform(SCORES, values, sample_weight=counts)
        .tolist()
    )


def verify_journal(journal):
    if (
        not isinstance(journal, dict)
        or type(journal.get("version")) is not int
        or journal["version"] != 1
    ):
        raise ValueError("Choose an arcade rehearsal file.")
    bins = journal.get("bins")
    if (
        not isinstance(bins, list)
        or len(bins) != 3
        or not all(
            isinstance(b, list)
            and len(b) == 2
            and all(type(n) is int for n in b)
            and 0 <= b[0] <= b[1]
            and 1 <= b[1] <= 8
            for b in bins
        )
    ):
        raise ValueError("Practice racks need valid counts.")
    venue, minimum = journal.get("venue"), journal.get("minimum")
    if (
        venue not in ("clear", "rain")
        or type(minimum) not in (float, int)
        or not 0 <= minimum <= 1
    ):
        raise ValueError("Choose a valid test shift and minimum.")
    scores = fit_bins(bins)
    if journal.get("scores") != scores:
        raise ValueError("The fitted practice rates differ.")
    records = []
    for card in tickets(venue):
        score = scores[SCORES.index(card["score"])]
        action = "automatic" if score >= minimum else "clerk"
        gate = card["proposed"] if action == "automatic" else card["actual"]
        records.append(
            dict(
                id=card["id"],
                score=score,
                action=action,
                gate=gate,
                observed=card["actual"],
            )
        )
    if journal.get("tickets") != records:
        raise ValueError("The replayed test tickets differ.")
    return {"verified": len(records), "fitted": scores, "venue": venue}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--ticket", help="Inspect a played test ticket, for example rain-2-0."
    )
    parser.add_argument("--score", choices=("raw", "fitted"), default="raw")
    parser.add_argument("--minimum", type=float, default=0.9)
    parser.add_argument(
        "--journal",
        type=argparse.FileType("r"),
        help="Replay a studio receipt downloaded from the game.",
    )
    args = parser.parse_args()
    if args.journal:
        try:
            print(json.dumps(verify_journal(json.load(args.journal)), indent=2))
        except (ValueError, TypeError) as error:
            parser.error(str(error))
        return
    book = experiment()
    if args.ticket is None:
        print(json.dumps(book, indent=2))
        return
    if not 0 <= args.minimum <= 1:
        parser.error("The minimum must be between zero and one.")
    cards = {t["id"]: t for v in ("clear", "rain") for t in book["decks"][v]}
    if args.ticket not in cards:
        parser.error("Select a clear or rain ticket from the deck.")
    t = cards[args.ticket]
    route_score = t["score"] if args.score == "raw" else book["mapped"][t["score"]]
    auto = route_score >= args.minimum
    gate = t["proposed"] if auto else t["actual"]
    print(
        json.dumps(
            {
                "ticket": t["id"],
                "modelProposal": t["proposed"],
                "modelStamp": t["score"],
                "routingScore": route_score,
                "minimum": args.minimum,
                "action": "automatic" if auto else "clerk",
                "gate": gate,
                "observed": t["actual"],
                "correct": gate == t["actual"],
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
