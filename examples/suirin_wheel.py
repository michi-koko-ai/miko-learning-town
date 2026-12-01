"""Run the mill harness with Python 3. Use --all for all detector settings.

The clock and kiln due times are simulated. Tile moves are real filesystem
renames in a temporary workshop. The controller receives receipts and budgets.
"""

import argparse
import itertools
import json
import tempfile
from pathlib import Path

ORDERS = None
SETTINGS = None
DETECTORS = ("call", "pair", "cycle", "rack", "rank")
RESPONSES = ("repair", "handoff")
WAITS = ("poll", "join", "fit")


def repeating(items, width, patience):
    need = width * patience
    return len(items) >= need and items[-need:] == items[-width:] * patience


def stalled(events, detector, patience):
    recent = []
    for event in reversed(events):
        if event["act"] != "step":
            break
        recent.insert(0, event)
    pairs = [(e["tool"], e["observation"]) for e in recent]
    if detector == "call":
        return repeating([p[0] for p in pairs], 1, patience)
    if detector in {"pair", "cycle"}:
        return repeating(pairs, 1, patience) or (
            detector == "cycle" and repeating(pairs, 2, patience)
        )
    if len(recent) < patience:
        return False
    key = "rack" if detector == "rack" else "rank"
    before = events[-patience - 1][key] if len(events) > patience else 0
    return all(e[key] == before for e in recent[-patience:])


def choose(bounds, state, rule):
    handle = state["handle"]
    if handle and handle["due"] > state["tick"] and rule["wait"] != "poll":
        left = bounds["tiles"] - state["rack"]
        if rule["wait"] == "fit" and (
            handle["due"] + left > bounds["deadline"]
            or state["calls"] + 1 + left > bounds["limit"]
        ):
            return "hand"
        return "wait"
    if stalled(state["events"], rule["detector"], rule["patience"]):
        return (
            "switch" if rule["response"] == "repair" and not state["spare"] else "hand"
        )
    return "step"


class Workshop:
    def __init__(self, path, order):
        self.order = order
        self.hopper, self.press, self.rack = [
            Path(path, n) for n in ("hopper", "press", "rack")
        ]
        for folder in (self.hopper, self.press, self.rack):
            folder.mkdir()
        for n in range(order["tiles"]):
            (self.hopper / f"tile-{n + 1:02}.tile").touch()
        self.tick = 0
        self.spare = False
        self.handle = None
        self.gate = "center"
        self.status = "running"
        self.events = []

    def position(self):
        seated = len(list(self.rack.iterdir()))
        item = next(self.press.iterdir(), None)
        stage = {".raised": 1, ".aligned": 2}[item.suffix] if item else 0
        return seated, stage

    def state(self):
        rack, phase = self.position()
        return dict(
            tick=self.tick,
            calls=len(self.events),
            rack=rack,
            phase=phase,
            gate=self.gate,
            spare=self.spare,
            handle=self.handle,
            status=self.status,
            events=list(self.events),
        )

    def advance(self, action):
        o = self.order
        kind = o["kind"]
        cost = 1
        rack, phase = self.position()
        if action == "hand":
            tool, obs = "handoff", "Keeper received the open order"
            self.status = "handed"
        elif action == "switch":
            cost, tool = 2, "engage_spare"
            if self.tick + cost <= o["deadline"]:
                self.spare, obs = True, "Spare belt engaged"
            else:
                obs = "Closing bell before belt engagement"
        elif action == "wait":
            stop = min(self.handle["due"], o["deadline"])
            cost, tool = stop - self.tick, "wait_for_kiln"
            obs = (
                "Kiln signalled ready"
                if stop == self.handle["due"]
                else "Closing bell before kiln signal"
            )
        elif kind == "kiln" and self.tick < o["due"]:
            self.handle = {"id": "kiln-" + o["id"], "due": o["due"]}
            tool, obs = "poll_kiln", f"Live kiln ticket, due at tick {o['due']}"
        elif kind == "broken" or (kind == "jam" and not self.spare):
            tool, obs = "turn_wheel", "Axle slips. No tile seated"
        elif kind == "cycle" and not self.spare:
            self.gate = "west" if self.gate == "east" else "east"
            tool, obs = "set_" + self.gate, f"Gate {self.gate}. Hopper unchanged"
        elif kind == "press":
            tool = ("lift_tile", "align_tile", "seat_tile")[phase]
            if phase == 0:
                tile = min(self.hopper.iterdir())
                tile.rename(self.press / tile.with_suffix(".raised").name)
            else:
                tile = next(self.press.iterdir())
                suffix, folder = (
                    (".aligned", self.press) if phase == 1 else (".tile", self.rack)
                )
                tile.rename(folder / tile.with_suffix(suffix).name)
            obs = f"Tile {rack + 1} " + ("raised", "aligned", "seated")[phase]
        else:
            tile = min(self.hopper.iterdir())
            tile.rename(self.rack / tile.name)
            tool, obs = "turn_wheel", f"Tile {rack + 1} seated"
        self.tick = min(self.tick + cost, o["deadline"])
        rack, phase = self.position()
        self.events.append(
            dict(
                act=action,
                tool=tool,
                observation=obs,
                tick=self.tick,
                rack=rack,
                rank=3 * rack + phase,
            )
        )
        if self.status == "running":
            if rack == o["tiles"]:
                self.status = "served"
            elif self.tick >= o["deadline"]:
                self.status = "clock"
            elif len(self.events) >= o["limit"]:
                self.status = "limit"


def experiment(orders, rule):
    runs = []
    totals = dict(served=0, appropriate=0, early=0, expired=0, decisions=0, ticks=0)
    for order in orders:
        with tempfile.TemporaryDirectory() as path:
            workshop = Workshop(path, order)
            bounds = {k: order[k] for k in ("tiles", "deadline", "limit")}
            while workshop.status == "running":
                workshop.advance(choose(bounds, workshop.state(), rule))
            run = dict(id=order["id"], **workshop.state())
        runs.append(run)
        if run["status"] == "served":
            totals["served"] += 1
        elif run["status"] == "handed":
            cannot_finish = order["kind"] == "broken" or (
                order["kind"] == "kiln"
                and order["due"] + order["tiles"] > order["deadline"]
            )
            totals["appropriate" if cannot_finish else "early"] += 1
        else:
            totals["expired"] += 1
        totals["ticks"] += run["tick"]
        totals["decisions"] += run["calls"]
    return dict(rule=rule, runs=runs, totals=totals)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true")
    args = parser.parse_args()
    cases = (
        ORDERS
        or json.loads(Path(__file__).with_name("suirin-orders.json").read_text())[
            "night"
        ]
    )
    if args.all:
        result = [
            experiment(cases, dict(detector=d, patience=p, response=r, wait=w))
            for d, p, r, w in itertools.product(DETECTORS, (2, 3, 4), RESPONSES, WAITS)
        ]
    else:
        result = experiment(
            cases,
            SETTINGS
            or dict(detector="rank", patience=2, response="repair", wait="fit"),
        )
    print(json.dumps(result))
