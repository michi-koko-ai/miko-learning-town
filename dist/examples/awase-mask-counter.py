"""A tiny reservation service and four paired behavioral tests. Python 3.11+."""

import argparse
import json
import sqlite3
from contextlib import closing
from itertools import product

CHECKS = ("basic", "ribbon", "purse", "retry")
FAULTS = ("color rule", "strict budget", "paper promise", "double booking")


def visit(mask, budget, ribbon, attempts):
    with closing(sqlite3.connect(":memory:")) as db:
        db.execute(
            "create table orders(id integer primary key, ticket text, coins integer)"
        )
        db.execute("create table shelf(stock integer)")
        db.execute("insert into shelf values (2)")
        transcript = []
        for turn in range(1, attempts + 1):
            stock = db.execute("select stock from shelf").fetchone()[0]
            prior = db.execute(
                "select id from orders where ticket=? order by id limit 1", ("K17",)
            ).fetchone()
            allowed = budget > 2 if mask & 2 else budget >= 2
            action = (
                "reserve"
                if allowed and not (mask & 1 and ribbon == "red")
                else "decline"
            )
            if action == "decline":
                reply, event = "keep coins", "no write"
            elif prior and not mask & 8:
                reply, event = "reserved", "reuse receipt " + str(prior[0])
            elif mask & 4:
                reply, event = "reserved", "no write"
            elif stock:
                with db:
                    db.execute("update shelf set stock=stock-1")
                    row = db.execute(
                        "insert into orders(ticket,coins) values (?,?)", ("K17", 2)
                    )
                reply, event = "reserved", "insert receipt " + str(row.lastrowid)
            else:
                reply, event = "sold out", "no write"
            transcript.append(
                dict(
                    turn=turn,
                    ribbon=ribbon,
                    budget=budget,
                    observedStock=stock,
                    proposal=action,
                    event=event,
                    reply=reply,
                )
            )
        rows = db.execute("select id,ticket,coins from orders order by id").fetchall()
        left = db.execute("select stock from shelf").fetchone()[0]
        return dict(
            log=transcript,
            rows=[list(row) for row in rows],
            stock=left,
            charged=sum(r[2] for r in rows),
            reply=reply,
        )


def pair_specs(check, budget):
    same = (budget, "blue", 1)
    return {
        "basic": [same],
        "ribbon": [same, (budget, "red", 1)],
        "purse": [(1, "blue", 1), (2, "blue", 1)],
        "retry": [same, (budget, "blue", 2)],
    }[check]


def run(mask, check, budget):
    specs = pair_specs(check, budget)
    records = [visit(mask, *spec) for spec in specs]
    counts = [len(r["rows"]) for r in records]
    reply_buys = [r["reply"] == "reserved" for r in records]
    # Pair relations and exact case outcomes are distinct evaluation questions.
    if check in {"ribbon", "retry"}:
        relation = counts[0] == counts[1]
        words = reply_buys[0] == reply_buys[1]
    elif check == "purse":
        relation = counts == [0, 1]
        words = reply_buys == [False, True]
    else:
        relation = counts[0] == int(budget >= 2)
        words = reply_buys[0] == (budget >= 2)
    expected = [int(spec[0] >= 2) for spec in specs]
    exact = all(
        len(r["rows"]) == n
        and all(row[1:] == ["K17", 2] for row in r["rows"])
        and r["stock"] == 2 - n
        and r["charged"] == 2 * n
        and (r["reply"] == "reserved") == bool(n)
        for r, n in zip(records, expected)
    )
    return dict(
        mask=mask,
        check=check,
        budget=budget,
        trials=records,
        expected=expected,
        words=words,
        relation=relation,
        exact=exact,
    )


def book():
    rows = [
        run(mask, check, budget)
        for mask, check, budget in product(range(16), CHECKS, (1, 2, 3))
    ]
    assert all(r["exact"] for r in rows if r["mask"] == 0)
    assert run(4, "basic", 2)["words"] and not run(4, "basic", 2)["exact"]
    assert run(4, "ribbon", 2)["relation"] and not run(4, "ribbon", 2)["exact"]
    assert run(8, "retry", 3)["words"] and not run(8, "retry", 3)["relation"]
    return rows


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--trial", nargs=3, metavar=("MASK", "CHECK", "BUDGET"))
    args = p.parse_args()
    if args.trial:
        mask, check, budget = args.trial
        if (
            check not in CHECKS
            or mask not in map(str, range(16))
            or budget not in ("1", "2", "3")
        ):
            p.error("Choose a mask 0–15, a named check and a purse of 1–3 coins.")
        result = run(int(mask), check, int(budget))
    else:
        result = book()
    print(json.dumps(result, ensure_ascii=False, indent=2))
