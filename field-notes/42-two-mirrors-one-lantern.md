# Letter 42 · Two mirrors, one lantern

Koko saw a lamp in the reflection before Michi had finished painting it. The paper boat could carry the order, fire the pottery or shelve the attempt. Which dock should it choose? At Mirror Koi Lake the answer depends on the last event the boat has actually received. [Launch the ferry](https://michi-koko-ai.github.io/miko-learning-town/lake.html)

## One order, two event formats

Anthropic Messages exposes an API stream. Pi is a library that can translate model-provider updates into common events for a harness. The two tabs in the journal replay original classroom fixtures for the same pottery case. On the Anthropic tab a content block starts with an index and a tool ID. Its argument fragments come in input_json_delta events. On the Pi tab a toolcall_delta carries a contentIndex and an updated preview. The learner can download either trace and inspect the exact events at the pause. [Anthropic streaming Messages](https://platform.claude.com/docs/en/build-with-claude/streaming) · [Pinned Pi event types and examples](https://github.com/earendil-works/pi/blob/459edb38d6e2f948c1089838099a08376926b8ee/packages/ai/README.md)

## Read the last ripple

A preview that shows “am” can become amber. In this town a finished argument block is another intermediate state. The harness validates the finished input and waits for a successful tool turn before releasing it to the pottery shop. A turn cut short by max_tokens or length releases zero calls under this policy. The three docks let you enact each decision. Pausing the boat costs no model calls and the clock advances only when you paddle. [Anthropic stop reasons](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons) · [Visit the reflection bell](https://michi-koko-ai.github.io/miko-learning-town/lake.html#bells)

## Two tails share a wheelhouse

The sign accepts text. The lamp accepts a color. In the Pi case the tutor starts two calls, alternates their deltas and closes them in reverse order. The harness keeps the buffers at their content indexes. The Anthropic fixture presents two content blocks in sequence. Result routing is a separate step. When Koko asks for the lamp, find the lamp’s original call ID. The Messages result block carries tool_use_id, while a Pi toolResult message carries toolCallId. The source examples show where those objects belong in the surrounding conversation. [Anthropic tool-use documentation](https://platform.claude.com/docs/en/agents-and-tools/tool-use/implement-tool-use) · [Mario Zechner on building Pi](https://mariozechner.at/posts/2025-11-30-pi-coding-agent/) · [Mario Zechner’s talk](https://www.youtube.com/watch?v=RjfbvDXpFls)

## Give the carp one light

On the final crossing, Michi shelves an invalid color, then a cancelled attempt that receives a late shard. A clean retry asks for the lamp. A later echo brings the same festival job with a different provider call ID. Each caller receives a correctly addressed result. Inspect the two return envelopes in the journal and count one applied effect. The classroom ledger holds that receipt in memory and reconstructs it from the saved moves. A production tool needs a durable order identity, an atomic write or reconciliation with the external service, and a deliberate retry policy. [Paddle the Eclipse Torii](https://michi-koko-ai.github.io/miko-learning-town/lake.html#eclipse) · [Replay a ferry ribbon](https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/replay-mirror-lake.cjs)

## Take the trace home

Open the journal’s tool-result drawer to save the selected format. Run `node examples/read-mirror-stream.cjs your-trace.json` to replay it locally. For example, download the first crossing mid-preview and it reports an open attempt with no released calls. Run it again with a successful final-turn download to inspect the validated lamp and its return address. Win all four rooms on the same tide number to collect a bookmark painted for your voyage. [Offline stream reader](https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/read-mirror-stream.cjs)

For a library-level check, install `@earendil-works/pi-ai@1.7.0` in a copy of the repository and run `node examples/pi-mirror-ferry.cjs`. Pi’s own scripted faux provider emits the lamp call. The example validates it, sends a native toolResult message and reads the follow-up reply without a model key. [Run the Pi ferry](https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/pi-mirror-ferry.cjs)
