# Hoshizora Lantern Railway workshop

Run `node check-track.mjs` with Node.js 20 or later to drive three journeys, check direct controls and intercept a stale move. Run `node check-books.mjs trials` to execute all twelve route trials. Each strategy sees the same four combinations of a private destination and a junction announcement.

After earning the railway book and the invitation book, replay both with `node check-books.mjs hoshizora-tickets.json hana-invitations.json`. The calendar desk updates one existing event in a local simulation.

## Reopen a waiting agent

Use Python 3.12 in a virtual environment with `langgraph==1.2.24` and `langgraph-checkpoint-sqlite==3.1.3`. Run `python signal_box.py > my-signals.json` and compare it with `signal-runs.json`. A separate process pauses and resumes each of ten graph runs. An approval and a persisted thread are enough to resume work. Dispatch still needs to check the operator and the particular action the guest approved. [LangGraph interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts).
