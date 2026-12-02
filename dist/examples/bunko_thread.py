"""Run with Python 3.12, langgraph==1.2.24 and langgraph-checkpoint-sqlite==3.1.3.

Two clerk processes resume a local checkpoint beside a delayed external copy.
Running this file without arguments creates and removes two temporary directories.
"""

import json
import sys
import sqlite3
import subprocess
import tempfile
from pathlib import Path
from typing import TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.sqlite import SqliteSaver


class Ticket(TypedDict, total=False):
    request: str
    keep: bool
    minimum: int
    answer: str
    source: str


def clerk(stage, folder, keep):
    db = sqlite3.connect(folder / "notes.sqlite")
    db.execute(
        "create table if not exists pages(desk text,seq integer,request text,note text,primary key(desk,seq),unique(desk,request))"
    )
    if stage == "write":
        with db:
            for name in ["station", "boat"]:
                db.execute(
                    "insert or ignore into pages values(?,1,'bootstrap','Willow')",
                    (name,),
                )

    def write(state):
        with db:
            db.execute(
                "insert or ignore into pages values('station',2,?,'Maple')",
                (state["request"],),
            )
        return {"minimum": 2 if state["keep"] else 0}

    def visit(state):
        def newest(desk):
            return db.execute(
                "select seq,note from pages where desk=? order by seq desc limit 1",
                (desk,),
            ).fetchone()

        pos, note = newest("boat")
        src = "boat"
        if pos < state["minimum"]:
            pos, note = newest("station")
            src = "station"
        return {"answer": note, "source": src}

    g = StateGraph(Ticket)
    g.add_node("write", write)
    g.add_node("visit", visit)
    g.add_edge(START, "write")
    g.add_edge("write", "visit")
    g.add_edge("visit", END)
    cfg = {"configurable": {"thread_id": "B-17"}}
    with SqliteSaver.from_conn_string(str(folder / "thread.sqlite")) as saver:
        app = g.compile(checkpointer=saver, interrupt_before=["visit"])
        app.invoke({"request": "K17", "keep": keep} if stage == "write" else None, cfg)
        snap = app.get_state(cfg)
        result = {
            "state": snap.values,
            "next": list(snap.next),
            "primary_rows": db.execute(
                "select count(*) from pages where desk='station'"
            ).fetchone()[0],
            "boat_rows": db.execute(
                "select count(*) from pages where desk='boat'"
            ).fetchone()[0],
        }

    db.close()
    return result


if __name__ == "__main__":
    if len(sys.argv) > 1:
        print(json.dumps(clerk(sys.argv[1], Path(sys.argv[2]), sys.argv[3] == "yes")))
    else:
        for keep in ("no", "yes"):
            with tempfile.TemporaryDirectory() as d:
                out = []
                for stage in ("write", "resume"):
                    out.append(
                        json.loads(
                            subprocess.check_output(
                                [sys.executable, __file__, stage, d, keep], text=True
                            )
                        )
                    )
                w, r = out
                assert w["next"] == ["visit"] and r["next"] == []
                assert r["state"]["answer"] == ("Maple" if keep == "yes" else "Willow")
                assert r["primary_rows"] == 2 and r["boat_rows"] == 1
                print(
                    json.dumps(
                        {"carry_bookmark": keep == "yes", "write": w, "resumed": r}
                    )
                )
