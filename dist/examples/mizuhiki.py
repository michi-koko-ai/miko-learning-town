"""Mizuhiki Knot House. Python 3.12, SNAKES==0.9.33 and langgraph==1.2.24.
python mizuhiki.py --archive workshop.json
python mizuhiki.py --journal mizuhiki-journal.json
All model suggestions in this lesson are scripted. No keys are required.
"""

import argparse
import json
from collections import deque
from importlib.metadata import version
from operator import add
from pathlib import Path
from typing import Annotated, TypedDict

from langgraph.graph import END, START, StateGraph
from snakes.nets import Expression, PetriNet, Place, Transition, Value, Variable

PLACES = ("order", "cord_job", "tag_job", "cord", "tag", "parcel")
GUESTS = ("ume", "sora")
START_KEY, FINISH_KEY = "100000", "000001"
CONFIGS = [(a, b) for a in ("both", "one") for b in ("all", "each")]
SHIFTS = ["both/all", "one/all", "both/each", "one/each"]


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def workshop(dispatch, release):
    edges = (
        {"fork": (["order"], ["cord_job", "tag_job"])}
        if dispatch == "both"
        else {
            "send_cord": (["order"], ["cord_job"]),
            "send_tag": (["order"], ["tag_job"]),
        }
    )
    edges.update(tie=(["cord_job"], ["cord"]), label=(["tag_job"], ["tag"]))
    if release == "all":
        edges["wrap"] = (["cord", "tag"], ["parcel"])
    else:
        edges.update(post_cord=(["cord"], ["parcel"]), post_tag=(["tag"], ["parcel"]))
    net = PetriNet("One guest")
    for place in PLACES:
        net.add_place(Place(place, [1] if place == "order" else []))
    for action, (needs, gives) in edges.items():
        net.add_transition(Transition(action))
        for p in needs:
            net.add_input(p, action, Value(1))
        for p in gives:
            net.add_output(p, action, Value(1))
    return net, edges


def atlas(dispatch, release):
    net, edges = workshop(dispatch, release)
    pending = deque([START_KEY])
    marks = {START_KEY: net.get_marking()}
    moves = {}
    fired = set()
    while pending:
        here = pending.popleft()
        moves[here] = {}
        for action in sorted(edges):
            net.set_marking(marks[here])
            t = net.transition(action)
            modes = t.modes()
            if not modes:
                continue
            fired.add(action)
            t.fire(modes[0])
            dest = "".join(str(len(net.place(p).tokens)) for p in PLACES)
            moves[here][action] = dest
            if dest not in marks:
                marks[dest] = net.get_marking()
                pending.append(dest)
    solved = {FINISH_KEY} & set(moves)
    while True:
        new = {
            k for k, exits in moves.items() if solved.intersection(exits.values())
        } - solved
        if not new:
            break
        solved.update(new)
    return dict(
        moves=moves,
        finish_from_all=len(solved) == len(moves),
        proper=all(k[-1] == "0" or k == FINISH_KEY for k in moves),
        dead=sorted(set(edges) - fired),
    )


def guest_net(cords, tags, same):
    net = PetriNet("Two guests")
    for name, tokens in [("cord", cords), ("tag", tags), ("delivery", [])]:
        net.add_place(Place(name, tokens))
    net.add_transition(Transition("wrap"))
    net.add_input("cord", "wrap", Variable("guest"))
    net.add_input("tag", "wrap", Variable("guest" if same else "second"))
    net.add_output(
        "delivery", "wrap", Expression("(guest,guest)" if same else "(guest,second)")
    )
    return net


def pair_modes(cords, tags, same=True):
    net = guest_net(cords, tags, same)
    out = []
    for m in net.transition("wrap").modes():
        out.append(m["guest"] + "/" + (m["guest"] if same else m["second"]))
    return sorted(out)


def mask_guests(bits):
    return [name for i, name in enumerate(GUESTS) if bits & (1 << i)]


class Order(TypedDict):
    marks: Annotated[list[str], add]
    receipts: Annotated[list[list[str]], add]
    ticks: Annotated[list[str], add]


def shift(dispatch, release):
    g = StateGraph(Order)
    g.add_node("issue", lambda _: {"ticks": ["issue"]})
    g.add_node("thread", lambda _: {"ticks": ["thread"]})
    g.add_node("tie", lambda _: {"marks": ["cord"], "ticks": ["tie"]})
    g.add_node("address", lambda _: {"marks": ["tag"], "ticks": ["address"]})
    g.add_node(
        "wrap", lambda state: {"receipts": [sorted(state["marks"])], "ticks": ["wrap"]}
    )
    g.add_edge(START, "issue")
    g.add_conditional_edges(
        "issue",
        lambda _: ["thread", "address"] if dispatch == "both" else ["address"],
        ["thread", "address"],
    )
    g.add_edge("thread", "tie")
    if release == "all":
        g.add_edge(["tie", "address"], "wrap")
    else:
        g.add_edge("tie", "wrap")
        g.add_edge("address", "wrap")
    g.add_edge("wrap", END)
    frames = []
    last = 0
    for state in g.compile().stream(
        dict(marks=[], receipts=[], ticks=[]), stream_mode="values"
    ):
        ticks = state["ticks"]
        frames.append(
            dict(
                ran=sorted(ticks[last:]),
                marks=sorted(state["marks"]),
                receipts=state["receipts"],
            )
        )
        last = len(ticks)
    return frames


def archive():
    return dict(
        versions={p: version(p) for p in ("SNAKES", "langgraph")},
        nets={a + "/" + b: atlas(a, b) for a, b in CONFIGS},
        pairs={
            f"{c}/{t}/{rule}": pair_modes(
                mask_guests(c), mask_guests(t), rule == "same"
            )
            for c in range(4)
            for t in range(4)
            for rule in ("same", "any")
        },
        shifts={a + "/" + b: shift(a, b) for a, b in CONFIGS},
    )


def check(j):
    data = archive()
    require(j["version"] == 1, "Unknown journal.")
    net = guest_net([], [], True)
    made = set()
    held = False
    delivered = []
    for line in j["desk"]:
        bits = line.split("/")
        kind = bits[0]
        require(
            len(bits) in (2, 3) and all(w in GUESTS for w in bits[1:]), "Unknown guest."
        )
        if kind in ("cord", "tag"):
            require(len(bits) == 2 and line not in made, "Duplicate work.")
            made.add(line)
            net.place(kind).add(bits[1])
            continue
        require(len(bits) == 3 and kind in ("hold", "wrap"), "Unknown desk action.")
        _, a, b = bits
        require(
            a in net.place("cord").tokens and b in net.place("tag").tokens,
            "A piece is missing.",
        )
        modes = [
            m for m in net.transition("wrap").modes() if m["guest"] == a and a == b
        ]
        if kind == "hold":
            require(not modes, "Held a matching pair.")
            held = True
            continue
        require(bool(modes), "Wrong guest.")
        net.transition("wrap").fire(modes[0])
        delivered.append(a)
    require(
        held and sorted(delivered) == sorted(GUESTS) and delivered == j["delivered"],
        "Unverified parcels.",
    )

    def follow(key, steps):
        pos = START_KEY
        for action in steps:
            pos = data["nets"][key]["moves"][pos][action]
        return pos

    require(len(j["repairs"]) == 2, "Two repairs required.")
    for i, rec in enumerate(j["repairs"]):
        key = ["one/all", "both/each"][i]
        pos = follow(key, rec["fault"])
        require(
            (
                not data["nets"][key]["moves"][pos] and pos != FINISH_KEY
                if i == 0
                else pos[-1] != "0" and pos != FINISH_KEY
            ),
            "Fault was not reproduced.",
        )
        require(follow("both/all", rec["repair"]) == FINISH_KEY, "Unfinished repair.")
    require(len(j["audits"]) == 4, "Four shifts required.")
    for key, rec in zip(SHIFTS, j["audits"]):
        frames = data["shifts"][key]
        receipts = frames[-1]["receipts"]
        require(
            rec
            == dict(
                key=key,
                count=len(receipts),
                last=receipts[-1] if receipts else [],
                contract=receipts == [["cord", "tag"]],
                frames=frames,
            ),
            "A native shift or forecast disagrees.",
        )
    seals = j.get("seals", [])
    require(isinstance(seals, list) and len(seals) <= 3, "Invalid seal trials.")
    for rec, rule in zip(seals, ["any", "ume", "same"]):
        c, t = rec["c"], rec["t"]
        require(
            all(type(m) is int and 0 <= m < 4 for m in (c, t)), "Invalid guest trays."
        )

        def choices(a, b):
            wanted = data["pairs"][f"{a}/{b}/same"]
            offered = data["pairs"][f"{a}/{b}/any"] if rule == "any" else wanted
            if rule == "ume":
                offered = [p for p in offered if p == "ume/ume"]
            return offered, wanted

        offered, wanted = choices(c, t)
        all_pairs = [choices(a, b) for a in range(4) for b in range(4)]
        unsafe = sum(bool(set(o) - set(w)) for o, w in all_pairs)
        missed = sum(bool(set(w) - set(o)) for o, w in all_pairs)
        require(
            rec
            == dict(
                rule=rule,
                c=c,
                t=t,
                offered=offered,
                wanted=wanted,
                unsafe=unsafe,
                missed=missed,
            ),
            "Seal record disagrees.",
        )
        require(
            bool(set(offered) - set(wanted))
            if rule == "any"
            else bool(set(wanted) - set(offered))
            if rule == "ume"
            else unsafe == missed == 0,
            "No witness for this trial.",
        )
    print(
        "Verified both guest identities, two observed faults and repairs, and four native LangGraph shifts."
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    opts = parser.add_mutually_exclusive_group(required=True)
    opts.add_argument("--archive", type=Path)
    opts.add_argument("--journal", type=Path)
    args = parser.parse_args()
    if args.archive:
        data = archive()
        args.archive.write_text(
            json.dumps(data, sort_keys=True, separators=(",", ":")) + "\n"
        )
        print(
            "Captured 27 reachable markings across four nets, 32 guest pairings and four native LangGraph histories."
        )
    else:
        check(json.loads(args.journal.read_text()))


if __name__ == "__main__":
    main()
