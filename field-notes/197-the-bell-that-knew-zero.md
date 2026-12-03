# Letter 197 · The bell that knew zero

“Any plum buns left?” asked Hana. Michi rang the brass bell. A slip said zero. Sora rang it next and heard silence. Koko stopped a tiny soot moth from stamping both orders “sold out.” One clerk had a count. The other needed another way to find out. [Serve the six guests at Suzunari Bell Bakery](https://michi-koko-ai.github.io/miko-learning-town/suzunari.html#counter).

## Follow one coupon

The model proposes `readTray(plum)`. The harness checks the name and argument. The function opens the reader, counts the tray and returns a receipt. Zero is a successful observation. A reader outage is evidence that a lookup failed. Stock remains unknown. Suppose the receipt instead rejects `readTray(plums)`: that proposal consumed a coupon, yet the reader ran zero times. Fix the argument before spending another coupon. [Hugging Face’s lesson on observations](https://huggingface.co/learn/agents-course/unit1/observations) · [Anthropic’s article on designing tools and error messages](https://www.anthropic.com/research/writing-tools-for-agents).

## Give the error to someone

A model can repair a call only if another turn receives enough information. In our pinned Pi run, proposing `findTray(plum)` against a register containing only `readTray` produced a tool error for the model. With a second coupon, the clerk could correct the name and find a bun. The pinned OpenAI Agents SDK stopped that unregistered-tool run with ModelBehaviorError. Neither runner entered the missing function.

A different fault changes the comparison. A registered reader threw on its first invocation. OpenAI’s default function-tool error handler passed a message to the scripted model. With another coupon it obtained a fresh count. Configuring the function tool to raise instead sent a UserError to the host. Both configurations answered normally when the reader returned an empty tray. Inspect the cases separately before making a claim about a harness. [Build both counters](https://michi-koko-ai.github.io/miko-learning-town/suzunari.html#workshop) · [OpenAI SDK source](https://github.com/openai/openai-agents-python/tree/a1e3ff23802b4bc707b0fc8ed4b3171edd132bc4) · [Pi’s agent loop](https://github.com/earendil-works/pi/blob/f2585c4c824149ed953f7fcda16b34c9d25fb433/packages/agent/src/agent-loop.ts).

## Try a different job

A travel assistant looks up departures at a station. Write one acceptance check for a working timetable with zero remaining trains, another for a timetable service that times out, and a third for a clerk that sends an unknown station code. Specify what the user hears and whether another lookup is allowed. Apple’s ToolSandbox paper studies cases in which the agent needs information or correct state before it can finish. Google Cloud Tech demonstrates how a function fits into an ADK agent. [ToolSandbox paper](https://machinelearning.apple.com/research/toolsandbox-stateful-conversational-llm-benchmark) · [ADK video, tool calling](https://www.youtube.com/watch?v=bLYbL3d5MwQ&t=376s).

The game uses 19 Pi runs and 20 OpenAI Agents SDK runs with offline model adapters. Each receipt comes from the pinned local runtime. The scripts make the two turn policies explicit and reproduce every recorded case. [Download the workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/suzunari-workshop.zip).
