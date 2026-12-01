# Letter 35 · The quilt that booked ten guests

Michi hangs a green morning ticket on the onsen loom. Koko hangs a green evening ticket beside it. Eight towels dry on the fence. Before you pull the shuttle, count the guests you expect when both changes arrive together. [Play Patchwork Onsen](https://michi-koko-ai.github.io/miko-learning-town/onsen.html)

## Two little workshops

Start with two morning guests and two evening guests. Michi works on a branch named michi in a linked worktree. She stages three additional morning guests. Koko has a different checkout, index and HEAD. After Michi commits, Koko can inspect the object by ID while her own file still shows two morning guests. Ordinary branch refs and objects live in the common repository. A port or a database belongs to the surrounding environment and needs its own allocation. [Git worktree manual](https://git-scm.com/docs/git-worktree)

Codex documents worktrees for parallel tasks. Claude Code also describes running separate sessions in their own worktrees. For Pi’s SDK, the embedding application supplies a working directory when constructing a session. A host can create worktrees first and hand each session its own directory. That last arrangement is an implementation example. [Codex worktrees](https://learn.chatgpt.com/docs/environments/git-worktrees) · [Claude Code practices](https://code.claude.com/docs/en/best-practices) · [Pinned Pi SDK guide](https://github.com/earendil-works/pi/blob/cb4589849c018d39d096ebe8b1ccf61a90579f7c/packages/coding-agent/docs/sdk.md)

## Pull the shuttle

Michi’s 5 + 2 guests fit. Koko’s 2 + 5 fit. Their branches change different files, so Git combines the changes cleanly. The joined ledger says 5 + 5. The Fox party agrees to move two people to tomorrow. Verify both promises after the repair. Eight guests have towels today, and all ten bookings still exist. [Git merge manual](https://git-scm.com/docs/git-merge)

When both cats change the same opening-time line, Git can leave conflict stages in the index. For an ordinary two-tip merge these show the ancestor, current side and incoming side. Swapping the current and incoming branches swaps the two side entries. The host’s approved opening time still decides the outcome. [Git checkout manual](https://git-scm.com/docs/git-checkout)

## Ring the inspector’s bell

A coding agent can use its own tools to inspect and edit a workspace. An evaluator can run the submitted patch against independently maintained checks. SWE-agent studies agent-computer interface design. SWE-bench evaluates repository changes for software issues. In the bathhouse, one check asks whether an exact-fit booking now succeeds. Another checks that overbooking still fails. The bathhouse cases are small original teaching fixtures. [SWE-agent paper](https://arxiv.org/abs/2405.15793) · [SWE-bench paper](https://arxiv.org/abs/2310.06770) · [Official evaluation harness](https://www.swebench.com/SWE-bench/api/harness/) · [Project lecture](https://www.youtube.com/watch?v=d9gcXpiiDao)

## Take the quilt home

The game’s snapshot IDs come from a repeatable local Git exercise. Rebuild three repositories, each with two linked agent worktrees, a clean integration and a separate verifier checkout, using the companion script. In the mountain duel, the town requires a passing clean run and a review for the exact commit. A second commit with the same tree still needs fresh receipts under that particular policy. When your two agents both return green reports, which commit will your team actually ship? [Reproduce the Git fixtures](https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/patchwork_worktrees.py) · [OpenAI harness engineering](https://openai.com/index/harness-engineering/)
