"""Solve every authored ticket with OR-Tools and verify it by exhaustive search."""

import json
import sys
from itertools import product
from pathlib import Path

import ortools
from ortools.sat.python import cp_model


def solve(groups, budget, deadline):
    model = cp_model.CpModel()
    terms = []
    for group in groups:
        row = [
            (model.new_bool_var(option["name"]), option, index)
            for index, option in enumerate(group)
        ]
        model.add_exactly_one(variable for variable, _, _ in row)
        terms.extend(row)
    for key, ceiling in (("coins", budget), ("bells", deadline)):
        model.add(sum(var * option[key] for var, option, _ in terms) <= ceiling)
    model.maximize(sum(var * option["hearts"] for var, option, _ in terms))
    solver = cp_model.CpSolver()
    solver.parameters.num_search_workers = 1
    result = solver.solve(model)
    if result == cp_model.INFEASIBLE:
        return None, None
    if result != cp_model.OPTIMAL:
        raise RuntimeError(solver.status_name(result))
    return round(solver.objective_value), [
        index for var, _, index in terms if solver.value(var)
    ]


def enumerate_plans(groups, budget, deadline):
    feasible = {}
    for indices in product(*(range(len(group)) for group in groups)):
        plan = [group[index] for group, index in zip(groups, indices)]
        if (
            sum(o["coins"] for o in plan) <= budget
            and sum(o["bells"] for o in plan) <= deadline
        ):
            feasible[indices] = sum(o["hearts"] for o in plan)
    return feasible


def generate():
    menu = json.loads(Path(__file__).with_name("menu.json").read_text())
    tickets = []
    for budget, deadline, depth in product(range(2, 11), range(3, 10), range(1, 4)):
        groups = [group[:depth] for group in menu]
        best, witness = solve(groups, budget, deadline)
        feasible = enumerate_plans(groups, budget, deadline)
        assert best == max(feasible.values(), default=None)
        if witness is not None:
            assert feasible[tuple(witness)] == best
        tickets.append(
            dict(
                budget=budget,
                deadline=deadline,
                depth=depth,
                best=best,
                witness=witness,
                feasible=len(feasible),
                ties=sum(value == best for value in feasible.values()),
            )
        )
    return {"solver": "OR-Tools " + ortools.__version__, "tickets": tickets}


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python picnic_oracle.py reproduced.json")
    Path(sys.argv[1]).write_text(json.dumps(generate(), separators=(",", ":")) + "\n")
