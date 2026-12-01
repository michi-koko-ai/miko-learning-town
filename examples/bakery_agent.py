"""Run the town's first agent with Python 3. The model is a deterministic teaching policy.

python3 bakery_agent.py --case available
python3 bakery_agent.py --case empty
python3 bakery_agent.py --case available --db bun.sqlite --pause-after-effect
python3 bakery_agent.py --case available --db bun.sqlite
"""
import argparse
import json
import sqlite3

ORDER = "koko-breakfast-7"
GOAL = "Reserve one sesame bun if available. Otherwise report it sold out."


def model(observations):
    """A real chat-model adapter would return the same tool-or-final shape."""
    if "reserve_bun" in observations:
        slip = observations["reserve_bun"]["receipt"]
        return {"final": f"Reserved one sesame bun. Receipt {slip}."}
    if "read_stock" not in observations:
        return {"tool": "read_stock", "arguments": {"item": "sesame"}}
    if observations["read_stock"]["count"] == 0:
        return {"final": "The live tray is empty. No bun was reserved."}
    return {"tool": "reserve_bun", "arguments": {"item": "sesame", "quantity": 1, "order": ORDER}}


def run_tool(db, proposal):
    """The harness grants only these two operations with these arguments."""
    name, args = proposal["tool"], proposal["arguments"]
    if name == "read_stock" and args == {"item": "sesame"}:
        return {"count": db.execute("SELECT count FROM tray").fetchone()[0]}
    if name != "reserve_bun" or args != {"item": "sesame", "quantity": 1, "order": ORDER}:
        raise ValueError("Unsupported tool or arguments")
    # The bakery owns its stock and receipt in one transaction.
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT receipt FROM slips WHERE order_id=?", (ORDER,)).fetchone()
        if row:
            return {"receipt": row[0]}
        changed = db.execute("UPDATE tray SET count=count-1 WHERE count>0").rowcount
        if changed != 1:
            raise RuntimeError("Stock changed. Recheck the tray before promising a bun.")
        db.execute("INSERT INTO slips VALUES (?, ?)", (ORDER, "BUN-7"))
    return {"receipt": "BUN-7"}


def checked_answer(proposal, observations):
    """Allow the two supported replies only when the shop supplied their evidence."""
    receipt = observations.get("reserve_bun", {}).get("receipt")
    if receipt and proposal["final"] == f"Reserved one sesame bun. Receipt {receipt}.":
        return proposal["final"]
    if not receipt and observations.get("read_stock", {}).get("count") == 0:
        if proposal["final"] == "The live tray is empty. No bun was reserved.":
            return proposal["final"]
    raise ValueError("The observations do not support this answer.")


def run(db, case, pause=False):
    """The runtime stores observations and resumes the same breakfast order."""
    db.executescript("""
        CREATE TABLE IF NOT EXISTS tray(count INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS slips(order_id TEXT PRIMARY KEY, receipt TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS run_state(id INTEGER PRIMARY KEY, scenario TEXT, observations TEXT);
    """)
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT scenario, observations FROM run_state WHERE id=1").fetchone()
        if row is None:
            db.execute("INSERT INTO tray VALUES (?)", (int(case == "available"),))
            db.execute("INSERT INTO run_state VALUES (1, ?, '{}')", (case,))
            observations = {}
        else:
            if row[0] != case:
                raise ValueError("Use the original case to resume, or use another database.")
            observations = json.loads(row[1])
    print("Goal:", GOAL)
    for _ in range(4):
        proposal = model(observations)
        print("Model:", json.dumps(proposal))
        if "final" in proposal:
            return checked_answer(proposal, observations)
        result = run_tool(db, proposal)
        print("Tool:", result)
        if pause and proposal["tool"] == "reserve_bun":
            return "Paused after the bakery committed. Resume with the same database and case."
        observations[proposal["tool"]] = result
        with db:
            db.execute("UPDATE run_state SET observations=? WHERE id=1", (json.dumps(observations),))
    raise RuntimeError("Run budget exhausted")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--case", choices=["available", "empty"], default="available")
    parser.add_argument("--db", default=":memory:", help="SQLite file for a resumable run")
    parser.add_argument("--pause-after-effect", action="store_true")
    options = parser.parse_args()
    if options.pause_after_effect and options.db == ":memory:":
        parser.error("--pause-after-effect needs a persistent --db file")
    connection = sqlite3.connect(options.db)
    try:
        print(run(connection, options.case, options.pause_after_effect))
    finally:
        connection.close()
