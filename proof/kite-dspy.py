"""Smoke-test the real DSPy adapter with local prerecorded replies. Run using DSPy 3.5.0."""
import importlib.util
import json
from pathlib import Path
import subprocess
import dspy
from dspy.utils import DummyLM

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("kite_adapter", ROOT / "examples" / "kite-dspy.py")
adapter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(adapter)
for candidate, count in [("K0", 0), ("K1", 1), ("K2", 2), ("K3", 0)]:
    pack = json.loads(subprocess.check_output(
        ["node", "examples/kite-agent.cjs", candidate, "--pack"], cwd=ROOT, text=True,
    ))
    predictor = adapter.predictor(pack)
    lm = DummyLM([{"action": "HOLD"}])
    with dspy.context(lm=lm):
        result = predictor(gust=18, rain=False, storm=True)
    assert result.action == "HOLD"
    messages = lm.history[-1]["messages"]
    assert pack["instructions"] in messages[0]["content"]
    assert len(messages) == 2 + 2 * count
    assert [entry["role"] for entry in messages] == ["system"] + ["user", "assistant"] * count + ["user"]
    for i, demo in enumerate(pack["demonstrations"]):
        assert demo["output"] in messages[2 + 2*i]["content"]
    assert "18" in messages[-1]["content"]
print("PASS four exported programs preserve instructions and ordered demonstration turns through DSPy 3.5.0 Predict and DummyLM.")
