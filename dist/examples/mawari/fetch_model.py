"""Download the pinned public MLX weight and tokenizer files, validating LFS hashes."""

import hashlib
import json
from pathlib import Path
import sys
import urllib.request

REPO = "mlx-community/functiongemma-270m-it-4bit"
REVISION = "95c30bf2f45a0145d555808900312ac92a061a2f"
FILES = {
    "model.safetensors",
    "model.safetensors.index.json",
    "config.json",
    "generation_config.json",
    "chat_template.jinja",
    "tokenizer.json",
    "tokenizer_config.json",
}


def matches(data, entry):
    if len(data) != entry["size"]:
        return False
    if "lfs" in entry:
        return hashlib.sha256(data).hexdigest() == entry["lfs"]["oid"]
    # Small files use Git blob IDs, which include a length prefix.
    header = f"blob {len(data)}".encode() + bytes([0])
    return hashlib.sha1(header + data).hexdigest() == entry["oid"]


def main():
    path = Path(sys.argv[1])
    path.mkdir(exist_ok=True, parents=True)
    url = f"https://huggingface.co/api/models/{REPO}/tree/{REVISION}"
    with urllib.request.urlopen(url, timeout=30) as response:
        entries = {entry["path"]: entry for entry in json.load(response)}
    for name in sorted(FILES):
        entry = entries[name]
        dest = path / name
        if dest.is_file() and dest.stat().st_size == entry["size"]:
            if matches(dest.read_bytes(), entry):
                continue
        with urllib.request.urlopen(
            f"https://huggingface.co/{REPO}/resolve/{REVISION}/{name}", timeout=90
        ) as response:
            data = response.read()
        if not matches(data, entry):
            raise ValueError(f"Content mismatch for {name} at {REVISION}")
        dest.write_bytes(data)
        print(name, len(data), flush=True)


if __name__ == "__main__":
    main()
