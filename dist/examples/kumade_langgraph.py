"""Run with langgraph==1.2.24. No model service is required."""

import json
import operator
from typing import Annotated, TypedDict
from langchain_core.runnables import RunnableConfig
from langgraph.graph import StateGraph, START, END


class Ticket(TypedDict):
    selected: list[str]
    delivered: Annotated[list[str], operator.add]
    wraps: Annotated[list[list[str]], operator.add]
    help: bool
    wrap_steps: Annotated[list[int], operator.add]


def show(selected, policy, music=False):
    g = StateGraph(Ticket)
    g.add_node("desk", lambda s: {})
    g.add_node("helpdesk", lambda s: {"help": True})
    for name in ["paint", "dry"]:
        g.add_node(name, lambda s: {})
    for name in ["fan", "crane"]:
        g.add_node(name, lambda s, key=name: {"delivered": [key]})

    def wrap(state: Ticket, config: RunnableConfig):
        return {
            "wraps": [sorted(state["delivered"])],
            "wrap_steps": [config["metadata"]["langgraph_step"]],
        }

    g.add_node("wrap", wrap, defer=policy == "defer")
    if music:
        previous = START
        for beat in range(6):
            node = "drum" + str(beat)
            g.add_node(node, lambda state: {})
            g.add_edge(previous, node)
            previous = node
        g.add_edge(previous, END)

    def destinations(s):
        return [
            ("paint" if branch == "crane" else "fan") for branch in s["selected"]
        ] or ["helpdesk"]

    g.add_edge(START, "desk")
    g.add_conditional_edges("desk", destinations)
    g.add_edge("helpdesk", END)
    g.add_edge("paint", "dry")
    g.add_edge("dry", "crane")
    if policy == "all":
        g.add_edge(["crane", "fan"], "wrap")
    else:
        for source in ["crane", "fan"]:
            g.add_edge(source, "wrap")
    g.add_edge("wrap", END)
    r = g.compile().invoke(
        dict(selected=selected, delivered=[], wraps=[], wrap_steps=[], help=False)
    )
    return dict(
        policy=policy,
        selected=sorted(selected),
        wraps=r["wraps"],
        help=r["help"],
        music=music,
        wrap_steps=r["wrap_steps"],
    )


if __name__ == "__main__":
    for selected in [[], ["fan"], ["crane"], ["fan", "crane"]]:
        for policy in ["any", "all", "defer"]:
            row = show(selected, policy)
            print(json.dumps(row))
            if policy == "defer":
                assert row["wraps"] == ([sorted(selected)] if selected else [])
            if policy == "all" and len(selected) == 1:
                assert not row["wraps"]
            if len(selected) == 2 and policy == "any":
                assert row["wraps"] == [["fan"], ["crane", "fan"]]

    immediate = show(["fan"], "any", True)
    deferred = show(["fan"], "defer", True)
    assert immediate["wraps"] == deferred["wraps"] == [["fan"]]
    assert immediate["wrap_steps"][0] < deferred["wrap_steps"][0]
    for row in (immediate, deferred):
        print(json.dumps(row))
