"""Hibiki Taiko Loft. Python 3.12, langgraph==1.2.24, langgraph-checkpoint-sqlite==3.1.3.
python hibiki.py --archive hibiki-native.json
python hibiki.py --journal hibiki-journal.json
Every score is freshly performed, closed, and reopened in a separate interpreter.
"""

import argparse
import itertools
import json
import sqlite3
import subprocess
import sys
import tempfile
from importlib.metadata import version
from pathlib import Path
from typing import Annotated, TypedDict

from langgraph.channels import DeltaChannel
from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.graph import END, START, StateGraph

SCORES = {"echo": [1, 2, 1], "fresh": [1, 2, 3], "parade": [1, 2, 1, 3]}
RULES = ("append", "batch", "seen")
CADENCES = (1, 2, 100)
JOBS = ("echo/batch/100", "echo/append/100", "echo/batch/1", "parade/seen/2")
CARDS = (("echo", "batch"), ("echo", "append"), ("parade", "seen"))
OPENERS = (["don", "ka", "echo"], ["don", "ka", "don"])
CONFIG = {"configurable": {"thread_id": "bandstand"}}


def distinct(ids):
    return list(dict.fromkeys(ids))


def reducer(rule):
    def update(score, writes):
        hits = [n for batch in writes for n in batch]
        if rule == "append":
            return score + hits
        if rule == "batch":
            return score + distinct(hits)
        return distinct(score + hits)

    return update


class AgentState(TypedDict):
    score: list[int]
    order: list[int]
    tool: str
    played: list[int]


def clerk():
    g = StateGraph(AgentState)
    g.add_node("inspect", lambda _: {})
    g.add_node("play_encore", lambda s: {"tool": "play_encore", "played": s["score"]})
    g.add_node("check_tickets", lambda _: {"tool": "check_tickets", "played": []})
    g.add_edge(START, "inspect")
    g.add_conditional_edges(
        "inspect",
        lambda s: "play_encore" if s["score"] == s["order"] else "check_tickets",
        ["play_encore", "check_tickets"],
    )
    for n in ("play_encore", "check_tickets"):
        g.add_edge(n, END)
    return g.compile()


def score_graph(ids, rule, cadence, saver):
    class Tape(TypedDict):
        score: Annotated[
            list[int], DeltaChannel(reducer(rule), snapshot_frequency=cadence)
        ]

    g = StateGraph(Tape)
    previous = START

    def drummer(n):
        return lambda _: {"score": [n]}

    for i, hit in enumerate(ids):
        name = f"hit_{i + 1}"
        g.add_node(name, drummer(hit))
        g.add_edge(previous, name)
        previous = name
    g.add_edge(previous, END)
    return g.compile(checkpointer=saver)


def all_keys():
    return [f"{p}/{r}/{n}" for p, r, n in itertools.product(SCORES, RULES, CADENCES)]


def read_or_play(folder, key, ids, perform):
    _, rule, frequency = key.split("/")
    db = Path(folder) / (key.replace("/", "-") + ".db")
    with sqlite3.connect(db, check_same_thread=False) as conn:
        saver = SqliteSaver(conn)
        graph = score_graph(ids, rule, int(frequency), saver)
        if perform:
            rows = [
                s["score"]
                for s in graph.stream({"score": []}, CONFIG, stream_mode="values")
            ]
        else:
            rows = []
            for state in reversed(list(graph.get_state_history(CONFIG))):
                record = saver.get_tuple(state.config)
                step = record.metadata["step"]
                if step < 0:
                    continue
                blob = record.checkpoint["channel_values"].get("score")
                writes = []
                if blob is None:
                    history = saver.get_delta_channel_history(
                        config=state.config, channels=["score"]
                    )["score"]
                    writes = [n for w in history["writes"] for n in w[2]]
                rows.append(
                    {
                        "step": step,
                        "snapshot": list(blob.value) if blob is not None else None,
                        "writes": writes,
                        "recovered": state.values["score"],
                    }
                )
            assert graph.get_state(CONFIG).values["score"] == rows[-1]["recovered"]
    conn.close()
    return rows


def sessions(extra):
    cases = {k: SCORES[k.split("/")[0]] for k in all_keys()}
    if extra:
        rule, cadence, ids = extra
        require(
            rule in RULES
            and cadence in CADENCES
            and isinstance(ids, list)
            and 0 < len(ids) <= 16
            and all(type(i) is int and 1 <= i <= 16 for i in ids),
            "Invalid studio shift.",
        )
        cases[f"studio/{rule}/{cadence}"] = ids
    return cases


def archive(extra=None):
    scorer = clerk()
    with tempfile.TemporaryDirectory(prefix="hibiki-") as temp:
        cases_to_run = sessions(extra)
        (Path(temp) / "studio.json").write_text(json.dumps(extra))
        live = {k: read_or_play(temp, k, ids, True) for k, ids in cases_to_run.items()}
        # The stage process has closed all SQLite connections before the reader starts.
        cmd = [sys.executable, str(Path(__file__).resolve()), "--read-session", temp]
        restored = json.loads(subprocess.check_output(cmd, text=True))
    cases = {}
    for k, performed in live.items():
        frames = restored[k]
        assert len(performed) == len(frames)
        for frame, score in zip(frames, performed):
            frame["live"] = score
        required = distinct(cases_to_run[k])

        def decide(score):
            s = scorer.invoke(dict(score=score, order=required, tool="", played=[]))
            return {"tool": s["tool"], "played": s["played"]}

        cases[k] = dict(
            frames=frames,
            stage=decide(performed[-1]),
            morning=decide(frames[-1]["recovered"]),
        )
    return {
        "langgraph": version("langgraph"),
        "sqlite_saver": version("langgraph-checkpoint-sqlite"),
        "cases": cases,
    }


def perform_actions(actions):
    notes = []
    ids = []
    for a in actions:
        if a == "echo":
            if not notes:
                raise ValueError("An echo needs a prior strike.")
            ids.append(1)
        elif a in ("don", "ka"):
            notes.append(a)
            ids.append(len(notes))
        else:
            raise ValueError("Unknown drum.")
    return notes, ids


def chunks(ids, mask):
    if type(mask) is not int or not 0 <= mask < 2 ** (len(ids) - 1):
        raise ValueError("Unknown divider.")
    batches = [[]]
    for i, n in enumerate(ids):
        batches[-1].append(n)
        if mask & (1 << i):
            batches.append([])
    return batches


def spool(pattern, rule, mask):
    ids = SCORES[pattern]
    update = reducer(rule)
    staged = []
    for group in chunks(ids, mask):
        staged = update(staged, [group])
    return dict(
        pattern=pattern, rule=rule, mask=mask, staged=staged, joined=update([], [ids])
    )


def require(test, msg):
    if not test:
        raise ValueError(msg)


def check(j):
    require(j["version"] == 1 and len(j["sets"]) == 2, "Expected two performances.")
    for commands, entry in zip(OPENERS, j["sets"]):
        notes, ids = perform_actions(commands)
        require(
            entry == dict(actions=commands, deliveries=ids, encore=notes),
            "Stage performance disagrees.",
        )
    require(len(j["spools"]) == 3, "Three spool records required.")
    for i, ((p, r), entry) in enumerate(zip(CARDS, j["spools"])):
        s = spool(p, r, entry["mask"])
        require(s == entry, "Spool result differs.")
        require(
            s["staged"] != s["joined"] if i == 0 else s["staged"] == s["joined"],
            "Missing regrouping witness.",
        )
        if i == 1:
            require(s["staged"] != distinct(SCORES[p]), "Missing duplicate delivery.")
        if i == 2:
            require(
                s["staged"] == distinct(SCORES[p]) and s["mask"] > 0,
                "Missing correct divided tape.",
            )
    commands = j.get("composition", [])
    require(isinstance(commands, list) and len(commands) <= 16, "Invalid composition.")
    _, ids = perform_actions(commands)
    studio = j.get("studio")
    extra = None
    if ids:
        require(isinstance(studio, dict), "Missing studio recorder.")
        extra = [studio["rule"], studio["cadence"], ids]
    else:
        require(studio is None, "A blank tape has no native performance.")
    refs = archive(extra)["cases"]
    if extra:
        key = f"studio/{extra[0]}/{extra[1]}"
        require(studio["run"] == refs[key], "Your own recovered studio score differs.")

    require(len(j["shifts"]) == 4, "Four checkpoint trials required.")
    for k, entry in zip(JOBS, j["shifts"]):
        ref = refs[k]
        f = ref["frames"][-1]
        pred = dict(
            live=len(f["live"]),
            morning=len(f["recovered"]),
            tool=ref["morning"]["tool"],
        )
        require(
            entry == dict(key=k, prediction=pred, run=ref),
            "A checkpoint, recovered score or tool decision differs.",
        )
    print(
        "Verified two performances, three regrouping experiments and four SQLite restarts in a separate Python process."
    )


def main():
    p = argparse.ArgumentParser(description=__doc__)
    options = p.add_mutually_exclusive_group(required=True)
    options.add_argument("--archive", type=Path)
    options.add_argument("--journal", type=Path)
    options.add_argument("--read-session", type=Path, help=argparse.SUPPRESS)
    args = p.parse_args()
    if args.read_session:
        print(
            json.dumps(
                {
                    k: read_or_play(args.read_session, k, ids, False)
                    for k, ids in sessions(
                        json.loads((args.read_session / "studio.json").read_text())
                    ).items()
                }
            )
        )
    elif args.archive:
        data = archive()
        args.archive.write_text(
            json.dumps(data, sort_keys=True, separators=(",", ":")) + "\n"
        )
        print(
            f"Captured {len(data['cases'])} native SQLite sessions and both decision paths."
        )
    else:
        check(json.loads(args.journal.read_text()))


if __name__ == "__main__":
    main()
