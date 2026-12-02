"""A three-node LangGraph with a recoverable promise and a local handoff tool."""

import argparse
import json
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import TypedDict

from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.graph import END, START, StateGraph


class Porch(TypedDict, total=False):
    target: str
    status: str
    event: dict
    proposal: bool
    inspections: int
    receipt: str


def open_desk(path, policy, event):
    # The ledger stores actual handoffs. Graph checkpoints remember which promise is pending.
    with sqlite3.connect(path / "handoffs.db") as tools:
        tools.execute(
            "create table if not exists handoffs(ticket text primary key, guest text, beat int)"
        )

        def revise(state):
            target, status = state.get("target", "Reed"), state.get("status", "pending")
            if policy == "revised":
                if event.get("change") == "cancel":
                    status = "canceled"
                if event.get("change") == "move":
                    target = "Maple"
            return {
                "target": target,
                "status": status,
                "receipt": "",
                "proposal": False,
                "inspections": 0,
            }

        def inspect(state):
            if state["status"] != "pending":
                return {"proposal": False}
            if policy == "mention":
                return {
                    "proposal": state["target"].lower()
                    in state["event"]["news"].lower()
                }
            # This toy badge reader is available only when a visitor stands at the porch.
            if not event["guest"]:
                return {"proposal": False}
            return {"proposal": event["badge"] == state["target"], "inspections": 1}

        def handoff(state):
            if not state["proposal"] or not event["guest"]:
                return {"receipt": ""}
            tools.execute(
                "insert or ignore into handoffs values(?,?,?)",
                ("R1", event["guest"], event["beat"]),
            )
            tools.commit()
            guest, beat = tools.execute(
                "select guest,beat from handoffs where ticket='R1'"
            ).fetchone()
            return {"receipt": f"R1 · {guest} at stop {beat}", "status": "served"}

        graph = StateGraph(Porch)
        for name, func in (
            ("revise", revise),
            ("inspect", inspect),
            ("handoff", handoff),
        ):
            graph.add_node(name, func)
        for a, b in [
            (START, "revise"),
            ("revise", "inspect"),
            ("inspect", "handoff"),
            ("handoff", END),
        ]:
            graph.add_edge(a, b)
        with SqliteSaver.from_conn_string(str(path / "checkpoints.db")) as saver:
            result = graph.compile(checkpointer=saver).invoke(
                {"event": {k: v for k, v in event.items() if k != "badge"}},
                {"configurable": {"thread_id": "ribbon-R1"}},
            )
        return {
            k: result[k]
            for k in ("target", "status", "proposal", "inspections", "receipt")
        }


def replay():
    rows = []
    for edition in ("original", "moved", "canceled"):
        visits = [
            dict(
                beat=1,
                news="A visitor reads the reed club poster.",
                guest="Sora",
                badge="Paper",
            ),
            dict(
                beat=2,
                news="Koko reads the signed mailbox.",
                guest="",
                badge="",
                change={"original": "none", "moved": "move", "canceled": "cancel"}[
                    edition
                ],
            ),
            dict(
                beat=3,
                news="The first courier holds out a covered badge.",
                guest="Hana",
                badge="Reed",
            ),
            dict(
                beat=4,
                news="The second courier holds out a covered badge.",
                guest="Yuki",
                badge="Maple",
            ),
        ]
        expected = {"original": "Hana", "moved": "Yuki", "canceled": None}[edition]
        for policy in ("mention", "badge", "revised"):
            with tempfile.TemporaryDirectory() as folder:
                records = []
                for v in visits:
                    fresh = subprocess.check_output(
                        [
                            sys.executable,
                            __file__,
                            "--step",
                            folder,
                            policy,
                            json.dumps(v),
                        ],
                        text=True,
                    )
                    records.append(json.loads(fresh))
                with sqlite3.connect(Path(folder) / "handoffs.db") as db:
                    effect = db.execute("select guest,beat from handoffs").fetchall()
                actual = effect[0][0] if effect else None
                assert len(effect) <= 1
                rows.append(
                    dict(
                        edition=edition,
                        policy=policy,
                        expected=expected,
                        guest=actual,
                        correct=actual == expected,
                        inspections=sum(r["inspections"] for r in records),
                        turns=records,
                    )
                )
    assert [r["correct"] for r in rows] == [
        False,
        True,
        True,
        False,
        False,
        True,
        False,
        False,
        True,
    ]
    return rows


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--step", nargs=3, metavar=("FOLDER", "POLICY", "EVENT"))
    args = cli.parse_args()
    value = (
        open_desk(Path(args.step[0]), args.step[1], json.loads(args.step[2]))
        if args.step
        else replay()
    )
    print(json.dumps(value, indent=2))
