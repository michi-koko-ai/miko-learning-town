# Ensoku Picnic Pass

Install Python 3.12 and run the following in this directory.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install ortools==9.14.6206
.venv/bin/python picnic_oracle.py reproduced.json
```

Compare each row of reproduced.json with solver.json by budget, deadline and depth. The best score, number of feasible options and number of top-scoring options should agree. When multiple tickets tie, any witness with the optimal score and costs within both limits is correct. The saved observations used OR-Tools 9.14.6206, one search worker, CPython 3.12 and an ARM Mac.

menu.json contains the three ordered menus. The solver chooses exactly one option from each group. Cost cannot exceed the guest’s budget. Time cannot exceed the deadline. Among feasible tickets it maximizes the sum of the guest’s heart scores. These scores are authored preferences. The train prices and durations are fictional.

At depth one, only the first option of each group is returned. At depth three, all 27 combinations are available. An infeasible result for a truncated menu can coexist with a feasible result for the complete menu. The planner raises an error on incomplete solver status. Exhaustive search checks the result before saving it. planner.mjs contains the browser’s separate, dependency-free menu tool and reference search.

Run `node run_clerk.mjs 1 first` to propose the first feasible ticket from a partial observation. Change to `node run_clerk.mjs 3 favorite` and inspect the harness rejection. Finally, run `node run_clerk.mjs 3 rank` to filter the complete menu and compare feasible tickets. The browser and command-line workshop call the same deterministic clerk. Each guest receives a fresh case.

Try six coins and eight bells, then move the bell to five and finally four. Compare the local train, plum picnic and observatory with the express, plum picnic and garden.

[TravelPlanner](https://proceedings.mlr.press/v235/xie24j.html) · [Flex-TravelPlanner](https://arxiv.org/abs/2506.04649) · [COMPASS](https://arxiv.org/abs/2510.07043) · [Google CP-SAT](https://developers.google.com/optimization/cp/cp_solver).
