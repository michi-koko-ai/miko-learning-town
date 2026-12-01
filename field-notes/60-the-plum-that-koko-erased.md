# Letter 60 · The plum that Koko erased

Koko’s helper offers her a plum. She points at her archive slip. Revision one says plum. Revision two is an erasure. Her current preference should be empty. Michi takes both pages into the Moonseal Memory Vault. [Play the expert dungeon](https://michi-koko-ai.github.io/miko-learning-town/moonvault.html#door)

## Incident report

The first candidate, e3e3ccf85b, passed both Paper Gate tests. On the erased-plum case it returned plum where the test expected null. The patch discarded erased pages before selecting the latest event. It also used arrival order, so a delayed older page could supersede a newer preference. These were two distinct failures on one revision. [Recorded native receipts](https://michi-koko-ai.github.io/miko-learning-town/examples/moonseal-native.json)

## What changed

Keeping erased pages fixed the deletion case. Candidate 10ec02b01e still returned the old value for the late cart. The accepted reader scopes the shelf to the guest and topic, orders by revision and event sequence, and reads the selected page’s value. A null on that page represents a deletion. A newer explicit preference can restore a value later. The dungeon’s scripted helper uses a failing observation to propose one edit. The learner can inspect or apply that edit and run the evaluator again. [SWE-agent paper on interfaces for code inspection, editing and testing](https://arxiv.org/abs/2405.15793) · [Agentless paper on localization, repair and validation](https://arxiv.org/abs/2407.01489)

## What the dragon accepted

Commit 0069e6b3bf passed two ordinary tests, five diagnosis tests and five separate acceptance cases. Its three recorded Node processes took 147.553 ms of combined wall time in the original local run. The lab made no model API calls. The twelve candidates each occupied a separate detached Git worktree. Running the lab again reproduces Git identities and outcomes and measures timing anew. The cases and repairs are town fixtures. SWE-bench uses its own issue instances, tests and evaluation environment. [Git worktree documentation](https://git-scm.com/docs/git-worktree) · [SWE-bench evaluation guide](https://www.swebench.com/SWE-bench/guides/evaluation/)

## Take your evidence home

In the browser each test launches a fresh worker. The harness checks the source digest, the Git blob, tree and commit, and the test-suite digest. The crown requires three passing receipts for the selected commit and an explanation of a counterexample. Export your patch and investigation to keep the exact failing input, observed answer, accepted revision and cost together. [Download the runnable native lab](https://michi-koko-ai.github.io/miko-learning-town/examples/moonseal_lab.py) · [Expert curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#tier/3)
