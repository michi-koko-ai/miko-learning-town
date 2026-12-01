# /// script
# requires-python = ">=3.10"
# dependencies = ["transformers==4.53.3", "jinja2==3.1.6"]
# ///
"""Print the token tape submitted for a little ferry conversation. No weights are loaded."""
import argparse
import json
from pathlib import Path

from huggingface_hub import snapshot_download
from transformers import AutoTokenizer

MODELS = {
    "zephyr": ("HuggingFaceH4/zephyr-7b-beta", "892b3d7a7b1cf10c7a701c60881cd93df615734c"),
    "mistral": ("mistralai/Mistral-7B-Instruct-v0.1", "b1e7b9fc50d01ccbe4a30510386aba6f6adb1806"),
}
TURNS = [
    {"role": "user", "content": "One ferry ticket."},
    {"role": "assistant", "content": "Which pier?"},
    {"role": "user", "content": "Plum Pier."},
]
FILES = ["tokenizer.json", "tokenizer_config.json", "special_tokens_map.json", "chat_template.jinja"]
MODES = ["history", "start", "draft_closed", "draft_new", "continue"]


def render(mode, key, fixture_root=None):
    repo, revision = MODELS[key]
    path = fixture_root / key if fixture_root else Path(
        snapshot_download(repo, revision=revision, allow_patterns=FILES)
    )
    tokenizer = AutoTokenizer.from_pretrained(path, local_files_only=True, trust_remote_code=False)
    turns = list(TURNS)
    flags = {}
    if mode in ("draft_closed", "draft_new", "continue"):
        turns.append({"role": "assistant", "content": "One ticket for"})
    if mode in ("start", "draft_new"):
        flags["add_generation_prompt"] = True
    elif mode == "continue":
        flags["continue_final_message"] = True
    text = tokenizer.apply_chat_template(turns, tokenize=False, **flags)
    tokens = tokenizer.apply_chat_template(turns, tokenize=True, **flags)
    literal = tokenizer(text, add_special_tokens=False).input_ids
    if tokens != literal:
        raise ValueError("Rendered text and direct template tokenization disagree.")
    return {
        "model": key, "repo": repo, "revision": revision, "mode": mode, "messages": turns,
        "serialized": text, "ids": tokens, "bos": tokenizer.bos_token_id, "eos": tokenizer.eos_token_id,
        "encoded_with_extra_specials": tokenizer(text, add_special_tokens=True).input_ids,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", choices=MODELS)
    parser.add_argument("mode", choices=MODES)
    parser.add_argument("--fixture-root", type=Path, help="Directory containing local zephyr/ and mistral/ tokenizer files")
    args = parser.parse_args()
    print(json.dumps(render(args.mode, args.model, args.fixture_root), indent=2, ensure_ascii=False))
