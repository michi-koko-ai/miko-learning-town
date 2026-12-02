"""Pause a LangGraph dispatch and reopen its checkpoint in a new process."""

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
from langgraph.types import Command, interrupt


class Train(TypedDict, total=False):
    proposal: str
    revision: int
    review: dict
    outcome: str


def run_visit(folder, visit, policy, case):
    with sqlite3.connect(folder / "line.db") as db:
        db.execute(
            "create table if not exists ticket (id integer primary key, destination text, revision integer, driver text)"
        )
        db.execute(
            "create table if not exists departures (id integer primary key, destination text)"
        )
        db.execute("insert or ignore into ticket values (1, 'Moon', 1, 'helper')")
        db.commit()

        def draft(_state):
            dest, rev, _driver = db.execute(
                "select destination, revision, driver from ticket where id=1"
            ).fetchone()
            return {"proposal": dest, "revision": rev}

        def review(state):
            choice = interrupt(
                {"destination": state["proposal"], "revision": state["revision"]}
            )
            return {"review": choice}

        def dispatch(state):
            choice = state["review"]
            if choice["decision"] == "dismiss":
                return {"outcome": "dismissed"}
            dest = choice.get("destination", state["proposal"])
            dest_now, rev, driver = db.execute(
                "select destination, revision, driver from ticket where id=1"
            ).fetchone()
            if policy == "current" and (
                driver != "helper" or rev != choice["revision"] or dest != dest_now
            ):
                return {"outcome": "held for a fresh instruction"}
            db.execute("insert into departures values (1, ?)", (dest,))
            db.commit()
            return {"outcome": "departed for " + dest}

        g = StateGraph(Train)
        for fn in (draft, review, dispatch):
            g.add_node(fn.__name__, fn)
        for a, b in [
            (START, "draft"),
            ("draft", "review"),
            ("review", "dispatch"),
            ("dispatch", END),
        ]:
            g.add_edge(a, b)
        with SqliteSaver.from_conn_string(str(folder / "thread.db")) as saver:
            app = g.compile(checkpointer=saver)
            config = {"configurable": {"thread_id": "lantern"}}
            if visit == "pause":
                result = app.invoke({}, config)
                assert result["__interrupt__"][0].value == {
                    "destination": "Moon",
                    "revision": 1,
                }
                assert not db.execute("select 1 from departures").fetchone()
                return {"status": "paused", "proposed": "Moon", "revision": 1}
            answer = {"decision": "approve", "revision": 1}
            if case == "dismiss":
                answer["decision"] = "dismiss"
            if case in {"edit", "guest_changed"}:
                db.execute(
                    "update ticket set destination='Bloom', revision=2 where id=1"
                )
                if case == "edit":
                    answer.update(destination="Bloom", revision=2)
            if case == "operator_takes_lever":
                db.execute("update ticket set driver='player' where id=1")
            db.commit()
            result = app.invoke(Command(resume=answer), config)
            departures = [
                r[0] for r in db.execute("select destination from departures")
            ]
            return {"status": result["outcome"], "departures": departures}


def experiment():
    rows = []
    for policy in ["frozen", "current"]:
        for case in [
            "approve",
            "dismiss",
            "edit",
            "guest_changed",
            "operator_takes_lever",
        ]:
            with tempfile.TemporaryDirectory() as tmp:
                visits = [
                    json.loads(
                        subprocess.check_output(
                            [
                                sys.executable,
                                __file__,
                                "--visit",
                                stage,
                                "--folder",
                                tmp,
                                "--policy",
                                policy,
                                "--case",
                                case,
                            ]
                        )
                    )
                    for stage in ["pause", "resume"]
                ]
            wanted = {"approve": ["Moon"], "edit": ["Bloom"]}.get(case, [])
            rows.append(
                dict(
                    policy=policy,
                    case=case,
                    pause=visits[0],
                    result=visits[1],
                    expected=wanted,
                    matches=wanted == visits[1]["departures"],
                )
            )
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--visit", choices=["pause", "resume"])
    parser.add_argument("--folder", type=Path)
    parser.add_argument("--policy", choices=["frozen", "current"])
    parser.add_argument("--case")
    args = parser.parse_args()
    data = (
        run_visit(args.folder, args.visit, args.policy, args.case)
        if args.visit
        else experiment()
    )
    print(json.dumps(data, indent=2))
