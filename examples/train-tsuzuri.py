"""Train both tiny town models from scratch and export the browser weights.

python -m pip install torch==2.14.1 transformers==5.20.2 tokenizers==0.23.3
python train-tsuzuri.py --output ./tsuzuri-results
"""

import argparse
import json
from pathlib import Path

import torch
from tokenizers import Tokenizer, models, pre_tokenizers
from transformers import GPT2Config, GPT2LMHeadModel, PreTrainedTokenizerFast


VOCAB = (
    "[UNK] [pad] SYSTEM USER ASSISTANT TOOL PANTRY PLUM CHECK IN OUT SERVE ASK".split()
)
TEMPLATE = """{% for m in messages %}{{ m.role | upper }} {% if m.role == 'assistant' %}{% generation %}{{ m.content }}{% endgeneration %}{% else %}{{ m.content }}{% endif %} {% endfor %}"""


def scrolls():
    backend = Tokenizer(
        models.WordLevel({w: i for i, w in enumerate(VOCAB)}, unk_token="[UNK]")
    )
    backend.pre_tokenizer = pre_tokenizers.WhitespaceSplit()
    tokenizer = PreTrainedTokenizerFast(
        tokenizer_object=backend, unk_token="[UNK]", pad_token="[pad]"
    )
    tokenizer.chat_template = TEMPLATE
    batch = []
    for stock, reply in [("IN", "SERVE"), ("OUT", "ASK")]:
        roles = ["system", "user", "assistant", "tool", "assistant"]
        messages = [
            dict(role=r, content=v)
            for r, v in zip(roles, ["PANTRY", "PLUM", "CHECK", stock, reply])
        ]
        record = tokenizer.apply_chat_template(
            messages, tokenize=True, return_dict=True, return_assistant_tokens_mask=True
        )
        tokens, mask = record["input_ids"], record["assistant_masks"]
        assert [VOCAB[t] for t, m in zip(tokens, mask) if m] == ["CHECK", reply]
        batch.append((tokens, mask))
    return torch.tensor([r[0] for r in batch]), torch.tensor(
        [r[1] for r in batch]
    ).bool()


def fit(x, mask):
    torch.manual_seed(17)
    config = GPT2Config(
        vocab_size=len(VOCAB),
        n_positions=16,
        n_embd=24,
        n_layer=1,
        n_head=2,
        resid_pdrop=0,
        embd_pdrop=0,
        attn_pdrop=0,
        bos_token_id=None,
        eos_token_id=None,
        pad_token_id=1,
    )
    model = GPT2LMHeadModel(config)
    labels = x.masked_fill(~mask, -100)
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.012)
    for _ in range(100):
        out = model(x, labels=labels)
        manual = torch.nn.functional.cross_entropy(
            out.logits[:, :-1].reshape(-1, len(VOCAB)),
            labels[:, 1:].reshape(-1),
            ignore_index=-100,
        )
        torch.testing.assert_close(manual, out.loss)
        optimizer.zero_grad()
        manual.backward()
        optimizer.step()
    model.eval()
    with torch.no_grad():
        logits = model(x).logits
        torch.testing.assert_close(logits[0, :7], logits[1, :7])
        cases = [
            {
                "tokens": row[:length].tolist(),
                "logits": model(row[:length][None, :]).logits[0, -1].tolist(),
            }
            for row in x
            for length in range(1, len(row) + 1)
        ]
    weights = {
        k: v.detach().tolist()
        for k, v in model.state_dict().items()
        if k != "lm_head.weight"
    }
    return {"weights": weights, "heads": 2, "eps": config.layer_norm_epsilon}, cases


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    torch.set_num_threads(1)
    x, assistant = scrolls()
    final_only = assistant.clone()
    final_only[:, :-1] = False
    book = {"vocab": VOCAB, "models": {}}
    references = {"masks": assistant.tolist(), "cases": {}}
    for edition, mask in [("bound", assistant), ("last", final_only)]:
        weights, cases = fit(x, mask)
        book["models"][edition], references["cases"][edition] = weights, cases
        predictions = [
            VOCAB[max(range(len(VOCAB)), key=c["logits"].__getitem__)] for c in cases
        ]
        print(
            edition,
            "opening",
            predictions[4],
            "teacher-fed replies",
            predictions[8],
            predictions[18],
        )
    for name, data in [
        ("tsuzuri-weights.json", book),
        ("tsuzuri-reference.json", references),
    ]:
        (args.output / name).write_text(json.dumps(data, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
