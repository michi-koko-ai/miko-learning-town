# Maneki Yatai native lab

Koko's tray holds two pieces. A scripted model requests three. Read the kitchen ledger and the tool observation that the runner actually returned to the model. The two can disagree when a callback changes the receipt after serving.

## Reproduce the runs

Install the two pinned JavaScript packages with `npm install` using a Node release supported by Pi 0.79.3. Run `node pi.mjs > pi.json`.

In a Python 3.12 virtual environment, install `openai-agents==0.26.1`. Run `python agents_counter.py > openai.json`. Both scripts use a scripted local model, an in-memory tool and one isolated tray per experiment. No model key is needed. The Pi script creates and removes its own temporary stall directory.

Run `python check.py pi.json openai.json` to check the observed effects and receipts. In each file, inspect `counter.paper-3` and `counter.gate-3`. Both model replies hold the order. Compare their ledger arrays. Under `fold` in Pi's file, compare two basket tickets with opposite handler orders. Each basket contains two pieces.

In `rush`, two independent agent runs share one three-place tray. A barrier makes both pass the early check before either can change the ledger. Under `reserve`, the tool checks and appends in one uninterrupted turn of this process's event loop. Either guest can finish first. Compare totals and individual replies. A service with multiple processes needs a shared atomic operation, such as a conditional database update, for its reservation.

The game ships the original capture as `recorded-runs.json`. The browser's final scheduling board lets you choose a different interleaving yourself.
