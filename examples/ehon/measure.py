"""Rank the actual PNG pages, then verify the 25 scores with two independent calculations."""

import hashlib
import json
import os
import sys
import tempfile
from importlib.metadata import version
from pathlib import Path

import torch
from huggingface_hub import snapshot_download
from PIL import Image
from qdrant_client import QdrantClient, models
from sentence_transformers import MultiVectorEncoder
from torch.nn import functional as F

HERE = Path(__file__).resolve().parent
BASE = "17604b47f51828a5e904557094552bf23fdd9fca"
ADAPTER = "4c604428a6e1a7e33d0fb34837f0cdecbc22026e"
MODEL = "ModernVBERT/colmodernvbert"


def load_encoder(folder):
    offline = os.getenv("HF_HUB_OFFLINE") == "1"
    files = ["*.json", "*.safetensors", "*.jinja"]
    base = snapshot_download(
        MODEL + "-base", revision=BASE, local_files_only=offline, allow_patterns=files
    )
    adapter = snapshot_download(
        MODEL, revision=ADAPTER, local_files_only=offline, allow_patterns=files
    )
    # PEFT's original adapter names a floating base. Pin both parts without changing the cache.
    config = json.loads((Path(adapter) / "adapter_config.json").read_text())
    config["base_model_name_or_path"] = base
    for item in Path(adapter).iterdir():
        if item.name != "adapter_config.json":
            (folder / item.name).symlink_to(item, target_is_directory=item.is_dir())
    (folder / "adapter_config.json").write_text(json.dumps(config))
    return MultiVectorEncoder(str(folder), device="cpu", local_files_only=True)


def measure(encoder):
    shelf = json.loads((HERE / "shelf.json").read_text())
    pages, asks = shelf["pages"], shelf["asks"]
    docs, hashes = [], {}
    for page in pages:
        path = HERE / "pages" / (page["id"] + ".png")
        hashes[page["id"]] = hashlib.sha256(path.read_bytes()).hexdigest()
        with Image.open(path) as image:
            doc = encoder.encode_document(
                image.convert("RGB"), show_progress_bar=False
            ).float()
        docs.append(doc)
    db = QdrantClient(":memory:")
    db.create_collection(
        "shelf",
        vectors_config=models.VectorParams(
            size=docs[0].shape[-1],
            distance=models.Distance.DOT,
            multivector_config=models.MultiVectorConfig(
                comparator=models.MultiVectorComparator.MAX_SIM
            ),
        ),
    )
    db.upload_points(
        "shelf",
        [models.PointStruct(id=i, vector=d.tolist()) for i, d in enumerate(docs)],
    )
    measured = {}
    for ask in asks:
        query = encoder.encode_query(ask["q"], show_progress_bar=False).float()
        native = (
            encoder.similarity(query, docs, length_normalize=False).flatten().tolist()
        )
        exact = db.query_points("shelf", query=query.tolist(), limit=len(docs)).points
        index_scores = {hit.id: hit.score for hit in exact}
        rows = []
        for i, doc in enumerate(docs):
            maxima = (query @ doc.T).amax(dim=1)
            manual = float(maxima.sum())
            assert (
                abs(manual - native[i]) < 0.0001
                and abs(manual - index_scores[i]) < 0.0001
            )
            pooled = float(F.cosine_similarity(query.mean(0), doc.mean(0), dim=0))
            rows.append(
                {
                    "page": pages[i]["id"],
                    "maxsim": round(manual, 5),
                    "pooled": round(pooled, 6),
                    "vectors": len(doc),
                }
            )
        rows.sort(key=lambda row: -row["maxsim"])
        assert [row["page"] for row in rows] == [pages[hit.id]["id"] for hit in exact]
        measured[ask["id"]] = {"query_vectors": len(query), "ranks": rows}
    db.close()
    return {
        "model": MODEL,
        "base_revision": BASE,
        "adapter_revision": ADAPTER,
        "sha256": hashes,
        "dimensions": docs[0].shape[-1],
        "packages": {
            pkg: version(pkg)
            for pkg in (
                "torch",
                "torchvision",
                "sentence-transformers",
                "transformers",
                "peft",
                "qdrant-client",
                "Pillow",
            )
        },
        "asks": measured,
    }


if __name__ == "__main__":
    torch.set_num_threads(3)
    torch.manual_seed(0)
    with tempfile.TemporaryDirectory() as temporary:
        with torch.inference_mode():
            result = measure(load_encoder(Path(temporary)))
    # Write the capture only after every independent score comparison passes.
    output = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "rankings.json"
    output.write_text(json.dumps(result, indent=2) + "\n")
    print(
        f"Verified 25 page scores and five result orders across PyTorch, Sentence Transformers and Qdrant. Saved {output}."
    )
