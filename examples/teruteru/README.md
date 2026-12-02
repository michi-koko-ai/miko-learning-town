# Teru Teru Promise Porch workshop

Hana asks for one notice when her parcel reaches her current locker. Build the rule on the bridge, earn both seals and download your book. Run `node check-gate.mjs hana-rain-bell.json` in this folder to replay the notifications and check which tickets you marked. Requires Node.js 20 or later. The simulation processes one event at a time. Its receipt store is local to each shift.

## Reproduce the nine ribbon runs

Use Python 3.12 in a virtual environment. Install `langgraph==1.2.24` and `langgraph-checkpoint-sqlite==3.1.3`. Run `python ribbon_graph.py > my-ribbons.json` and compare the result with `ribbon-runs.json`. Each visit opens a new process. The graph checks a pending instruction and a separate SQLite handoff ledger.

## Replay the research week

Clone the [authors’ PM-Bench repository](https://github.com/genglinliu/PMBench) and check out `e1093c470c8981daf522d4ef047a7c3a71e077d7`. Run `python score_week.py /path/to/PMBench > my-week.json`. Compare with `week.json`. The runner uses the authors’ scorer and released actions for eight models in eight configurations. Sixteen runs use recorded proposals for vote ablations. No API key is needed.
