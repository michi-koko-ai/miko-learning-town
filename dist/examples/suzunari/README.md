# Suzunari Bell Bakery

Thirty-nine offline runs supply the observation slips and branching repairs in the game. Pi agent-core 0.79.3 and OpenAI Agents SDK 0.26.1 execute a read-only stock tool. The model adapter is scripted to make each turn repeatable. The browser replays the resulting records.

## Repeat the experiments

Install Node 22+ and Python 3.12. In a fresh directory, install `npm install @earendil-works/pi-agent-core@0.79.3 @earendil-works/pi-ai@0.79.3`. In a Python virtual environment install `pip install openai-agents==0.26.1`.

```sh
node pi-counter.mjs . > pi.jsonl
python openai_counter.py > openai.jsonl
python compare.py pi.jsonl openai.jsonl
```

Pass the directory containing the installed node_modules as the argument to pi-counter.mjs if you installed the packages elsewhere. Neither adapter sends a model request. The SDK’s remote tracing is disabled. Compare checks all 39 records against the game bundle. The source programs print one JSON object per run.

## Read a receipt

Each call consumes one of the clerk’s allowed proposals. An invocation counts only an entry into the reader function. An unregistered tool or invalid argument can therefore consume a call with zero invocations. An unplugged reader throws on its first invocation. Because the fixture is a read, a later valid read can safely inspect it again. An empty tray returns a successful stock count of zero.

Pi records the native tool result’s isError flag. In the OpenAI experiment the clerk parses returned text as a stock receipt or records it as an error message. An exception escaping the runner is recorded separately in stopped. On that path the clerk receives no further turn. The two systems’ error labels have different origins.

In the Pi fixture the broker presents tool errors to the scripted clerk. It can propose four different repairs when it has another call left. The OpenAI fixture compares its default error handler with failure_error_function=None. The default can return an argument or execution failure to the clerk. Calling an unregistered tool stops this pinned SDK run in either mode.

[Pi agent loop](https://github.com/earendil-works/pi/blob/f2585c4c824149ed953f7fcda16b34c9d25fb433/packages/agent/src/agent-loop.ts) · [OpenAI Agents SDK](https://github.com/openai/openai-agents-python/tree/a1e3ff23802b4bc707b0fc8ed4b3171edd132bc4) · [Hugging Face lesson on observations](https://huggingface.co/learn/agents-course/unit1/observations).
