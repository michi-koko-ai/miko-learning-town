"""Measure a two-stage index using Qdrant's FastEmbed MUVERA implementation."""

import json
import sys
from importlib.metadata import version
from pathlib import Path

import numpy as np
from fastembed.postprocess import Muvera
from qdrant_client import QdrantClient, models

kit = Path(sys.argv[1])
vectors = np.load(sys.argv[2], allow_pickle=False)
output = Path(sys.argv[3])
shelf = json.loads((kit / "shelf.json").read_text())
reference = json.loads((kit / "rankings.json").read_text())
pages = [page["id"] for page in shelf["pages"]]
docs = [vectors["page_" + name] for name in pages]
results = []
# Hold the seed and pages fixed. Vary only the recipe and candidate budget.
for name, bits, projected, copies in (
    ("Pocket card", 2, 8, 2),
    ("Festival card", 5, 16, 8),
):
    machine = Muvera(
        dim=128, k_sim=bits, dim_proj=projected, r_reps=copies, random_seed=42
    )
    cards = np.stack([machine.process_document(d) for d in docs])
    width = 2**bits * projected * copies
    assert cards.shape == (len(pages), width)
    db = QdrantClient(":memory:")
    db.create_collection(
        "press",
        vectors_config={
            "card": models.VectorParams(size=width, distance=models.Distance.DOT),
            "page": models.VectorParams(
                size=128,
                distance=models.Distance.DOT,
                multivector_config=models.MultiVectorConfig(
                    comparator=models.MultiVectorComparator.MAX_SIM
                ),
            ),
        },
    )
    db.upload_points(
        "press",
        [
            models.PointStruct(
                id=i, vector={"card": cards[i].tolist(), "page": doc.tolist()}
            )
            for i, doc in enumerate(docs)
        ],
    )
    jobs = []
    for ask in shelf["asks"]:
        q = vectors["ask_" + ask["id"]]
        exact = np.array([(q @ d.T).max(axis=1).sum() for d in docs])
        for row in reference["asks"][ask["id"]]["ranks"]:
            assert abs(float(exact[pages.index(row["page"])]) - row["maxsim"]) < 0.0001
        query_card = machine.process_query(q)
        raw = cards @ query_card
        order = np.argsort(-raw, kind="stable").tolist()
        proxy_hits = db.query_points(
            "press", query=query_card.tolist(), using="card", limit=len(pages)
        ).points
        assert [hit.id for hit in proxy_hits] == order
        true_order = np.argsort(-exact, kind="stable").tolist()
        moves = []
        for capacity in range(1, len(pages) + 1):
            shortlist = order[:capacity]
            best = max(shortlist, key=lambda ix: exact[ix])
            scored = db.query_points(
                "press",
                prefetch=models.Prefetch(
                    query=query_card.tolist(), using="card", limit=capacity
                ),
                query=q.tolist(),
                using="page",
                limit=1,
            ).points[0]
            assert scored.id == best and abs(scored.score - exact[best]) < 0.0001
            moves.append(
                {
                    "capacity": capacity,
                    "first": pages[best],
                    "target_in_cart": pages.index(ask["page"]) in shortlist,
                    "exact_pairs": sum(len(q) * len(docs[ix]) for ix in shortlist),
                }
            )
        jobs.append(
            {
                "id": ask["id"],
                "order": [pages[ix] for ix in order],
                "proxy": [round(float(raw[ix]), 5) for ix in order],
                "exact_order": [pages[ix] for ix in true_order],
                "moves": moves,
            }
        )
    results.append(
        {
            "name": name,
            "bits": bits,
            "projected": projected,
            "copies": copies,
            "width": width,
            "jobs": jobs,
        }
    )
    db.close()
output.write_text(
    json.dumps(
        {
            "fastembed": version("fastembed"),
            "qdrant_client": version("qdrant-client"),
            "seed": 42,
            "shelf": shelf,
            "model": reference["model"],
            "workshop": results,
        },
        indent=2,
        ensure_ascii=False,
    )
    + "\n"
)
for run in results:
    print(
        run["name"],
        run["width"],
        [
            (
                q["id"],
                q["moves"][0]["first"],
                next(i["capacity"] for i in q["moves"] if i["target_in_cart"]),
            )
            for q in run["jobs"]
        ],
    )
