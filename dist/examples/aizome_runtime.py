"""Run the Aizome Dye House on Python 3.12.

Install langgraph==1.2.24 langgraph-checkpoint==4.3.2 langgraph-checkpoint-sqlite==3.1.3.
Run python aizome_runtime.py --out aizome-runs.json. No hosted model is used.
"""
import argparse
import inspect
import json
import operator
import sqlite3
import subprocess
import sys
import tempfile
from importlib.metadata import version
from pathlib import Path
from threading import Event
from typing import Annotated, TypedDict

from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.errors import InvalidUpdateError
from langgraph.graph import END, START, StateGraph

PATCH = {"crest": "crane crest", "dye": "indigo cloth"}


class Banner(TypedDict):
    patches: Annotated[list[str], operator.add]
    final: str


class OneTag(TypedDict):
    patches: list[str]


def combine_designs(left, right):
    """Each string identifies one design; duplicate submissions represent the same design."""
    return sorted(set(left).union(right))


class ByDesign(TypedDict):
    patches: Annotated[list[str], combine_designs]


def wire(state, workers, finish=None):
    builder = StateGraph(state)
    for name, node in workers.items():
        builder.add_node(name, node)
        builder.add_edge(START, name)
    if finish is None:
        for name in workers:
            builder.add_edge(name, END)
    else:
        builder.add_node("hang", finish)
        builder.add_edge(list(workers), "hang")
        builder.add_edge("hang", END)
    return builder


def measure_round(first):
    release = Event()
    reads = {}

    def tailor(name):
        def work(state):
            if name != first and not release.wait(10):
                raise TimeoutError("No streamed update arrived from the first bench")
            reads[name] = list(state["patches"])
            return {"patches": [PATCH[name]]}
        return work

    def finish(state):
        reads["hang"] = list(state["patches"])
        return {"final": " + ".join(sorted(state["patches"]))}

    graph = wire(Banner, {n: tailor(n) for n in PATCH}, finish).compile()
    updates = []
    for update in graph.stream({"patches": [], "final": ""}, stream_mode="updates"):
        updates.append(update)
        release.set()
    assert list(updates[0]) == [first]
    assert reads["crest"] == reads["dye"] == []
    assert set(reads["hang"]) == set(PATCH.values())
    return {"reads": reads, "updates": updates, "banner": updates[-1]["hang"]["final"]}


def measure_seam(schema, order):
    def worker(patch):
        return lambda _: {"patches": [patch]}

    returns = [PATCH["crest"], PATCH["dye"] if order == "parade" else PATCH["crest"]]
    graph = wire(schema, {"left": worker(returns[0]), "right": worker(returns[1])}).compile()
    try:
        state = graph.invoke({"patches": []})
        return {"writes": returns, "patches": state["patches"], "error": None}
    except InvalidUpdateError as error:
        return {"writes": returns, "patches": None, "error": type(error).__name__}


def invoke_order(graph, phase, config):
    initial = None if phase == "resume" else {"patches": [], "final": ""}
    return graph.invoke(initial, config, durability="sync")


def worker_process(folder, phase, broken, thread):
    audit = folder / "visits.db"
    with sqlite3.connect(audit) as db:
        db.execute("CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY, thread, worker, saw)")

    def record(who, patches):
        with sqlite3.connect(audit) as db:
            db.execute("INSERT INTO visits(thread, worker, saw) VALUES(?,?,?)",
                       (thread, who, json.dumps(patches)))

    def worker(name):
        def work(state):
            record(name, state["patches"])
            if name == broken and phase == "rain":
                raise ValueError("Workshop interrupted")
            return {"patches": [PATCH[name]]}
        return work

    def finish(state):
        record("hang", state["patches"])
        return {"final": " + ".join(sorted(state["patches"]))}

    config = {"configurable": {"thread_id": thread}}
    with SqliteSaver.from_conn_string(str(folder / "checkpoints.db")) as saver:
        graph = wire(Banner, {n: worker(n) for n in PATCH}, finish).compile(checkpointer=saver)
        try:
            invoke_order(graph, phase, config)
        except ValueError as error:
            if phase != "rain" or str(error) != "Workshop interrupted":
                raise
        snapshot = graph.get_state(config)
        stored = saver.get_tuple(config)
        view = {
            "thread": thread,
            "channel": stored.checkpoint["channel_values"]["patches"],
            "pending": [patch for _, key, batch in stored.pending_writes or []
                        if key == "patches" for patch in batch],
            "visible": snapshot.values,
            "next": list(snapshot.next),
            "tasks": {t.name: {"error": bool(t.error), "result": t.result} for t in snapshot.tasks},
        }
    with sqlite3.connect(audit) as db:
        view["visits"] = [dict(worker=w, saw=json.loads(s)) for w, s in db.execute(
            "SELECT worker, saw FROM visits WHERE thread=? ORDER BY id", (thread,))]
    return view


def capture(broken):
    def launch(phase, thread):
        # A new OS process opens the same SQLite files on every call.
        result = subprocess.run([sys.executable, __file__, "--worker", folder, phase, broken, thread],
                                check=True, capture_output=True, text=True, timeout=40)
        return json.loads(result.stdout)

    with tempfile.TemporaryDirectory(prefix="aizome-") as folder:
        rain = launch("rain", "parade")
        resumed = launch("resume", "parade")
        fresh = launch("start", "new-parade")
    done = "crest" if broken == "dye" else "dye"
    assert rain["channel"] == [] and rain["pending"] == [PATCH[done]]
    assert rain["visible"]["patches"] == [PATCH[done]] and rain["next"] == [broken]
    assert not rain["visible"]["final"] and rain["tasks"][broken]["error"]
    assert sum(v["worker"] == done for v in resumed["visits"]) == 1
    assert sum(v["worker"] == broken for v in resumed["visits"]) == 2
    assert all(v["saw"] == [] for v in resumed["visits"] if v["worker"] != "hang")
    assert fresh["visible"] == resumed["visible"]
    assert len(fresh["visits"]) == 3 and len(resumed["visits"]) == 4
    return {"rain": rain, "resume": resumed, "fresh": fresh}


def measure():
    result = {
        "versions": {name: version(name) for name in
                     ["langgraph", "langgraph-checkpoint", "langgraph-checkpoint-sqlite"]},
        "code": {
            "wire": inspect.getsource(wire).strip(),
            "tag": inspect.getsource(OneTag).strip(),
            "list": inspect.getsource(Banner).strip(),
            "design": inspect.getsource(combine_designs).strip() + "\n\n" + inspect.getsource(ByDesign).strip(),
            "resume": inspect.getsource(invoke_order).strip(),
        },
        "round": {n: measure_round(n) for n in PATCH},
        "seams": {kind: {order: measure_seam(cls, order) for order in ["parade", "twins"]}
                  for kind, cls in [("tag", OneTag), ("list", Banner), ("design", ByDesign)]},
        "storms": {n: capture(n) for n in PATCH},
    }
    assert result["seams"]["tag"]["parade"]["error"] == "InvalidUpdateError"
    assert len(result["seams"]["list"]["twins"]["patches"]) == 2
    assert result["seams"]["design"]["twins"]["patches"] == [PATCH["crest"]]
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path)
    parser.add_argument("--worker", nargs=4, help=argparse.SUPPRESS)
    args = parser.parse_args()
    if args.worker:
        folder, phase, broken, thread = args.worker
        print(json.dumps(worker_process(Path(folder), phase, broken, thread)))
    else:
        output = json.dumps(measure(), ensure_ascii=False, indent=2)
        if args.out:
            args.out.write_text(output + "\n")
        else:
            print(output)
