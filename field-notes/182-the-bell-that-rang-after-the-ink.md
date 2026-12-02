# The bell that rang after the ink

Koko rings the stop bell for her plum greeting. Michi’s agent says the turn was interrupted. There’s ink on Michi’s paw. Is there a card? Open the drawer for order P17. On the late-bell shift it contains **INK-P17**. The card existed before the tool tried to send its reply. [Enter Surimono Print House](https://michi-koko-ai.github.io/miko-learning-town/surimono.html#press).

## Build the simplest print agent

Give the agent a goal, a proposal, a controlled way to act and an ending. Our model proposes printing P17. The harness validates the order and passes a stop signal to its tool. The tool checks the signal, makes the impression, and returns the receipt. The runtime tracks that particular turn and saves its outcome. In the workshop a scripted model and a real Pi agent execute this small loop without a hosted model call. [Read the original Pi agent source used in the experiment](https://github.com/earendil-works/pi/tree/6f29450e1339b37582796775749de3957936cd8d/packages/agent).

## Move the bell one step

1. Ring before the ink and let a cooperative tool check. It returns an error and the terminal tray is empty.
2. Ring at the same instant on the turtle’s original press. Its first check comes after printing. The tool returns an error again, but the tray contains one card.
3. Fit a check before applying the ink. Replay the same early bell on a fresh order. The sheet stays blank. If the bell instead arrives after the impression, one card still exists.

A stop signal communicates an instruction. For an operation that cooperates, the time and location of its checks determine where it can finish. In a general distributed system, checking a signal and committing an external operation may also race. Our toy makes applying one impression an indivisible local step. [WHATWG’s AbortSignal definition](https://dom.spec.whatwg.org/#interface-abortsignal) · [gRPC’s guide to application cancellation](https://grpc.io/docs/guides/cancellation/).

## Keep three different records

The client requested a stop. The tool returned an error. The print ledger contains INK-P17. All three can be true. In our 12 native runs we changed when the stop was sent, whether the tool checked before printing, and whether it checked before returning the receipt. The local model respects the abort signal on its next turn. Both completed print count and turn status are available in the download. [Inspect the original 12 runs](https://michi-koko-ai.github.io/miko-learning-town/examples/surimono-pi.json).

Pi’s AgentSession can abort the underlying agent and wait for it to become idle. Codex app-server accepts a thread ID and turn ID for a turn interruption. Its turn completion event reports the turn status. The Claude Agent SDK exposes a query interrupt method and a configurable abort controller. These controls apply at different interfaces. The caller can still need separate business evidence to tell a guest whether a particular order was fulfilled. The Pi exercise executes locally. The Codex and Claude comparisons describe their published interfaces. [Codex app-server](https://developers.openai.com/codex/app-server) · [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/typescript).

## Identify the order before reporting the outcome

Night desk has two orders from Koko. An empty P17 drawer while its tool is still active means “pending.” A receipt for P18 proves a different card was printed. When the drawer is unreachable, the answer stays “unknown.” The clerk can confirm an empty order when the authoritative ledger is available, the ID matches and the tool can no longer make an impression. The game assumes one source of truth and immediate visibility of committed cards. With replication, a stale empty read needs additional evidence.

This exercise transfers to a seat reservation whose reply went missing. A lookup by reservation ID can establish whether the original operation took effect. A separately authorized retry may also need an idempotency key to prevent duplicates. MIT’s lab gives students a service where a lost reply makes an operation’s result uncertain. Herlihy and Wing give a precise account of when a concurrent operation appears to take effect. [MIT key/value service lab](https://pdos.csail.mit.edu/6.824/labs/lab-kvsrv1.html) · [MIT’s recorded RPC and Threads lecture](https://www.youtube.com/watch?v=gA4YXUJX7t8) · [Herlihy and Wing’s paper](https://www.cs.cmu.edu/~wing/publications/HerlihyWing90.pdf).

## Try an independent ledger

The included Python program opens one temporary SQLite ledger with two connections. The writer inserts a card. The other connection initially sees zero cards, then sees one after commit. A simulated interrupted reply and a subsequent rollback leave the committed row in place. The program also reproduces the seven service reports with actual SQL lookups. In the protocol reading, follow an MCP cancellation message and a response travelling in opposite directions. Where would your harness map that protocol request back to the business order P17? [SQLite program](https://michi-koko-ai.github.io/miko-learning-town/examples/surimono_press.py) · [MCP cancellation specification](https://modelcontextprotocol.io/specification/2025-06-18/basic/utilities/cancellation).
