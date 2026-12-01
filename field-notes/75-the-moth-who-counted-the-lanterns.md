# The moth who counted the lanterns

“Three lights for three friends,” said the moth at the bridge. Six lanterns glowed above the Plum stall. Michi reached for one, but Koko spotted the tiny cords. Those belonged to the shop. The cats needed a different kind of evidence. [Play Hozuki Lantern Cavern](https://michi-koko-ai.github.io/miko-learning-town/hozuki.html#cavern).

## Ask a question a tool can answer

A tool is a callable function. The cavern’s model could propose a stock check. Its harness needs to find the right tool and send the arguments. In the Python lab, a real MCP client lists two tools. One describes a lantern’s shape and color. The other reads the stock ledger. A good description lets the caller choose between them before opening a single shelf. [Hugging Face MCP course](https://huggingface.co/learn/mcp-course/en/unit1/sdk) · [Anthropic on writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents).

## Stamp the call and read the result

The stock tool requires a stall and a watch. Sending `shop` in place of `stall` leaves a required argument missing. Sending `anytime` asks for a watch outside the accepted pair. The server reports a tool error in each case. A valid call for Plum at dusk returns two lights ready to borrow, six on display and a matching stall and watch. The lab checks the structured result against the advertised output schema and reads the accompanying JSON text. [MCP tools specification](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) · [Native tool and client](https://michi-koko-ai.github.io/miko-learning-town/examples/hozuki_tools.py).

## Change one detail on the ticket

The Reed stall has three borrowable lights at dusk. Two travelers arrive later, at moonrise. Its new slip shows one available. Both slips have valid field types. The earlier one answers a different question. At Moon stall, a successful call returns zero ready and three on display. Koko can report the shortage immediately. This is the same distinction a pickup assistant needs when it checks the right store, time and available quantity. A stock lookup makes no reservation. [Inspect the measured calls](https://michi-koko-ai.github.io/miko-learning-town/hozuki-runs.json).

## Put the tool back into the agent

The moth’s question supplies a goal. A model proposes a lookup, the harness sends the call, and the keeper supplies an observation. The agent can now decide whether to cross, ask for another record or wait. The browser lets the learner make that decision while replaying a local Python client and server. The ReAct paper explores model-generated actions informed by environmental observations. MCP defines how a client can discover and invoke a tool. [ReAct paper](https://arxiv.org/abs/2210.03629) · [Hugging Face agent loop lesson](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [Conversation with MCP co-creator David Soria Parra](https://www.youtube.com/watch?v=CQywdSdi5iA).
