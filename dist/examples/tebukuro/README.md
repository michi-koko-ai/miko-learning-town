# Tebukuro Mitten Station

Two guests use identical words. Both models propose the mittens compartment. Their local tags point to different shelves. The OpenAI experiment separates request bodies from local tool context. The Pi experiment runs two clerks and varies exactly when each guest arrives and gets served.

## Repeat the OpenAI Agents SDK run

Use Python 3.12 or later and an isolated environment with `openai-agents==0.26.1`, `openai==3.61.0` and `httpx==0.29.0`. The SDK uses a fixed-response in-memory HTTP transport. The function tool actually runs. Four runs cover two guests and two instruction styles. The recorder asserts that the two plain first request bodies are identical and that the local shelf identifiers never enter either request.

```sh
python record.py requests.json
```

The toolmaker’s bench also exercises four generated function-tool schemas on two orders for Yuki. It calls the real tool invocation adapter with fixed arguments. The caller knows the requested item and a public platform label. The assigned shelf is available on the app’s tag.

```sh
python record-bench.py bench.json
```

## Repeat the Pi run

Use Node 22 or later. These package versions match the observed agent and provider.

```sh
npm install @earendil-works/pi-agent-core@0.79.3 @earendil-works/pi-ai@0.79.3
node record-pi.mjs . pi.json
```

Pi uses its real OpenAI-compatible chat-completions provider with a loopback HTTP fixture. Each first provider request waits for the next scheduled drawer read. The fixture returns a tool call, the real local tool executes, and the second request sends the result back. The local event also retains the guest and shelf in its details. Both experiments run without external accounts or model keys.

Read `K` as “Koko checks in,” `k` as “serve Koko,” and likewise for Michi. We ran all six legal four-event interleavings with a shared last-guest board and with independent per-order tags. Both completed correctly in the two serial schedules. The shared board misdelivered one order in each overlapping schedule. This is an exhaustive count for these two simulated orders and four events. It does not estimate live traffic.

[OpenAI context guide](https://openai.github.io/openai-agents-python/context/) · [Pi agent core](https://github.com/earendil-works/pi/tree/main/packages/agent) · [Hugging Face tools lesson](https://huggingface.co/learn/agents-course/en/unit1/tools) · [Anthropic tool design](https://www.anthropic.com/research/writing-tools-for-agents).
