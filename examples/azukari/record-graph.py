"""Compare a thread checkpoint with explicit profile reads in a LangGraph node."""

import argparse
import json
from dataclasses import dataclass
from importlib.metadata import version
from pathlib import Path
from typing import TypedDict

from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.runtime import Runtime
from langgraph.store.memory import InMemoryStore


class Order(TypedDict, total=False):
    parcel: str
    read_guest_profile: bool
    note_for_clerk: str


@dataclass
class Visit:
    shop: str
    guest: str


def run():
    shelves = InMemoryStore()
    saver = InMemorySaver()
    shelves.put(("bakery", "koko"), "flavor", {"value": "plum"})

    def serve(order: Order, runtime: Runtime[Visit]):
        clerk_note = [order.get("parcel", "no parcel on file")]
        if order["read_guest_profile"]:
            ns = (runtime.context.shop, runtime.context.guest)
            flavor = runtime.store.get(ns, "flavor")
            clerk_note.append(flavor.value["value"] if flavor else "no flavor on file")
        return {"note_for_clerk": " · ".join(clerk_note)}

    pattern = StateGraph(Order, context_schema=Visit)
    pattern.add_node("serve", serve)
    pattern.add_edge(START, "serve")
    pattern.add_edge("serve", END)
    graph = pattern.compile(checkpointer=saver, store=shelves)

    def visit(thread, guest, shop, fields):
        config = {"configurable": {"thread_id": thread}}
        result = graph.invoke(fields, config, context=Visit(shop, guest))
        return {
            "thread": thread,
            "shop": shop,
            "guest": guest,
            "looked_up_profile": fields["read_guest_profile"],
            "checkpoint_parcel": graph.get_state(config).values.get("parcel"),
            "note_for_clerk": result["note_for_clerk"],
        }

    morning = visit(
        "first-order",
        "koko",
        "bakery",
        {"parcel": "ribbon box", "read_guest_profile": True},
    )
    same = visit("first-order", "koko", "bakery", {"read_guest_profile": False})
    skipped = visit("second-order", "koko", "bakery", {"read_guest_profile": False})
    selected = visit("second-order", "koko", "bakery", {"read_guest_profile": True})
    stranger = visit("third-order", "michi", "bakery", {"read_guest_profile": True})
    ferry = visit("ferry-order", "koko", "ferry", {"read_guest_profile": True})
    rows = [morning, same, skipped, selected, stranger, ferry]
    assert [r["note_for_clerk"] for r in rows] == [
        "ribbon box · plum",
        "ribbon box",
        "no parcel on file",
        "no parcel on file · plum",
        "no parcel on file · no flavor on file",
        "no parcel on file · no flavor on file",
    ]
    assert [r["checkpoint_parcel"] for r in rows] == [
        "ribbon box",
        "ribbon box",
        None,
        None,
        None,
        None,
    ]
    return {
        "langgraph": version("langgraph"),
        "langgraph-checkpoint": version("langgraph-checkpoint"),
        "visits": rows,
    }


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("output", type=Path)
    destination = args.parse_args().output
    destination.write_text(json.dumps(run(), indent=2, ensure_ascii=False) + "\n")
    print(
        "Six native graph invocations checked across four order threads, two shops and two guests."
    )
