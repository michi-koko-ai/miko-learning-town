"""Measure one next-token distribution for each Temari counter prompt.

Install torch and transformers, then run python measure_temari.py --out temari-logits.json.
Pass --model-dir for offline use with the pinned snapshot.
"""
import argparse
import json
from pathlib import Path

MODEL = "HuggingFaceTB/SmolLM2-135M"
REVISION = "93efa2f097d58c2a74874c7e644dbc9b0cee75a2"
COLORS = ["red", "blue", "green", "gold"]


def measure(folder):
    import torch
    from transformers import AutoModelForCausalLM, AutoTokenizer

    torch.set_num_threads(2)
    options = {"local_files_only": True} if folder else {"revision": REVISION}
    tokenizer = AutoTokenizer.from_pretrained(folder or MODEL, **options)
    model = AutoModelForCausalLM.from_pretrained(
        folder or MODEL, torch_dtype=torch.float32, **options
    ).eval()
    tokens = [tokenizer.encode(" " + color, add_special_tokens=False) for color in COLORS]
    if any(len(row) != 1 for row in tokens):
        raise ValueError("Every label must be one token including its leading space.")
    ids = [row[0] for row in tokens]
    rows = {}
    for receipt in ["sealed", *COLORS]:
        prefix = "Koko received a sealed capsule containing a stamp. "
        if receipt != "sealed":
            prefix += f"The keeper opened the capsule and saw a {receipt} stamp. "
        prompt = prefix + "The color of the stamp was"
        with torch.inference_mode():
            logits = model(**tokenizer(prompt, return_tensors="pt")).logits[0, -1].float()
            rows[receipt] = dict(prompt=prompt, logits=logits[ids].tolist(),
                                 fullMass=logits.softmax(0)[ids].sum().item())
    return dict(model=MODEL, revision=REVISION, colors=COLORS, tokenIds=ids, rows=rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model-dir", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    data = measure(args.model_dir)
    args.out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(f"Measured {len(data['rows'])} prompts with four single-token colors.")
