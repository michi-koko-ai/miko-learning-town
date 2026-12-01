"""Measure a finite ticket language using the full-vocabulary next-token probabilities.

The published run used torch 2.14.1 and transformers 5.20.2 on CPU.
Run python measure_cascade.py --out cascade.json.
An offline copy of the pinned checkpoint can be passed with --model-dir.
"""
import argparse
import json
import math
from pathlib import Path

MODEL = "HuggingFaceTB/SmolLM2-135M"
REVISION = "93efa2f097d58c2a74874c7e644dbc9b0cee75a2"
GUESTS = ["Red Panda", "Red Fox", "Blue Jay"]
OPENING = '{"guest":"'
PROMPTS = {
    "counter": "A baker is printing a pickup label. The visitors are Red Panda, Red Fox and Blue Jay. The label says: ",
    "blue": "A blue bird brought a basket to the bakery. The visitors are Red Panda, Red Fox and Blue Jay. Print the customer's label: ",
}


def measure(folder=None):
    import torch
    import transformers
    from transformers import AutoModelForCausalLM, AutoTokenizer

    torch.set_num_threads(2)
    options = {"local_files_only": True} if folder else {"revision": REVISION}
    tokenizer = AutoTokenizer.from_pretrained(folder or MODEL, **options)
    model = AutoModelForCausalLM.from_pretrained(
        folder or MODEL, dtype=torch.float32, **options
    ).eval()
    labels = {}
    children = {}
    for guest in GUESTS:
        suffix = guest + '"}'
        tokens = tokenizer.encode(suffix, add_special_tokens=False)
        assert tokenizer.decode(tokens) == suffix
        labels[guest] = tokens
        for i, token in enumerate(tokens):
            children.setdefault(tuple(tokens[:i]), set()).add(token)
    rows = {}
    for name, text in PROMPTS.items():
        prompt = text + OPENING
        prefix = tokenizer.encode(prompt, add_special_tokens=False)
        branches = {}
        for suffix, allowed in children.items():
            with torch.inference_mode():
                values = model(torch.tensor([prefix + list(suffix)])).logits[0, -1]
                logp = values.double().log_softmax(0)
            branches[','.join(map(str, suffix))] = [
                {"id": token, "piece": tokenizer.decode([token]), "p": math.exp(logp[token].item())}
                for token in sorted(allowed)
            ]
        rows[name] = {"prompt": prompt, "branches": branches}
    return {"model": MODEL, "revision": REVISION, "torch":torch.__version__,
            "transformers":transformers.__version__, "opening":OPENING,
            "labels":labels,"rows":rows}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model-dir", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    data = measure(args.model_dir)
    args.out.write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n")
    for name,row in data["rows"].items():
        mass={}
        for guest,ids in data["labels"].items():
            terms = [next(e["p"] for e in row["branches"][",".join(map(str,ids[:i]))] if e["id"]==tok)
                     for i,tok in enumerate(ids)]
            mass[guest] = math.prod(terms)
        z=sum(mass.values())
        print(name, "accepted mass", z, "conditioned", {g:round(v/z,6) for g,v in mass.items()})
