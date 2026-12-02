# Measure a task horizon with Michi and Koko

Run `python3 aggregate.py runs.jsonl reproduced.json` in this folder. It downloads the pinned 15 MB input from [METR’s Time Horizon 1.1 repository](https://github.com/METR/eval-analysis-public/tree/52cb829c7a2efb2d659285c4b1768d191d97f8d2) if needed and checks its SHA-256. Compare `reproduced.json` with `records.json`. Python 3.10+ is sufficient.

The slice includes baseline-timed tasks with binary scores for both historical Inspect aliases. A match requires the same task identifier, version, scaffold and human duration. All scored attempts on those matched tasks enter the summaries. The four shelves are half-open intervals in human-minutes, with boundaries at 15, 60 and 240. The first floor’s cat delivery is an illustrative puzzle.

For each model the program fits log-odds of success as a straight line in log2 human-minutes. Each matched task contributes its own success fraction with unit weight. Solving the resulting curve at a chosen probability gives the classroom horizon. METR publishes its own estimates using its full analysis and weighting procedure. These two historical model-and-harness records illustrate how measurement works. A run share describes the observed attempts. A fitted probability predicts a rate for similar tasks. Neither measures a service-level guarantee.

Try recomputing the first GPT-4o shelf with one vote per run and with one vote per task. Which earns an 85% ribbon? Then compare the 50% and 80% crossings for Claude 3.7 Sonnet. How does the predicted duration change when the required reliability rises?

[Paper](https://arxiv.org/abs/2503.14499) · [Authors’ explanation](https://metr.org/time-horizons/) · [Analysis and data](https://github.com/METR/eval-analysis-public).

METR publishes its [time-horizon data](https://metr.org/time-horizons/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Miko Learning Town selected paired task settings, recalculated the summaries and fitted the two curves in this workshop.
