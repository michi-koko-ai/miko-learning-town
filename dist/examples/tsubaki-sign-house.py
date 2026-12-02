"""A two-agent festival board using WSGI, jsonpatch 1.48, json-merge-patch 0.3.0.

Run with Python 3.12. Requests pass through a local WSGI app in memory.
"""

import argparse
import io
import itertools
import json
from copy import deepcopy
from wsgiref.util import setup_testing_defaults

import json_merge_patch
import jsonpatch

JSON_PATCH = "application/json-patch+json"
MERGE_PATCH = "application/merge-patch+json"
START = {"guests": ["Miso", "Yuzu"], "fee": 2, "ribbon": "white"}
WEATHER = ("quiet", "arrival", "ribbon")
METHODS = {
    "queue": ("copy_list", "append", "check_seal", "refresh_append"),
    "fee": ("erase", "unknown", "remove"),
    "farewell": ("bare_index", "guard", "refresh_guard"),
}


class SignHouse:
    def __init__(self):
        self.board = deepcopy(START)
        self.revision = 0

    def __call__(self, env, start_response):
        tag = f'"board-{self.revision}"'
        status = "200 OK"
        if env["REQUEST_METHOD"] == "PATCH":
            patch = json.load(env["wsgi.input"])
            try:
                if env.get("HTTP_IF_MATCH", tag) != tag:
                    status = "412 Precondition Failed"
                else:
                    candidate = deepcopy(self.board)
                    if env["CONTENT_TYPE"] == JSON_PATCH:
                        candidate = jsonpatch.apply_patch(
                            candidate, patch, in_place=False
                        )
                    elif env["CONTENT_TYPE"] == MERGE_PATCH:
                        candidate = json_merge_patch.merge(candidate, patch)
                    else:
                        raise ValueError("unsupported patch media type")
                    self.board = candidate
                    self.revision += 1
            except jsonpatch.JsonPatchTestFailed:
                status = "409 Conflict"
        start_response(
            status,
            [
                ("Content-Type", "application/json"),
                ("ETag", f'"board-{self.revision}"'),
            ],
        )
        return [json.dumps(self.board).encode()]


def request(app, method="GET", patch=None, kind=JSON_PATCH, tag=None):
    env = {}
    setup_testing_defaults(env)
    body = json.dumps(patch).encode() if patch is not None else b""
    env.update(
        REQUEST_METHOD=method,
        PATH_INFO="/notice",
        CONTENT_TYPE=kind,
        CONTENT_LENGTH=str(len(body)),
    )
    env["wsgi.input"] = io.BytesIO(body)
    if tag is not None:
        env["HTTP_IF_MATCH"] = tag
    response = {}

    def accept(status, headers):
        response.update(status=int(status[:3]), tag=dict(headers)["ETag"])

    response["board"] = json.loads(b"".join(app(env, accept)))
    return {
        "method": method,
        **({"kind": kind, "patch": patch} if method == "PATCH" else {}),
        **({"ifMatch": tag} if tag else {}),
        **response,
    }


def run(task, visitor, method):
    app = SignHouse()
    morning = request(app)
    coworker = None
    if visitor == "arrival":
        coworker = request(
            app, "PATCH", [{"op": "add", "path": "/guests/0", "value": "Sora"}]
        )
    elif visitor == "ribbon":
        coworker = request(app, "PATCH", {"ribbon": "red"}, MERGE_PATCH)
    current = deepcopy(app.board)
    fresh = request(app) if method.startswith("refresh_") else None
    kind = JSON_PATCH
    tag = None
    if task == "queue":
        if method == "copy_list":
            patch = {"guests": [*morning["board"]["guests"], "Kuri"]}
            kind = MERGE_PATCH
        else:
            patch = [{"op": "add", "path": "/guests/-", "value": "Kuri"}]
            if method == "check_seal":
                tag = morning["tag"]
            if method == "refresh_append":
                tag = fresh["tag"]
        target = {**current, "guests": [*current["guests"], "Kuri"]}
    elif task == "fee":
        if method == "erase":
            patch = {"fee": None}
            kind = MERGE_PATCH
        elif method == "unknown":
            patch = [{"op": "replace", "path": "/fee", "value": None}]
        else:
            patch = [{"op": "remove", "path": "/fee"}]
        target = {**current, "fee": None}
    else:
        index = (fresh or morning)["board"]["guests"].index("Yuzu")
        slot = f"/guests/{index}"
        patch = [{"op": "replace", "path": "/ribbon", "value": "gold"}]
        if method != "bare_index":
            patch.append({"op": "test", "path": slot, "value": "Yuzu"})
        patch.append({"op": "remove", "path": slot})
        target = {
            **current,
            "ribbon": "gold",
            "guests": [g for g in current["guests"] if g != "Yuzu"],
        }
    attempted = request(app, "PATCH", patch, kind, tag)
    final = request(app)
    return dict(
        task=task,
        visitor=visitor,
        method=method,
        morning=morning,
        coworker=coworker,
        fresh=fresh,
        before=current,
        attempt=attempted,
        final=final,
        target=target,
        delivered=target == final["board"],
    )


def archive():
    cases = [
        run(task, visitor, method)
        for task, visitor in itertools.product(METHODS, WEATHER)
        for method in METHODS[task]
    ]
    lookup = {(c["task"], c["visitor"], c["method"]): c for c in cases}
    assert len(cases) == 30
    direct = lookup["queue", "arrival", "copy_list"]
    assert (
        direct["attempt"]["status"] == 200
        and "Sora" not in direct["final"]["board"]["guests"]
    )
    assert lookup["queue", "arrival", "check_seal"]["attempt"]["status"] == 412
    guarded = lookup["farewell", "arrival", "guard"]
    assert (
        guarded["attempt"]["status"] == 409
        and guarded["final"]["board"] == guarded["before"]
    )
    assert "fee" not in lookup["fee", "quiet", "erase"]["final"]["board"]
    assert lookup["fee", "quiet", "unknown"]["final"]["board"]["fee"] is None
    assert all(lookup["farewell", v, "refresh_guard"]["delivered"] for v in WEATHER)
    return cases


def play_press(shift, actions):
    if shift not in WEATHER or not isinstance(actions, list) or len(actions) > 96:
        raise ValueError("Unknown rehearsal")
    app = SignHouse()
    events = []
    slip = None
    opened = False
    outcome = "playing"

    def record(actor, result, **fields):
        events.append(
            dict(
                actor=actor,
                method=result["method"],
                status=result["status"],
                tag=result["tag"],
                board=result["board"],
                **fields,
            )
        )

    for action in actions:
        if outcome != "playing":
            raise ValueError("This rehearsal has ended")
        if action == "read":
            read = request(app)
            slip = {"tag": read["tag"], "board": read["board"]}
            record("Michi", read)
            continue
        if not isinstance(action, dict) or not slip:
            raise ValueError("Choose a tile from a read slip")
        slot, check = action.get("slot"), action.get("check")
        if (
            type(slot) is not int
            or not 0 <= slot < len(slip["board"]["guests"])
            or check not in ("bare", "name", "seal")
        ):
            raise ValueError("Invalid stamp")
        if not opened:
            opened = True
            if shift == "arrival":
                record(
                    "Koko",
                    request(
                        app,
                        "PATCH",
                        [{"op": "add", "path": "/guests/0", "value": "Sora"}],
                    ),
                )
            if shift == "ribbon":
                record("Koko", request(app, "PATCH", {"ribbon": "red"}, MERGE_PATCH))
        prev = list(app.board["guests"])
        path = f"/guests/{slot}"
        patch = [{"op": "replace", "path": "/ribbon", "value": "gold"}]
        if check == "name":
            patch.append({"op": "test", "path": path, "value": "Yuzu"})
        patch.append({"op": "remove", "path": path})
        written = request(
            app, "PATCH", patch, tag=slip["tag"] if check == "seal" else None
        )
        record("Michi", written, slot=slot, check=check)
        if written["status"] == 200:
            outcome = "delivered" if prev[slot] == "Yuzu" else "wrong-guest"
    final = request(app)
    return dict(
        version=1,
        shift=shift,
        actions=actions,
        events=events,
        board=final["board"],
        tag=final["tag"],
        slip=slip,
        outcome=outcome,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--case", nargs=3, metavar=("TASK", "VISITOR", "METHOD"))
    parser.add_argument(
        "--journal",
        type=argparse.FileType("r"),
        help="Replay a gate escort downloaded from the browser.",
    )
    args = parser.parse_args()
    if args.journal:
        try:
            log = json.load(args.journal)
            if not isinstance(log, dict):
                raise ValueError("Choose a receipt from the gate")
            native = play_press(log.get("shift"), log.get("actions"))
            if (
                json.dumps(native, sort_keys=True) != json.dumps(log, sort_keys=True)
                or native["outcome"] == "playing"
            ):
                raise ValueError(
                    "Readback or transaction history does not match a finished escort"
                )
            print(
                json.dumps(
                    {
                        "verified": len(native["events"]),
                        "outcome": native["outcome"],
                        "board": native["board"],
                    },
                    indent=2,
                )
            )
        except (ValueError, TypeError) as problem:
            parser.error(str(problem))
        raise SystemExit()
    cases = archive()
    if args.case:
        found = [
            c
            for c in cases
            if list(args.case) == [c["task"], c["visitor"], c["method"]]
        ]
        if not found:
            parser.error("Choose a task, visitor and method from the archive.")
        print(json.dumps(found[0], indent=2))
    else:
        print(json.dumps(cases, indent=2))
