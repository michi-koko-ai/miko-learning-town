"""Run with Python 3 and qdrant-client==1.20.0. Prints the recorded atelier as JSON.

The vectors are hand-authored teaching coordinates. Qdrant's official local
implementation actually ranks them. No API key, model download or server required.
"""

from importlib.metadata import version
from itertools import product
import json
import math

from qdrant_client import QdrantClient, models

NOTES = {
    "plum": (
        "Plum blossom",
        "Michi’s order card",
        "Meet at Willow Bridge.",
        "place",
        [0.98, 0.2, 0],
    ),
    "mum": (
        "Chrysanthemum",
        "Bridge keeper’s sign",
        "Hairpin pickup is at Willow Bridge.",
        "place",
        [0.97, 0.25, 0],
    ),
    "bell": (
        "Bellflower",
        "Koko’s timetable",
        "Pickup is at four o’clock.",
        "time",
        [0.83, -0.56, 0],
    ),
    "snow": (
        "Camellia",
        "Loom keeper’s swatch",
        "Use ivory silk for the ribbon.",
        "fabric",
        [0.06, 0.01, 1],
    ),
}
QUERY = [1.0, 0.0, 0.0]
DIVERSITY = [0, 0.2, 0.4, 0.6, 0.8, 1]
DEPTH = [2, 3, 4]


def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b, strict=True))
    return dot / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))


def open_archive():
    """Create the four-pin collection used by the game and the dial example."""
    db = QdrantClient(":memory:")
    db.create_collection(
        "atelier",
        vectors_config=models.VectorParams(size=3, distance=models.Distance.COSINE),
    )
    db.upsert(
        "atelier",
        [
            models.PointStruct(id=i + 1, vector=NOTES[key][4], payload={"key": key})
            for i, key in enumerate(NOTES)
        ],
    )
    return db


def run():
    db = open_archive()
    keys = list(NOTES)
    notes = {
        k: dict(name=v[0], source=v[1], text=v[2], facet=v[3], vector=v[4])
        for k, v in NOTES.items()
    }

    ordinary = db.query_points("atelier", query=QUERY, limit=4).points
    ranked = [p.payload["key"] for p in ordinary]
    relevance = {p.payload["key"]: round(p.score, 7) for p in ordinary}
    similarity = {
        k: {
            other: round(cosine(notes[k]["vector"], notes[other]["vector"]), 7)
            for other in keys
        }
        for k in keys
    }
    trials = []
    for depth, d in product(DEPTH, DIVERSITY):
        query = models.NearestQuery(
            nearest=QUERY, mmr=models.Mmr(diversity=d, candidates_limit=depth)
        )
        points = db.query_points("atelier", query=query, limit=2).points
        picked = [p.payload["key"] for p in points]
        seed = ranked[0]
        contenders = ranked[1:depth]
        scores = {
            k: (1 - d) * relevance[k] - d * similarity[k][seed] for k in contenders
        }
        assert picked == [seed, max(contenders, key=scores.get)]
        # Qdrant exposes the original query similarity, in the new selection order.
        assert all(
            abs(p.score - relevance[p.payload["key"]]) < 0.000001 for p in points
        )
        trials.append(
            dict(
                depth=depth,
                diversity=d,
                picks=picked,
                scores={k: round(v, 6) for k, v in scores.items()},
            )
        )
    third_query = models.NearestQuery(
        nearest=QUERY, mmr=models.Mmr(diversity=0.5, candidates_limit=4)
    )
    triple = [
        p.payload["key"]
        for p in db.query_points("atelier", query=third_query, limit=3).points
    ]
    seed, second = triple[:2]
    left = [k for k in keys if k not in triple[:2]]
    whole = {
        k: round(
            0.5 * relevance[k] - 0.5 * max(similarity[k][seed], similarity[k][second]),
            6,
        )
        for k in left
    }
    last = {k: round(0.5 * relevance[k] - 0.5 * similarity[k][second], 6) for k in left}
    assert (
        max(whole, key=whole.get) == triple[2] and max(last, key=last.get) != triple[2]
    )
    counter = {}
    for mode, query, missing in [
        ("witness", [1.0, 0.2, 0.0], False),
        ("torn", QUERY, True),
    ]:
        condition = (
            models.Filter(
                must_not=[
                    models.FieldCondition(
                        key="key", match=models.MatchValue(value="bell")
                    )
                ]
            )
            if missing
            else None
        )
        counter[mode] = {}
        for d in DIVERSITY:
            result = db.query_points(
                "atelier",
                query=models.NearestQuery(
                    nearest=query, mmr=models.Mmr(diversity=d, candidates_limit=4)
                ),
                query_filter=condition,
                limit=2,
            )
            counter[mode][f"{d:.1f}"] = [p.payload["key"] for p in result.points]
    db.close()
    return dict(
        client=version("qdrant-client"),
        query=QUERY,
        notes=notes,
        ranked=ranked,
        relevance=relevance,
        similarity=similarity,
        trials=trials,
        third=dict(picks=triple, whole=whole, last=last),
        counter=counter,
    )


if __name__ == "__main__":
    print(json.dumps(run(), indent=2, ensure_ascii=False))
