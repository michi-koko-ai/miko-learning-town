"""Check the browser interpreter against pyperplan 2.1 on every offered order."""
import json
import runpy
import sys
from importlib.metadata import version
from pathlib import Path

assert version("pyperplan") == "2.1"
root = Path(__file__).resolve().parents[1] / "dist" / "examples"
reader = runpy.run_path(str(root / "onigiri.py"))
problem = Path(sys.argv[2]) / "order.pddl"
for index, case in enumerate(json.loads(Path(sys.argv[1]).read_text())):
    problem.write_text(case["pddl"])
    for row in case["samples"]:
        task = reader["read_task"](root / "onigiri-domain.pddl", problem, row["relaxed"])
        best = reader["breadth_first_search"](task)
        assert best is not None and len(best) == len(row["moves"]), (index, row)
        result = reader["replay"](task, row["moves"])
        assert result["delivered"] and result["frames"] == row["frames"], (index, result, row)
