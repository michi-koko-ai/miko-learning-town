"""Run the bridge guild comparison with Python 3.12 and google-adk==2.15.1.
Run python guild_receipts.py > guild-receipts.json. All effects are in-memory.
"""

import json
import sqlite3
from importlib.metadata import version

from google.adk.evaluation.eval_case import IntermediateData, Invocation
from google.adk.evaluation.eval_metrics import EvalMetric, ToolTrajectoryCriterion
from google.adk.evaluation.trajectory_evaluator import TrajectoryEvaluator
from google.genai.types import Content, FunctionCall, Part

REF = [("stamp", "East"), ("stamp", "West")]
CASES = [
    ("Roster order", REF, "plain"),
    ("West first", REF[::-1], "plain"),
    ("Extra lookup", [("peek", "East"), *REF], "plain"),
    ("Courier echo", [*REF, REF[-1]], "plain"),
    ("Echo at a keyed receiver", [*REF, REF[-1]], "keyed"),
    ("Receiver misses West", REF, "miss"),
]


def as_invocation(calls):
    return Invocation(
        invocation_id="bridge",
        user_content=Content(
            role="user", parts=[Part(text="Stamp East and West once each.")]
        ),
        intermediate_data=IntermediateData(
            tool_uses=[FunctionCall(name=op, args={"gate": gate}) for op, gate in calls]
        ),
    )


def deliver(calls, mode):
    with sqlite3.connect(":memory:") as db:
        db.execute("create table receipts (gate text not null)")
        if mode == "keyed":
            db.execute("create unique index single_stamp on receipts(gate)")
        for op, gate in calls:
            if op == "peek":
                db.execute(
                    "select count(*) from receipts where gate=?", (gate,)
                ).fetchone()
            elif mode != "miss" or gate != "West":
                db.execute("insert or ignore into receipts values (?)", (gate,))
        return dict(
            db.execute("select gate,count(*) from receipts group by gate order by gate")
        )


def collect():
    metrics = {
        kind: TrajectoryEvaluator(
            eval_metric=EvalMetric(
                metric_name="tool_trajectory_avg_score",
                criterion=ToolTrajectoryCriterion(threshold=1, match_type=kind),
            )
        )
        for kind in ("EXACT", "IN_ORDER", "ANY_ORDER")
    }
    rows = []
    for label, calls, mode in CASES:
        receipt = deliver(calls, mode)
        scores = {
            kind: metric.evaluate_invocations(
                [as_invocation(calls)], [as_invocation(REF)]
            ).overall_score
            for kind, metric in metrics.items()
        }
        rows.append(
            dict(
                name=label,
                calls=calls,
                receiver=mode,
                scores=scores,
                receipt=receipt,
                correct=receipt == {"East": 1, "West": 1},
            )
        )
    return dict(adk=version("google-adk"), reference=REF, rows=rows)


if __name__ == "__main__":
    print(json.dumps(collect(), ensure_ascii=False, indent=2))
