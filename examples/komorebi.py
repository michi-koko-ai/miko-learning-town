"""Replay the town crossing with py_trees 2.6.0. Install with python -m pip install py_trees==2.6.0."""
import argparse
import json
import re
from pathlib import Path

import py_trees as pt

Status = pt.common.Status


def replay(card):
    if not isinstance(card, dict) or card.get("format") != "komorebi-1":
        raise ValueError("Expected a Komorebi route card.")
    order, policy = card["order"], card["policy"]
    if (not re.fullmatch(r"[A-Za-z0-9_-]{1,16}", order["id"])
            or order["kind"] not in ("choice", "bridge")
            or not re.fullmatch("[OC]{1,8}", order["weather"])):
        raise ValueError("Invalid crossing order.")
    if not all(type(policy[k]) is bool for k in ("sequenceMemory", "selectorMemory", "reuseTicket")):
        raise ValueError("Each switch must be a boolean.")
    frames, events = [], []
    charges = 0
    signal = None
    route = None

    class Permit(pt.behaviour.Behaviour):
        def update(self):
            events.append("permit:open" if signal == "O" else "permit:closed")
            return Status.SUCCESS if signal == "O" else Status.FAILURE

    class Travel(pt.behaviour.Behaviour):
        def initialise(self):
            nonlocal charges
            self.steps = 0
            if self.name == "ferry":
                if policy["reuseTicket"] and charges:
                    events.append("ferry:reuse1")
                else:
                    charges += 1
                    events.append(f"ferry:ticket{charges}")

        def update(self):
            nonlocal route
            route = self.name
            self.steps += 1
            events.append(f"{route}:step{self.steps}")
            return Status.RUNNING if self.steps == 1 else Status.SUCCESS

        def terminate(self, new_status):
            if new_status == Status.INVALID and self.status == Status.RUNNING:
                events.append(f"{self.name}:invalid")

    bridge = pt.composites.Sequence(
        "Checked bridge", memory=policy["sequenceMemory"],
        children=[Permit("permit"), Travel("bridge")])
    root = bridge
    if order["kind"] == "choice":
        root = pt.composites.Selector(
            "Choose route", memory=policy["selectorMemory"],
            children=[bridge, Travel("ferry")])
    for bell, signal in enumerate(order["weather"], 1):
        events = []
        route = None
        root.tick_once()
        frames.append(dict(bell=bell, signal=signal, events=events,
                           route=route, root=root.status.name, charges=charges))
        if root.status != Status.RUNNING:
            break
    return frames


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--replay", type=Path, help="route card downloaded from the game")
    group.add_argument("--batch", type=Path, help="JSON list of route cards")
    args = parser.parse_args()
    if args.replay:
        result = replay(json.loads(args.replay.read_text()))
    elif args.batch:
        result = [replay(card) for card in json.loads(args.batch.read_text())]
    else:
        result = [replay(dict(format="komorebi-1", order=dict(id="D12", kind="bridge", weather="OC"),
                              policy=dict(sequenceMemory=memory, selectorMemory=False, reuseTicket=False)))
                  for memory in (False, True)]
    print(json.dumps(result, ensure_ascii=False))
