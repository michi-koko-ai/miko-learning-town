# /// script
# requires-python = ">=3.10"
# dependencies = ["dspy==3.5.0"]
# ///
"""Use a derby program export with DSPy. Run: uv run examples/kite-dspy.py champion.json"""
import argparse
import json
from pathlib import Path
from typing import Literal

import dspy
from dspy.utils import DummyLM


class WeatherDecision(dspy.Signature):
    """Choose a kite action from one weather report."""

    gust: int = dspy.InputField()
    rain: bool = dspy.InputField()
    storm: bool = dspy.InputField()
    action: Literal["HOLD", "REEF", "LAUNCH"] = dspy.OutputField()


def predictor(program):
    if program.get("format") != "miko-kite-program/1":
        raise ValueError("Expected an exported Miko kite program")
    module = dspy.Predict(WeatherDecision.with_instructions(program["instructions"]))
    module.demos = [
        dspy.Example(gust=d["gust"], rain=d["rain"], storm=d["storm"], action=d["output"])
        .with_inputs("gust", "rain", "storm")
        for d in program["demonstrations"]
    ]
    return module


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("program", type=Path)
    parser.add_argument("--model", help="Optional configured DSPy model ID for a live model call")
    args = parser.parse_args()
    program = json.loads(args.program.read_text())
    module = predictor(program)
    model = dspy.LM(args.model) if args.model else DummyLM([{"action": "HOLD"}])
    weather = {"gust": 18, "rain": False, "storm": True}
    with dspy.context(lm=model):
        result = module(**weather)
    print(json.dumps({
        "candidate": program["candidate"],
        "adapter": "configured model" if args.model else "DSPy DummyLM with one prerecorded response",
        "demonstrations": len(module.demos),
        "weather": weather,
        "action": result.action,
        "messages": model.history[-1]["messages"],
    }, indent=2))


if __name__ == "__main__":
    main()
