"""Rebuild the game's measured vectors with: python washi_archive.py --export vectors.json

Requires torch and transformers for encoding. With no arguments the demo runs a
local SQLite FTS5 search using only the Python standard library.
"""
import argparse
import json
import sqlite3
from pathlib import Path

MODEL = "BAAI/bge-small-en"
REVISION = "2275a7bdee235e9b4f01fa73aa60d3311983cfea"
NOTICES = [
    dict(id="M-14", name="Moon Rabbit", heading="The Moon Rabbit is a village ferry.",
         body="It boards at the east dock after sunrise."),
    dict(id="S-08", name="Sun Fox", heading="The Sun Fox is the other village ferry.",
         body="It boards at the west dock before noon."),
]


def search():
    with sqlite3.connect(":memory:") as db:
        db.execute("CREATE VIRTUAL TABLE slips USING fts5(id UNINDEXED, body, cover)")
        db.executemany("INSERT INTO slips VALUES (?, ?, ?)",
                       [(n["id"], n["body"], n["heading"]) for n in NOTICES])
        for expr in ['body : ("fox" AND "dock")', '"fox" AND "dock"']:
            print(expr, list(db.execute(
                "SELECT id, body FROM slips WHERE slips MATCH ? ORDER BY bm25(slips), id", (expr,))))


def export(target, directory):
    import torch
    from transformers import AutoModel, AutoTokenizer

    tokenizer = AutoTokenizer.from_pretrained(directory or MODEL, revision=REVISION)
    encoder = AutoModel.from_pretrained(directory or MODEL, revision=REVISION).eval()

    def encode(text, start=0):
        inputs = tokenizer(text, return_tensors="pt", return_offsets_mapping=True)
        offsets = inputs.pop("offset_mapping")[0]
        keep = (offsets[:, 0] >= start) & (offsets[:, 1] > offsets[:, 0])
        with torch.inference_mode():
            states = encoder(**inputs).last_hidden_state[0]
            vector = torch.nn.functional.normalize(states[keep].mean(0), dim=0)
        return [round(float(v), 8) for v in vector]

    rows = []
    for notice in NOTICES:
        title, body = notice["heading"], notice["body"]
        whole = title + " " + body
        question = f"Where does the {notice['name']} ferry board?"
        rows.append(dict(**notice, question=question, query=encode(question),
                         early=encode(body), late=encode(whole, len(title) + 1),
                         whole=encode(whole)))
    target.write_text(json.dumps(dict(model=MODEL, revision=REVISION, notices=rows),
                                 ensure_ascii=False, separators=(",", ":")) + "\n")
    for case in rows:
        for mode in ["early", "late", "whole"]:
            print(case["id"], mode, [round(sum(x*y for x, y in zip(case["query"], n[mode])), 4)
                                     for n in rows])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--export", type=Path)
    parser.add_argument("--model-dir", help="Optional local copy of the pinned Hugging Face snapshot.")
    options = parser.parse_args()
    if options.export:
        export(options.export, options.model_dir)
    else:
        search()
