"""Play the token lab from a terminal with Python 3.12 and tiktoken==0.14.0.

Run python koinobori_tailor.py --text '猫'. The first run fetches the published
vocabularies. --rules emits the exact subset needed for the game's fixed lines.
--oracle prints native token IDs for independent browser-engine verification.
"""

import argparse
import json
from importlib.metadata import version

import regex
import tiktoken
from tiktoken._educational import bpe_encode, bpe_train

ENCODINGS = ("cl100k_base", "o200k_base")
CORPUS = "koi koi koi koko koko ko"
SIGNS = [
    "猫",
    "🎏",
    "ねこ",
    "鯉のぼり",
    "cat",
    " cat",
    "Koko saw two carp.",
    "ココは鯉を二匹見た。",
]
CARGO = {
    "system": {"role": "system", "content": "Give the tray count and receipt."},
    "goal": {"role": "user", "content": "猫がねこパンを予約できる？"},
    "note": {"role": "user", "content": "Yesterday we saw carp."},
    "call": {"role": "assistant", "tool": "read_tray", "id": "c7"},
    "results": {
        "full": {"role": "tool", "id": "c7", "content": "猫パンは一個。伝票は猫-7。"},
        "compact": {"role": "tool", "id": "c7", "content": "1; 猫-7"},
        "count": {"role": "tool", "id": "c7", "content": "1"},
        "wrong": {"role": "tool", "id": "c9", "content": "1; 猫-7"},
        "none": None,
    },
}


def pack(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def lines():
    yield from ((f"sign:{i}", sign) for i, sign in enumerate(SIGNS))
    yield "answer", "1 · 猫-7"
    for note in (0, 1):
        for call in (0, 1):
            for kind, result in CARGO["results"].items():
                rows = [CARGO["system"], CARGO["goal"]]
                if note:
                    rows.append(CARGO["note"])
                if call:
                    rows.append(CARGO["call"])
                if result:
                    rows.append(result)
                yield f"cargo:{note}:{call}:{kind}", pack(rows)


def workshop_rules(encoder):
    # Preserve the encoder's native pre-token boundaries. Every intermediate
    # BPE merge is a contiguous byte substring of one such piece.
    pieces = []
    index = {}
    arrangements = {}
    ranks = {}
    for name, text in lines():
        tokens = regex.findall(encoder._pat_str, text)
        assert "".join(tokens) == text
        arrangements[name] = []
        for token in tokens:
            if token not in index:
                index[token] = len(pieces)
                pieces.append(token)
                raw = token.encode()
                for start in range(len(raw)):
                    for end in range(start + 1, len(raw) + 1):
                        part = raw[start:end]
                        rank = encoder._mergeable_ranks.get(part)
                        if rank is not None:
                            ranks[part.hex()] = rank
            arrangements[name].append(index[token])
    return {"pieces": pieces, "lines": arrangements, "ranks": ranks}


def native_report(encoder, text):
    ids = encoder.encode_ordinary(text)
    spans = [encoder.decode_single_token_bytes(i).hex() for i in ids]
    assert bytes.fromhex("".join(spans)).decode("utf-8") == text
    return {"ids": ids, "bytes": spans}


def receiving_alphabet(encoders):
    # Cache both the correct and the deliberately misaddressed receipt bytes.
    source, target = encoders["o200k_base"], encoders["cl100k_base"]
    output = {}
    for text in (SIGNS[0], SIGNS[3]):
        for token in source.encode_ordinary(text) + target.encode_ordinary(text):
            try:
                output[token] = target.decode_single_token_bytes(token).hex()
            except KeyError:
                output[token] = None
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--text")
    group.add_argument("--rules", action="store_true")
    group.add_argument("--oracle", action="store_true")
    args = parser.parse_args()
    encoders = {name: tiktoken.get_encoding(name) for name in ENCODINGS}
    if args.text is not None:
        result = {k: native_report(e, args.text) for k, e in encoders.items()}
    elif args.rules:
        result = {
            "version": version("tiktoken"),
            "corpus": CORPUS.split(),
            "signs": SIGNS,
            "cargo": CARGO,
            "receiving": receiving_alphabet(encoders),
            "encodings": {k: workshop_rules(e) for k, e in encoders.items()},
        }
    else:
        ranks = bpe_train(CORPUS, 259, r"[a-z]+", visualise=None)
        result = {
            "toy": {
                "learned": [b.decode("ascii") for b in ranks if ranks[b] >= 256],
                "heldOut": bpe_encode(ranks, b"koikoko", visualise=None),
            }
        }
        if args.oracle:
            result["native"] = {
                k: {key: native_report(e, s) for key, s in lines()}
                for k, e in encoders.items()
            }
        else:
            result["cat"] = {k: native_report(e, "猫") for k, e in encoders.items()}
            result["dispatch"] = {
                k: {
                    key: len(e.encode_ordinary(s))
                    for key, s in lines()
                    if key in {"cargo:0:1:full", "cargo:0:1:compact", "answer"}
                }
                for k, e in encoders.items()
            }
    print(
        json.dumps(
            result,
            ensure_ascii=False,
            separators=(",", ":") if args.rules else None,
            indent=None if args.rules else 2,
        )
    )


if __name__ == "__main__":
    main()
