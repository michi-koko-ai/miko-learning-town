"""Solve or replay an Onigiri Lunch Line PDDL order with pyperplan==2.1.
python onigiri.py onigiri-domain.pddl lunch-order.pddl --trip onigiri-trip.json
"""
import argparse
import json
from pathlib import Path

from pyperplan.grounding import ground
from pyperplan.pddl.parser import Parser
from pyperplan.search.breadth_first_search import breadth_first_search
from pyperplan.task import Operator, Task


def read_task(domain, problem, relaxed=False):
    parser = Parser(str(domain), str(problem))
    parsed = parser.parse_problem(parser.parse_domain())
    task = ground(parsed, remove_irrelevant_operators=False)
    if relaxed:
        operators = [Operator(op.name, op.preconditions, op.add_effects, set())
                     for op in task.operators]
        return Task(task.name, task.facts, task.initial_state, task.goals, operators)
    return task


def replay(task, moves):
    by_name = {op.name[1:-1]: op for op in task.operators}
    state = task.initial_state
    frames = []
    for move in moves:
        op = by_name.get(move)
        if op is None:
            raise ValueError("Unknown action for this domain and order: " + str(move))
        missing = op.preconditions - state
        after = op.apply(state) if not missing else state
        def plain(facts):
            return sorted(fact[1:-1] for fact in facts)
        frames.append(dict(action=move, ok=not missing, missing=plain(missing),
                           facts=plain(after), added=plain(after - state),
                           removed=plain(state - after)))
        state = after
        if missing:
            break
    return dict(frames=frames, delivered=task.goal_reached(state))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("domain", type=Path)
    cli.add_argument("problem", type=Path)
    cli.add_argument("--trip", type=Path, help="Replay the actions in a downloaded trip receipt")
    cli.add_argument("--relaxed", action="store_true", help="Keep facts that an action would remove")
    args = cli.parse_args()
    task = read_task(args.domain, args.problem, args.relaxed)
    solution = breadth_first_search(task)
    if solution is None:
        print(json.dumps({"solvable": False}))
    else:
        shortest = [op.name[1:-1] for op in solution]
        moves = shortest
        if args.trip:
            record = json.loads(args.trip.read_text())
            if record.get("format") != "onigiri-1" or not isinstance(record.get("actions"), list):
                cli.error("Expected an Onigiri Lunch Line trip receipt")
            moves = record["actions"]
        print(json.dumps(dict(shortest=shortest, **replay(task, moves)), indent=2))
