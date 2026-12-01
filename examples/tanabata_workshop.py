"""Reproduce the Tanabata approval cases locally with scripted model decisions.

Python 3.12. Install langgraph==1.2.24, langgraph-checkpoint-sqlite==3.1.3,
openai-agents==0.26.1 and openai==3.61.0. Run python tanabata_workshop.py.
Use --graph-python and --sdk-python to run from separate installed environments.
The JSON on stdout contains observations from fresh processes and SQLite reads.
"""

import argparse
import asyncio
import json
import sqlite3
import subprocess
import sys
import tempfile
from importlib.metadata import version
from pathlib import Path
from typing import TypedDict

ORDER = "wish-7"
GUEST = "Koko"


class Wish(TypedDict):
    guest: str
    decision: bool


def prepare_shop(folder, keyed):
    with sqlite3.connect(folder / "shop.db") as db:
        db.execute("CREATE TABLE trail(event TEXT NOT NULL)")
        db.execute(
            "CREATE TABLE stars(id INTEGER PRIMARY KEY, wish TEXT NOT NULL, guest TEXT NOT NULL)"
        )
        if keyed:
            db.execute("CREATE UNIQUE INDEX one_wish ON stars(wish)")


def trace(folder, event):
    with sqlite3.connect(folder / "shop.db") as db:
        db.execute("INSERT INTO trail VALUES (?)", (event,))


def stamp(folder, guest, keyed):
    with sqlite3.connect(folder / "shop.db") as db:
        db.execute("BEGIN IMMEDIATE")
        if keyed:
            prior = db.execute(
                "SELECT id, guest FROM stars WHERE wish=?", (ORDER,)
            ).fetchone()
            if prior:
                if prior[1] != guest:
                    raise ValueError("This wish key belongs to another guest")
                db.execute("INSERT INTO trail VALUES ('return prior receipt')")
                return f"S-{prior[0]}"
        row = db.execute("INSERT INTO stars(wish,guest) VALUES (?,?)", (ORDER, guest))
        db.execute("INSERT INTO trail VALUES ('stamp paper')")
        return f"S-{row.lastrowid}"


def read_shop(folder):
    with sqlite3.connect(folder / "shop.db") as db:
        return {
            "receipts": [
                f"S-{row[0]}" for row in db.execute("SELECT id FROM stars ORDER BY id")
            ],
            "events": [
                row[0] for row in db.execute("SELECT event FROM trail ORDER BY rowid")
            ],
        }


def graph_turn(folder, policy, phase, approve):
    from langgraph.checkpoint.sqlite import SqliteSaver
    from langgraph.graph import END, START, StateGraph
    from langgraph.types import Command, interrupt

    def wish_window(state):
        trace(folder, "enter window")
        if policy == "early":
            stamp(folder, state["guest"], False)
        decision = interrupt({"wish": ORDER, "guest": state["guest"]})
        if policy == "guarded" and decision:
            stamp(folder, state["guest"], False)
        return {"decision": decision}

    with SqliteSaver.from_conn_string(str(folder / "graph.db")) as saver:
        builder = StateGraph(Wish)
        builder.add_node("window", wish_window)
        builder.add_edge(START, "window")
        builder.add_edge("window", END)
        graph = builder.compile(checkpointer=saver)
        input_state = (
            {"guest": GUEST, "decision": False}
            if phase == "pause"
            else Command(resume=approve)
        )
        output = graph.invoke(input_state, {"configurable": {"thread_id": ORDER}})
        pending = output.get("__interrupt__", ())
        return {
            "paused": bool(pending),
            "request": pending[0].value if pending else None,
            "decision": None if pending else output["decision"],
            "version": version("langgraph"),
            "saver": version("langgraph-checkpoint-sqlite"),
        }


async def sdk_turn(folder, policy, phase, approve):
    from agents import (
        Agent,
        Model,
        ModelResponse,
        RunConfig,
        Runner,
        RunState,
        Usage,
        function_tool,
    )
    from openai.types.responses import (
        ResponseFunctionToolCall,
        ResponseOutputMessage,
        ResponseOutputText,
    )

    class PaperClerk(Model):
        async def get_response(self, system_instructions, input, *args, **kwargs):
            outputs = (
                [
                    item
                    for item in input
                    if isinstance(item, dict)
                    and item.get("type") == "function_call_output"
                ]
                if isinstance(input, list)
                else []
            )
            if outputs:
                item = ResponseOutputMessage(
                    type="message",
                    role="assistant",
                    status="completed",
                    id="msg-7",
                    content=[
                        ResponseOutputText(
                            type="output_text",
                            text=str(outputs[-1]["output"]),
                            annotations=[],
                        )
                    ],
                )
            else:
                item = ResponseFunctionToolCall(
                    type="function_call",
                    call_id="call-7",
                    name="stamp_star",
                    arguments=json.dumps({"guest": GUEST}),
                )
            return ModelResponse(output=[item], usage=Usage(), response_id=None)

        async def stream_response(self, *args, **kwargs):
            raise NotImplementedError("The workshop uses non-streaming turns")
            yield

    @function_tool(needs_approval=True)
    def stamp_star(guest: str) -> str:
        """Stamp this guest's paper wish and return the workshop receipt."""
        trace(folder, "invoke stamp_star")
        return stamp(folder, guest, policy == "keyed")

    agent = Agent(name="PaperClerk", model=PaperClerk(), tools=[stamp_star])
    config = RunConfig(tracing_disabled=True)
    saved = folder / "pending.json"
    if phase == "pause":
        result = await Runner.run(agent, "Stamp my wish", run_config=config)
        saved.write_text(json.dumps(result.to_state().to_json()))
    else:
        state = await RunState.from_json(agent, json.loads(saved.read_text()))
        (item,) = state.get_interruptions()
        if approve:
            state.approve(item)
        else:
            state.reject(item, rejection_message="The guest declined")
        result = await Runner.run(agent, state, run_config=config)
    pending = result.interruptions
    request = None
    if pending:
        (item,) = pending
        request = {
            "tool": item.tool_name,
            "call": item.raw_item.call_id,
            "arguments": json.loads(item.raw_item.arguments),
        }
    return {
        "paused": bool(pending),
        "request": request,
        "answer": result.final_output,
        "version": version("openai-agents"),
        "client": version("openai"),
    }


def collect(graph_python, sdk_python):
    cases = {}
    for engine, policy in [
        ("graph", "early"),
        ("graph", "guarded"),
        ("sdk", "plain"),
        ("sdk", "keyed"),
    ]:
        for decision in ("approve", "decline"):
            key = f"{engine}-{policy}-{decision}"
            phases = ["pause", "resume"]
            if engine == "sdk" and decision == "approve":
                phases.append("replay")
            with tempfile.TemporaryDirectory() as temp:
                folder = Path(temp)
                prepare_shop(folder, policy == "keyed")
                snapshots = []
                for phase in phases:
                    python = graph_python if engine == "graph" else sdk_python
                    command = [
                        python,
                        str(Path(__file__).resolve()),
                        "--worker",
                        str(folder),
                        engine,
                        policy,
                        phase,
                        decision,
                    ]
                    output = json.loads(subprocess.check_output(command, text=True))
                    snapshots.append({"phase": phase, **output, **read_shop(folder)})
                cases[key] = snapshots
    return cases


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--worker", nargs=5, help=argparse.SUPPRESS)
    parser.add_argument("--graph-python", default=sys.executable)
    parser.add_argument("--sdk-python", default=sys.executable)
    args = parser.parse_args()
    if args.worker:
        directory, engine, policy, phase, decision = args.worker
        arguments = (Path(directory), policy, phase, decision == "approve")
        result = (
            graph_turn(*arguments)
            if engine == "graph"
            else asyncio.run(sdk_turn(*arguments))
        )
    else:
        result = collect(args.graph_python, args.sdk_python)
    print(json.dumps(result, ensure_ascii=False, indent=2))
