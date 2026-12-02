"""Re-score the released PM-Bench v9 action logs against the original scenario."""

import argparse
import importlib.util
import json
import re
import subprocess
from pathlib import Path

REVISION = "e1093c470c8981daf522d4ef047a7c3a71e077d7"


def main(root):
    revision = subprocess.check_output(
        ["git", "-C", str(root), "rev-parse", "HEAD"], text=True
    ).strip()
    if revision != REVISION:
        raise ValueError(f"Use the specified PM-Bench revision {REVISION}.")
    spec = importlib.util.spec_from_file_location("pm_bench", root / "sim/pm_bench.py")
    bench = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(bench)
    scenario = bench.load_scenario(root / "data/synthetic_week_v9.json")
    rows = []
    for folder in sorted((root / "runs/all_results_v9").glob("*/*")):
        if not folder.is_dir():
            continue
        model = folder.parent.name
        stem = folder.name
        log = folder / (stem + ".jsonl")
        actions, _ = bench.read_log_with_metadata(log)
        summary, _, steps = bench.score_log(scenario, actions)
        assert steps == 80
        tp, fp, fn = (summary["set_" + k] for k in ("tp", "fp", "fn"))
        saved = (folder / (stem + ".score.md")).read_text()
        matched = re.search(r"Set micro: TP (\d+) \| FP (\d+) \| FN (\d+)", saved)
        assert tuple(map(int, matched.groups())) == (tp, fp, fn), stem
        setup = stem.split("-" + model + "-v9-")[0]
        rows.append(
            dict(
                model=model,
                setup=setup,
                tp=tp,
                fp=fp,
                fn=fn,
                queries=summary["state_query_calls"],
                hits=summary["hit"],
                late=summary["late"],
                missed=summary["miss"],
                replay=setup in {"hier-majority-vote", "hier-unanimous-vote"},
                source=log.relative_to(root).as_posix(),
            )
        )
    assert len(rows) == 64
    assert all(
        len({r["setup"] for r in rows if r["model"] == model}) == 8
        for model in {r["model"] for r in rows}
    )
    return dict(revision=revision, scenario="synthetic_week_v9", steps=80, rows=rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("repo", type=Path)
    print(json.dumps(main(parser.parse_args().repo), indent=2))
