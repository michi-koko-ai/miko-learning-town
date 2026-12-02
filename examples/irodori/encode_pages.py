"""Encode the Ehon workshop scans for the two-stage retrieval exercise."""

import importlib.util
import json
import sys
import tempfile
from pathlib import Path

import numpy as np
import torch
from PIL import Image

kit = Path(sys.argv[1]).resolve()
destination = Path(sys.argv[2])
spec = importlib.util.spec_from_file_location("ehon", kit / "measure.py")
library = importlib.util.module_from_spec(spec)
spec.loader.exec_module(library)
shelf = json.loads((kit / "shelf.json").read_text())
vectors = {}
torch.set_num_threads(3)
with tempfile.TemporaryDirectory() as temporary, torch.inference_mode():
    encoder = library.load_encoder(Path(temporary))
    for page in shelf["pages"]:
        with Image.open(kit / "pages" / (page["id"] + ".png")) as image:
            values = encoder.encode_document(
                image.convert("RGB"), show_progress_bar=False
            )
        vectors["page_" + page["id"]] = values.float().numpy()
    for ask in shelf["asks"]:
        values = encoder.encode_query(ask["q"], show_progress_bar=False)
        vectors["ask_" + ask["id"]] = values.float().numpy()
np.savez_compressed(destination, **vectors)
print("Saved", len(vectors), "multi-vector arrays.")
