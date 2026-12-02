# /// script
# requires-python = ">=3.11,<3.13"
# dependencies = ["numpy==1.26.4", "onnxruntime==1.22.0", "tokenizers==0.20.3"]
# ///
"""Run uv run emaki_bindery.py > emaki-ledger.json. The first run downloads ~86 MiB."""

import argparse
from contextlib import ExitStack
import gzip
import hashlib
import json
from pathlib import Path
import re
import sqlite3
import tempfile
from urllib.request import urlopen

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

READER = "https://huggingface.co/Xenova/distilbert-base-cased-distilled-squad/resolve/bdbb0a5e9c617c3c7ea9f3cbaf2be3ad871bcd7d/"
BENCH = "https://raw.githubusercontent.com/nelson-liu/lost-in-the-middle/29b8a6d042ce29abccee3db1a73171a107d7e6af/qa_data/10_total_documents/"
QUESTION = "Where will Koko collect the moon lantern?"
WILLOW = "Willow Bridge"
ORDERS = [
    (
        "Michi",
        "Paper fan",
        "Copper Tower",
        "Michi will collect the paper fan at Copper Tower after the afternoon parade. The keeper will bring her order.",
    ),
    (
        "Yuki",
        "Rabbit kite",
        "Apricot School",
        "Yuki has a rabbit kite on order at Apricot School for the river festival. Its ribbon is yellow.",
    ),
    (
        "Sora",
        "Walnut bun",
        "Blue Bakery",
        "The walnut bun for Sora is waiting at Blue Bakery near the wood market. The baker signed the slip.",
    ),
    (
        "Aki",
        "Plum scarf",
        "Cedar Hall",
        "A plum scarf is reserved for Aki at Cedar Hall on the other side of the river. It is tied with a bow.",
    ),
    (
        "Mei",
        "Painted umbrella",
        "Stone Steps",
        "Mei will pick up the painted umbrella from Stone Steps beside the lantern market. It has a cherry blossom handle.",
    ),
    (
        "Momo",
        "Bamboo flute",
        "Maple Gate",
        "At Maple Gate, Momo is collecting the bamboo flute for the festival musicians. Her ticket is green.",
    ),
    (
        "Hana",
        "Kokeshi doll",
        "Cherry Wharf",
        "The small doll for Hana will arrive at Cherry Wharf before the lantern parade starts. Michi wrote down the time.",
    ),
    (
        "Yui",
        "Clay cup",
        "Silver Garden",
        "Yui is meeting the tea merchant at Silver Garden for a little clay cup. The receipt is wrapped in silk.",
    ),
    (
        "Rei",
        "Red bell",
        "Snow Inn",
        "A red bell for Rei is ready at Snow Inn. The guest will collect it in the evening after tea.",
    ),
    (
        "Koko",
        "Moon lantern",
        WILLOW,
        "Koko will collect the moon lantern at Willow Bridge after the evening bells.",
    ),
]
STOP = set(
    "what which how is the a an are did was were who does do when where in of on at to and that for as from".split()
)


def cached(folder, name, url, digest, git=False):
    path = folder / name

    def verified(candidate):
        raw = candidate.read_bytes()
        if git:
            return (
                hashlib.sha1(
                    b"blob " + str(len(raw)).encode() + b"\0" + raw
                ).hexdigest()
                == digest
            )
        return hashlib.sha256(raw).hexdigest() == digest

    if path.exists() and verified(path):
        return path
    folder.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=folder, delete=False) as tmp:
        target = Path(tmp.name)
        try:
            with urlopen(url, timeout=90) as response:
                while block := response.read(1024 * 1024):
                    tmp.write(block)
            tmp.flush()
            if not verified(target):
                raise ValueError("Unexpected input digest for " + name)
            target.replace(path)
        finally:
            target.unlink(missing_ok=True)
    return path


def read_span(model, tokenizer, docs, cap):
    context = " ".join(docs)
    tokenizer.enable_truncation(cap, strategy="only_second")
    encoded = tokenizer.encode(QUESTION, context)
    sequence = [i for i, g in enumerate(encoded.sequence_ids) if g == 1]
    inputs = {
        "input_ids": np.array([encoded.ids], np.int64),
        "attention_mask": np.array([encoded.attention_mask], np.int64),
    }
    start, end = model.run(None, inputs)
    _, i, j = max(
        (float(start[0, i] + end[0, j]), i, j)
        for i in sequence
        for j in range(i, min(i + 8, sequence[-1] + 1))
    )
    lo, hi = encoded.offsets[i][0], encoded.offsets[j][1]
    visible_end = encoded.offsets[sequence[-1]][1]
    seen = []
    source = None
    offset = 0
    for n, text in enumerate(docs):
        seen.append(min(len(text), max(0, visible_end - offset)))
        if offset <= lo and hi <= offset + len(text):
            source = n
        offset += len(text) + 1
    assert source is not None
    return dict(
        tokens=len(encoded.ids), seen=seen, answer=context[lo:hi], source=source
    )


def reader_trials(folder):
    weights = cached(
        folder,
        "reader.onnx",
        READER + "onnx/model_quantized.onnx",
        "fb134f63a53c22ce070ccaedd3a299b57ed546e71ab391579e418e8d0bd69ee6",
    )
    vocab = cached(
        folder,
        "tokenizer.json",
        READER + "tokenizer.json",
        "343989712a36cd8b253efeaf8baf6a08b9d2583f78e395e83832e8ee9f8d8ee1",
    )
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    model = ort.InferenceSession(
        str(weights), options, providers=["CPUExecutionProvider"]
    )
    tokenizer = Tokenizer.from_file(str(vocab))
    notes = [dict(owner=o, item=i, place=p, text=t) for o, i, p, t in ORDERS]
    results = {}
    for pos in range(10):
        order = list(range(9))
        order.insert(pos, 9)
        results[pos] = {
            cap: read_span(model, tokenizer, [notes[i]["text"] for i in order], cap)
            for cap in [64, 128, 512]
        }
    stale = (
        "Koko will collect the moon lantern at Copper Tower after the evening bells."
    )
    current = "The moon lantern for Koko has a new pickup address. The keeper now waits at Willow Bridge."
    pool = [
        dict(label="Revoked · slip 17", state="revoked", text=stale),
        dict(label="Signed · slip 18", state="current", text=current),
        dict(label="Michi’s fan", state="other order", text=notes[0]["text"]),
    ]
    gate = {}
    for k, ids in {"all": [0, 1, 2], "current": [1], "missing": [2]}.items():
        res = read_span(model, tokenizer, [pool[i]["text"] for i in ids], 512)
        res["source"] = ids[res["source"]]
        gate[k] = res
    return notes, results, dict(records=pool, runs=gate)


def content_id(title, body):
    return hashlib.sha256((title + "\0" + body).encode()).hexdigest()


def rank(db, question, docs):
    terms = list(
        dict.fromkeys(
            t for t in re.findall(r"[^\W_]+", question.lower()) if t not in STOP
        )
    )
    db.execute("delete from shelf")
    db.executemany("insert into shelf values(?,?,?)", docs)
    query = " OR ".join('"' + t + '"' for t in terms)
    return (
        [
            r[0]
            for r in db.execute(
                "select identity from shelf where shelf match ? order by bm25(shelf,2.0,1.0,0.0), identity",
                (query,),
            )
        ]
        if terms
        else []
    )


def pack(ids, ranked, policy, budget):
    if policy == "edges":
        return ids[: budget // 2] + ids[-budget // 2 :]
    if policy == "search":
        return ranked[:budget]
    ends = [ids[0], ids[-1]]
    return ends + [i for i in ranked if i not in ends][: budget - 2]


def archive_trials(folder, notes):
    positions = [0, 4, 9]
    digests = [
        "eff71009ef7056aae77733d6ee8cf4614f63756e",
        "bc6f62ddde818de432101f442e1bad2d6ff7eb28",
        "155bc34b092cf409338892670a78469b5b49c8fa",
    ]
    policies = ["edges", "search", "blend"]
    budgets = [2, 4, 6]
    counts = {k: {b: [0, 0, 0] for b in budgets} for k in policies}
    total = 0
    with ExitStack() as stack:
        files = []
        for pos, digest in zip(positions, digests):
            source = f"nq-open-10_total_documents_gold_at_{pos}.jsonl.gz"
            path = cached(
                folder, f"gold-{pos}.jsonl.gz", BENCH + source, digest, git=True
            )
            files.append(stack.enter_context(gzip.open(path, "rt")))
        db = sqlite3.connect(":memory:")
        stack.callback(db.close)
        db.execute(
            "create virtual table shelf using fts5(title,body,identity unindexed)"
        )
        local_rank = rank(
            db, QUESTION, [(n["item"], n["text"], i) for i, n in enumerate(notes)]
        )
        for group in zip(*files, strict=True):
            rows = [json.loads(line) for line in group]
            assert (
                len({r["question"] for r in rows}) == 1
                and rows[0]["answers"] == rows[1]["answers"] == rows[2]["answers"]
            )
            all_ids = []
            gold = None
            for pos, row in zip(positions, rows):
                docs = row["ctxs"]
                ids = [content_id(d["title"], d["text"]) for d in docs]
                assert len(set(ids)) == 10 and [
                    i for i, d in enumerate(docs) if d["isgold"]
                ] == [pos]
                assert not all_ids or set(all_ids[0]) == set(ids)
                assert gold is None or ids[pos] == gold
                gold = ids[pos]
                all_ids.append(ids)
            docs = rows[0]["ctxs"]
            ranked = rank(
                db,
                rows[0]["question"],
                [(d["title"], d["text"], i) for d, i in zip(docs, all_ids[0])],
            )
            for index, ids in enumerate(all_ids):
                for policy in policies:
                    for b in budgets:
                        counts[policy][b][index] += int(
                            gold in pack(ids, ranked, policy, b)
                        )
            total += 1
    return dict(
        questions=total,
        positions=[p + 1 for p in positions],
        counts=counts,
        localRank=local_rank,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--cache", type=Path, default=Path.home() / ".cache" / "miko-emaki"
    )
    folder = parser.parse_args().cache
    notes, reader, gate = reader_trials(folder)
    archive = archive_trials(folder, notes)
    print(
        json.dumps(
            dict(
                question=QUESTION,
                notes=notes,
                reader=reader,
                gate=gate,
                archive=archive,
            ),
            ensure_ascii=False,
            separators=(",", ":"),
        )
    )


if __name__ == "__main__":
    main()
