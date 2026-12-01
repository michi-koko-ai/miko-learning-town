# Letter 65 · The moth that weighed a receipt

Koko could carry a number across the bridge in her pocket. The ink moth wanted to know which stalls it came from. Michi unrolled four ledgers, each holding 24 slips for different fan designs. Which of those slips does the agent’s model actually need to read? [Play Tengu Ledger Dungeon](https://michi-koko-ai.github.io/miko-learning-town/tengu.html#gate)

## The tanuki’s drawers

The clerk first asks for a map. Once the four stall names arrive, each ledger read can run independently. One-at-a-time dispatch takes six scripted model decisions, including the final answer. Asking for all four together takes three. Both routes make five tool calls and deliver 10,068 bytes of tool results to the clerk. Parallel dispatch changes how many decisions sit between the reads. [Hugging Face course on agents that use code](https://huggingface.co/learn/agents-course/en/unit2/smolagents/code_agents)

## The ink bridge

A different harness lets the model propose a program. Our local worker executes an authored JavaScript recipe. It requests the same map and ledgers, filters for fox fans, and groups the matching slips. Plum has 17, Willow 15, Moon 18 and Shell 16. The resulting 542-byte report carries all 32 matching slip IDs. A 45-byte report carries the total of 66 and no supporting slips. The keeper rejects that version. These measurements count UTF-8 JSON result payloads on the fixture. They exclude program source, repeated context, network framing, model billing and latency. [CodeAct paper](https://proceedings.mlr.press/v235/wang24h.html) · [Cloudflare engineering article](https://blog.cloudflare.com/code-mode/)

## The crow tengu’s missing stall

The last floor asks about cat fans on a different night. Moon’s shelf fails once. A partial report gives 75 and names the missing stall. Repeating all four ledger reads recovers the data in nine total calls. Repeating only Moon recovers its 21 fans and reaches 96 in six calls. Mistaking the partial subtotal for a complete result would lose the biggest part of the lesson. Open a tool reply in the message viewer and follow its call ID to see where it went. [Runnable Node and SQLite lab](https://michi-koko-ai.github.io/miko-learning-town/examples/tengu-kit.zip)

## Try the same design elsewhere

OpenAI documents JavaScript programs with child function calls and a parent program output. Anthropic documents Python code execution that can await eligible client tools and print a reduced result. Cloudflare describes exposing MCP tools through an isolate’s JavaScript interface backed by RPC. In the dungeon, both the browser and Node launch real workers against local read-only tools. The clerk follows a scripted policy. The vendor interfaces are research references for building a hosted agent. [OpenAI programmatic tool calling](https://developers.openai.com/api/docs/guides/tools-programmatic-tool-calling) · [Anthropic programmatic tool calling](https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling) · [Sunil Pai’s Code Mode talk](https://www.youtube.com/watch?v=8txf05vVVl4) · [Kenton Varda’s original Code Mode announcement](https://x.com/KentonVarda/status/1971564015282421909)
