"""Regenerate the browser's small tokenizer fixtures and verify every string and token ID."""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "examples"))
from fold_chat_ribbon import MODES, MODELS, render


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fixture-root", type=Path, help="Use local pinned tokenizer directories")
    parser.add_argument("--write", action="store_true", help="Refresh dist/origami-tapes.js")
    args = parser.parse_args()
    tapes = {name: {mode: render(mode, name, args.fixture_root) for mode in MODES} for name in MODELS}
    packed = json.dumps(tapes, ensure_ascii=False, separators=(",", ":"))
    source = (
        "/* Output of proof/origami-tokenizers.py using the two pinned tokenizers. */\n"
        + "const OrigamiTapes = " + packed + ";\n"
        + 'if (typeof module !== "undefined" && module.exports) module.exports = OrigamiTapes;\n'
    )
    target = ROOT / "dist/origami-tapes.js"
    if args.write:
        target.write_text(source)
    if target.read_text() != source:
        raise ValueError("The browser tapes differ from the original tokenizer outputs.")
    for name, cases in tapes.items():
        print(name, {key: len(value["ids"]) for key, value in cases.items()})
    print("PASS Ten source-generated ribbons match every serialized byte, token ID and model revision.")


if __name__ == "__main__":
    main()
