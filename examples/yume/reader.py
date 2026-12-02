"""Capture a real extractive reader with raw, overnight and current route descriptions."""

import argparse
import hashlib
import json
import re
from pathlib import Path
from urllib.request import urlopen

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

ROOT = Path(__file__).resolve().parent
MODEL = "https://huggingface.co/Xenova/distilbert-base-cased-distilled-squad/resolve/bdbb0a5e9c617c3c7ea9f3cbaf2be3ad871bcd7d/"
ARTIFACTS = {
    "reader.onnx": (
        "onnx/model_quantized.onnx",
        "fb134f63a53c22ce070ccaedd3a299b57ed546e71ab391579e418e8d0bd69ee6",
    ),
    "tokenizer.json": (
        "tokenizer.json",
        "343989712a36cd8b253efeaf8baf6a08b9d2583f78e395e83832e8ee9f8d8ee1",
    ),
}


def fetch_assets(cache):
    cache.mkdir(parents=True, exist_ok=True)
    for name, (suffix, digest) in ARTIFACTS.items():
        dest = cache / name
        if not dest.exists():
            with urlopen(MODEL + suffix, timeout=90) as response:
                contents = response.read()
            if hashlib.sha256(contents).hexdigest() != digest:
                raise ValueError("Unexpected download for " + name)
            dest.write_bytes(contents)
        if hashlib.sha256(dest.read_bytes()).hexdigest() != digest:
            raise ValueError("Unexpected input hash for " + name)


def clock(minutes):
    return f"{minutes // 60:02}:{minutes % 60:02}"


def description(line, legs, prepared):
    minute = line["origin"]
    sentences = [f"The train leaves the depot at {clock(minute)}."]
    for stop, duration in zip(line["stops"], legs):
        minute += duration
        if prepared:
            sentences.append(f"The train arrives at {stop} at {clock(minute)}.")
        else:
            sentences.append(f"The next leg to {stop} takes {duration} minutes.")
    return " ".join(sentences)


def read(session, tokenizer, question, context):
    tokens = tokenizer.encode(question, context)
    ids = [i for i, seq in enumerate(tokens.sequence_ids) if seq == 1]
    start, end = session.run(
        None,
        {
            "input_ids": np.array([tokens.ids], dtype=np.int64),
            "attention_mask": np.array([tokens.attention_mask], dtype=np.int64),
        },
    )
    _, a, b = max(
        (float(start[0, a] + end[0, b]), a, b)
        for a in ids
        for b in ids
        if a <= b < a + 12
    )
    return context[tokens.offsets[a][0] : tokens.offsets[b][1]]


def capture(cache):
    fetch_assets(cache)
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    model = ort.InferenceSession(
        str(cache / "reader.onnx"), options, providers=["CPUExecutionProvider"]
    )
    tokenizer = Tokenizer.from_file(str(cache / "tokenizer.json"))
    data = json.loads((ROOT / "station.json").read_text())
    rows = []
    for shift in data["shifts"]:
        for guest, name, stop in shift["guests"]:
            line = data["lines"][name]
            live = list(line["legs"])
            if "change" in shift and shift["change"]["line"] == name:
                update = shift["change"]
                live[update["leg"] - 1] = update["minutes"]
            question = f"What time does the train arrive at {line['stops'][stop - 1]}?"
            expected = clock(line["origin"] + sum(live[:stop]))
            readings = {}
            for mode, legs, note in [
                ("raw", live, False),
                ("overnight", line["legs"], True),
                ("current", live, True),
            ]:
                context = description(line, legs, note)
                answer = read(model, tokenizer, question, context)
                times = re.findall(r"\b\d{2}:\d{2}\b", answer)
                readings[mode] = {
                    "context": context,
                    "span": answer,
                    "supportedTime": times == [expected],
                }
            rows.append(
                {
                    "shift": shift["id"],
                    "guest": guest,
                    "question": question,
                    "expected": expected,
                    "readings": readings,
                }
            )
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.write_text(
        json.dumps(capture(args.cache), indent=2, ensure_ascii=False) + "\n"
    )
