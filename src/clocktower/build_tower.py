"""Build the clocktower's finite practice paths by actually running the local SQLite runtime."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "examples"))
from clocktower_runtime import connect, perform, snapshot

# Each bell event is a real runtime command. The UI displays the outcome recorded by SQLite.
COMMANDS = {
    "claim_m": ("Issue Michi a work ticket", "claim", {"worker":"michi"}),
    "claim_k": ("Send Koko to claim the job", "claim", {"worker":"koko"}),
    "tick2": ("Wind forward two ticks", "tick", {"ticks":2}),
    "tick3": ("Let the spirit delay Michi three ticks", "tick", {"ticks":3}),
    "renew": ("Send Michi’s heartbeat", "renew", {"worker":"michi","epoch":1}),
    "fence": ("Carry Koko’s newer seal to the bell", "fence", {"epoch":2}),
    "old": ("Deliver Michi’s delayed command", "deliver", {"epoch":1}),
    "new": ("Deliver Koko’s plum command", "deliver", {"epoch":2}),
    "changed": ("Try amber under the same order ID", "deliver", {"epoch":2,"tone":"amber"}),
    "ack_old": ("Acknowledge using Michi’s expired ticket", "ack", {"worker":"michi","epoch":1}),
    "ack_changed": ("Acknowledge an amber chime", "ack", {"worker":"koko","epoch":2,"tone":"amber"}),
    "ack": ("Acknowledge Koko’s plum receipt", "ack", {"worker":"koko","epoch":2}),
}
# Tuples carry (command, expected runtime outcome, next room). A rejected attempt can stay in a room.
ROOMS = {
    "entry": (1, "Start the matinee job", "The bakery has ordered one plum chime. Give Michi a three-tick lease to run the job.", [("claim_m","claimed","owned")]),
    "owned": (1, "Move the clock", "Koko can try the queue while Michi is working. Advance the clock to just before the lease deadline.", [("claim_k","busy","owned"),("tick2","advanced","heartbeat")]),
    "heartbeat": (1, "Keep Michi’s turn", "At tick two, Michi can send a heartbeat. Watch what changes on the queue board.", [("renew","renewed","renewed"),("claim_k","busy","heartbeat")]),
    "renewed": (1, "Meet the clock spirit", "The heartbeat extended the lease to tick five. The spirit stops Michi before her pending bell command arrives.", [("claim_k","busy","renewed"),("tick3","advanced","expiry")]),
    "expiry": (1, "Hand over the ticket", "The clock has reached the deadline. Try the old heartbeat, then let Koko claim the same job.", [("renew","no_live_lease","expiry"),("claim_k","claimed","fork")]),
    "fork": (2, "Race two messengers", "Michi carries seal 1. Koko carries seal 2. The queue has issued both, but the bell has seen neither. Choose which message reaches the bell first.", [("fence","fenced","registered"),("old","rang","old_first")]),
    "registered": (2, "Release the delayed command", "The keeper has recorded seal 2. Michi wakes up and sends her old bell command.", [("old","stale_epoch","blocked")]),
    "blocked": (2, "Let Koko ring", "The bell rejected the older token. Koko still has to perform the requested effect.", [("new","rang","new_done")]),
    "old_first": (2, "Recover the first chime", "The older message arrived while the bell’s highest seen token was zero. Try Koko’s copy of the same request.", [("new","replayed","old_done")]),
    "new_done": (2, "New seal arrived first", "The bell rejected the stale command and Koko rang once.", []),
    "old_done": (2, "Old command arrived first", "Michi rang once. Koko recovered the original receipt for the same order.", []),
    "echo": (3, "Recover a lost reply", "The tool succeeded but its reply was lost. Deliver the same plum order once more and inspect the receipt.", [("new","replayed","clash")]),
    "clash": (3, "Catch the spirit’s wrong color", "The spirit has changed the requested tone while keeping the original order ID. See what the bell does.", [("changed","intent_conflict","handoff")]),
    "handoff": (3, "Close the queue job", "Find the current lease and the receipt for the original order. Use both to acknowledge completion.", [("ack_old","no_live_lease","handoff"),("ack_changed","missing_matching_receipt","handoff"),("ack","acked","done")]),
    "done": (3, "Plum Bell timekeeper badge earned", "Both delivery orders produced one chime. The current worker closed the job with the matching receipt.", []),
}


def execute(db, key):
    _, action, kwargs = COMMANDS[key]
    return perform(db, action, **kwargs)


def build():
    paths = {"entry": []}
    queue = ["entry"]
    rooms = {}
    while queue:
        key = queue.pop(0)
        level, title, prompt, edges = ROOMS[key]
        db = connect(":memory:")
        for event in paths[key]:
            execute(db, event)
        state = snapshot(db)
        room = dict(level=level, title=title, prompt=prompt, state=state, choices=[])
        rooms[key] = room
        for command, status, following in edges:
            test = connect(":memory:")
            db.backup(test)
            result = execute(test, command)
            assert result["status"] == status, (key, command, result)
            outcome = snapshot(test)
            test.close()
            room["choices"].append(dict(command=command, label=COMMANDS[command][0], result=result, next=following))
            if following == key:
                assert outcome == state, (key, command)
            if following not in paths:
                paths[following] = paths[key] + [command]
                queue.append(following)
        db.close()
        # Both outcomes reach the same persistent state. The browser rewinds to the fork for one comparison.
        if key == "new_done" and "echo" not in paths:
            paths["echo"] = paths[key]
            queue.append("echo")
    assert set(rooms) == set(ROOMS)
    assert rooms["old_done"]["state"] == rooms["new_done"]["state"] == rooms["echo"]["state"]
    assert rooms["done"]["state"]["job"]["done"] == 1
    assert len(rooms["done"]["state"]["chimes"]) == 1
    return rooms


if __name__ == "__main__":
    rooms = build()
    packed = json.dumps(rooms, ensure_ascii=False, separators=(",", ":"))
    (ROOT/"dist/clocktower-book.js").write_text(
        "/* Scenarios recorded from examples/clocktower_runtime.py. */\nconst ClocktowerBook = " + packed +
        ';\nif (typeof module !== "undefined" && module.exports) module.exports = ClocktowerBook;\n'
    )
