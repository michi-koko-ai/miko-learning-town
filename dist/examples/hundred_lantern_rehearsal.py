"""Replay a small festival agent while the live delivery desk changes.

Requires langgraph (tested with 1.2.24). No API keys or network calls.
Run python hundred_lantern_rehearsal.py to see all cases.
"""
import json
import sqlite3
from contextlib import closing
from typing import TypedDict

from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph


class Ticket(TypedDict, total=False):
    order: str
    destination: str
    response: str


def rehearse(cue, counter, order="B17", old="Pine", live="Willow", edit="Plum"):
    """The graph owns a case history. SQLite owns the external world."""
    with closing(sqlite3.connect(":memory:")) as world:
        world.executescript("""
            CREATE TABLE register (order_id TEXT PRIMARY KEY, desk TEXT NOT NULL);
            CREATE TABLE receipt (order_id TEXT NOT NULL, desk TEXT NOT NULL);
        """)
        world.execute("INSERT INTO register VALUES (?, ?)", (order, old))
        calls = []

        def lookup(case):
            desk, = world.execute(
                "SELECT desk FROM register WHERE order_id = ?", (case["order"],)
            ).fetchone()
            calls.append(["lookup", desk])
            return {"destination": desk}

        def deliver(case):
            order, desk = case["order"], case["destination"]
            calls.append(["deliver", desk])
            previous = world.execute(
                "SELECT desk FROM receipt WHERE order_id = ? ORDER BY rowid LIMIT 1", (order,)
            ).fetchone()
            if counter == "match-request" and previous:
                if desk != previous[0]:
                    return {"response": "conflict"}
                return {"response": "reused " + previous[0]}
            with world:
                world.execute("INSERT INTO receipt VALUES (?, ?)", (order, desk))
            return {"response": "delivered " + desk}

        builder = StateGraph(Ticket)
        builder.add_node("lookup", lookup)
        builder.add_node("deliver", deliver)
        builder.add_edge(START, "lookup")
        builder.add_edge("lookup", "deliver")
        builder.add_edge("deliver", END)
        graph = builder.compile(checkpointer=InMemorySaver())
        thread = {"configurable": {"thread_id": order}}
        graph.invoke({"order": order}, thread)
        history = list(graph.get_state_history(thread))
        before_read = next(state for state in history if state.next == ("lookup",))
        after_read = next(state for state in history if state.next == ("deliver",))
        with world:
            world.execute("UPDATE register SET desk = ? WHERE order_id = ?", (live, order))
        calls.clear()
        if cue == "inspect":
            result = graph.get_state(after_read.config).values
        elif cue == "before-read":
            result = graph.invoke(None, before_read.config)
        elif cue == "after-read":
            result = graph.invoke(None, after_read.config)
        elif cue == "fork":
            branch = graph.update_state(after_read.config, {"destination": edit}, as_node="lookup")
            result = graph.invoke(None, branch)
        else:
            raise ValueError(cue)
        receipts = [row[0] for row in world.execute("SELECT desk FROM receipt ORDER BY rowid")]
        assert graph.get_state(after_read.config).values["destination"] == old
        return {
            "cue": cue, "counter": counter, "calls": calls,
            "original_saved_desk": old, "live_register": live,
            "case_desk": result["destination"], "result": result.get("response"),
            "receipts": receipts,
        }


if __name__ == "__main__":
    cues = ["inspect", "before-read", "after-read", "fork"]
    rows = [rehearse(cue, rule) for rule in ["append", "match-request"] for cue in cues]
    assert [row["calls"] for row in rows] == [
        [], [["lookup", "Willow"], ["deliver", "Willow"]],
        [["deliver", "Pine"]], [["deliver", "Plum"]]
    ] * 2
    assert [row["receipts"] for row in rows] == [
        ["Pine"], ["Pine", "Willow"], ["Pine", "Pine"], ["Pine", "Plum"]
    ] + [["Pine"]] * 4
    assert [row["result"] for row in rows] == [
        None, "delivered Willow", "delivered Pine", "delivered Plum",
        None, "conflict", "reused Pine", "conflict",
    ]
    rows.extend(rehearse(cue, rule, "M42", "Reed", "Cedar", "Iris")
                for rule in ["append", "match-request"] for cue in cues)
    print(json.dumps(rows, indent=2))
