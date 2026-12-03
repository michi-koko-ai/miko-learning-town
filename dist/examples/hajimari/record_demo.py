"""Capture a local model deciding whether to call a fictional bakery or ferry tool."""

import json
import re
import sys
from importlib.metadata import version
from pathlib import Path

from mlx_lm import generate, load, stream_generate
from mlx_lm.sample_utils import make_sampler


def function(name, description, argument, allowed):
    return {
        "type": "function",
        "function": {
            "name": name,
            "description": description,
            "parameters": {
                "type": "object",
                "properties": {argument: {"type": "string", "enum": allowed}},
                "required": [argument],
            },
        },
    }


TOOLS = [
    function(
        "read_tray",
        "Read today's stock and price for one bakery bun.",
        "bun",
        ["plum", "sesame"],
    ),
    function(
        "read_board",
        "Read today's departure gate for a colored ferry.",
        "ferry",
        ["blue", "red"],
    ),
]
REQUESTS = [
    ("plum", "What is the current price of a plum bun at the bakery?"),
    ("sesame", "Is there a sesame bun left today?"),
    ("blue", "Which gate does the blue ferry leave from today?"),
    ("red", "Look up the red ferry's departure gate."),
    ("hello", "Say hello to Koko."),
]
OBSERVATIONS = {
    "read_tray": {
        "plum": {"price_coins": 3, "stock": 1},
        "sesame": {"price_coins": 2, "stock": 0},
    },
    "read_board": {"blue": {"gate": "Willow"}, "red": {"gate": "Cedar"}},
}
SYSTEM = {
    "role": "developer",
    "content": "You are a model that can do function calling with the following functions",
}


def parse_proposal(raw):
    match = re.fullmatch(
        r"\s*<start_function_call>call:(read_tray|read_board)\{(bun|ferry):<escape>([a-z]+)<escape>\}<end_function_call>\s*",
        raw,
    )
    if not match:
        return None
    name, key, value = match.groups()
    if (
        key != {"read_tray": "bun", "read_board": "ferry"}[name]
        or value not in OBSERVATIONS[name]
    ):
        return None
    return name, key, value


def capture(model, tokenizer, mode, price):
    records = []
    worked = mode in {"example", "bounded"}
    stop = mode in {"plain-stop", "bounded"}
    primer = []
    if worked:
        primer = [
            {"role": "user", "content": "Read the sesame bun's price."},
            {
                "role": "assistant",
                "tool_calls": [
                    {
                        "type": "function",
                        "function": {
                            "name": "read_tray",
                            "arguments": {"bun": "sesame"},
                        },
                    }
                ],
            },
            {
                "role": "tool",
                "name": "read_tray",
                "content": {"price_coins": 2, "stock": 0},
            },
            {
                "role": "assistant",
                "content": "The sesame bun costs two coins and is sold out.",
            },
        ]
    cases = REQUESTS if price == 3 else REQUESTS[:1]
    for id_, question in cases:
        base = [] if mode == "alone" else [SYSTEM, *primer]
        messages = [*base, {"role": "user", "content": question}]

        def reply(stop_at_call=False):
            tools = [] if mode == "alone" else TOOLS
            prompt = tokenizer.apply_chat_template(
                messages, tools=tools, tokenize=False, add_generation_prompt=True
            )
            if stop_at_call:
                chunks = []
                closing = tokenizer.convert_tokens_to_ids("<end_function_call>")
                for response in stream_generate(
                    model,
                    tokenizer,
                    prompt=prompt,
                    max_tokens=72,
                    sampler=make_sampler(temp=0),
                ):
                    chunks.append(response.text)
                    if response.token == closing:
                        break
                return "".join(chunks)
            return generate(
                model,
                tokenizer,
                prompt=prompt,
                max_tokens=72,
                sampler=make_sampler(temp=0),
            )

        raw = reply(stop)
        record = {"id": id_, "question": question, "proposal": raw}
        parsed = None if mode == "alone" else parse_proposal(raw)
        if parsed:
            name, key, value = parsed
            observation = dict(OBSERVATIONS[name][value])
            if name == "read_tray" and value == "plum":
                observation["price_coins"] = price
            messages.append(
                {
                    "role": "assistant",
                    "tool_calls": [
                        {
                            "type": "function",
                            "function": {"name": name, "arguments": {key: value}},
                        }
                    ],
                }
            )
            messages.append({"role": "tool", "name": name, "content": observation})
            record.update(
                tool=name, arguments={key: value}, observation=observation, next=reply()
            )
        records.append(record)
    return {"mode": mode, "price": price, "records": records}


def main():
    model, tokenizer = load(sys.argv[1])
    runs = [
        capture(model, tokenizer, mode, 3)
        for mode in ("alone", "plain", "plain-stop", "example", "bounded")
    ]
    runs.extend(capture(model, tokenizer, "bounded", price) for price in (2, 4))
    data = {
        "checkpoint": "mlx-community/functiongemma-270m-it-4bit",
        "revision": "95c30bf2f45a0145d555808900312ac92a061a2f",
        "runtime": {name: version(name) for name in ("mlx-lm", "mlx", "transformers")},
        "runs": runs,
    }
    Path(sys.argv[2]).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    for run in runs:
        print(
            run["mode"],
            run["price"],
            len(run["records"]),
            sum("tool" in r for r in run["records"]),
            flush=True,
        )


if __name__ == "__main__":
    main()
