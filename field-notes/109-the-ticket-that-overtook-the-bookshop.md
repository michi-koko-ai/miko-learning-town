# The ticket that overtook the bookshop

Michi and Koko both ask an agent for their pickup desk. The model suggests a lookup and the harness calls a tool for each guest. Michi asks first. Her bookshop is still opening when the ferry clerk sends Koko’s answer. Hand the first envelope to the first cat in line and both cats end up at the wrong desk. [Work the bamboo tubes](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/pipepost.html%23counter).

## Connect the tool

The Model Context Protocol gives a harness and a tool server a shared way to describe and exchange messages. Our harness launches the local server as a child process. Standard input carries the messages into that server. Standard output carries messages back. The keeper can write an ordinary diagnostic on standard error. In the lab the keeper logs three successful lookups there. A server may also send a structured protocol notification over standard output. [MCP transport specification for the version used in the lab](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) · [Hugging Face course on the communication protocol](https://huggingface.co/learn/mcp-course/unit1/communication-protocol).

1. The client asks to initialize. The server and client agree to version 2025-11-25. The client sends its initialized notification, which needs no reply.
2. The client lists tools. The server advertises the lookup and the bookshop shutter.
3. The harness sends a lookup for Yuki. Reply 3 includes a cat character, Willow Bridge and a second printed line asking her to meet at four.
4. The harness launches ticket 40 for Michi and ticket 41 for Koko. Koko’s reply carries 41 and the word Ferry. A third call opens the shutter, allowing Michi to receive Bookshop.

## Repair a single character

The character 猫 is three bytes in UTF-8. A read can finish after the first byte, E7. The next read supplies 8C and AB. The reader can keep the bytes together until the record’s line feed and then decode the complete envelope. Inside the JSON string, backslash followed by n encodes the printed line break before “Meet at four.” A physical line feed after the closing brace marks the end of the wire record. The playable reader lets you try opening the envelope at each boundary. [Download the captured reply](https://michi-koko-ai.github.io/miko-learning-town/examples/pipepost-wire.json).

## Win the shutter race

Keep a pending table with two entries. Reply 41 wakes Koko’s waiting turn and removes that entry. Reply 40 later wakes Michi’s turn. The shutter control has its own ID, 42. The lab checks where each reply went and only assumes the one ordering that the shutter actually forces. An error reply also carries its request’s ID. In the fox shift, a service notice with no ID goes to the notice board while both guests keep waiting. [JSON-RPC requests, responses and notifications](https://www.jsonrpc.org/specification) · [Play the switchyard](https://michi-koko-ai.github.io/miko-learning-town/pipepost.html#switchyard).

## Take the next shift

1. New to agents? Build the bakery helper. Identify which part decides to ask for a slip and which part actually opens the register. [Koko’s first agent workbench](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=workbench).
2. Build a client and server in the course taught by Anthropic’s Elie Schoppik. On a diagram of your own tool, label the client, the server and the process boundary. [Course introduction on YouTube](https://www.youtube.com/watch?v=IkBslShH5to) · [DeepLearning.AI course syllabus](https://www.deeplearning.ai/courses/mcp-build-rich-context-ai-apps-with-anthropic).
3. Compare the local post office with a remotely hosted tool. Identify one deployment reason to choose a different transport. [Building the Hugging Face MCP Server](https://huggingface.co/blog/building-hf-mcp).
4. Read Birrell and Nelson’s discussion of call identifiers in their 1984 RPC system. Compare the purpose of matching a result to a caller across the two designs. A JSON-RPC ID alone gives no guarantee that a repeated tool call runs only once. [Implementing Remote Procedure Calls](https://www.microsoft.com/en-us/research/publication/implementing-remote-procedure-calls/).

Run the downloaded Python file with uv run pipepost.py. It launches an MCP SDK 2.3.0 server, captures its actual output, verifies every fixed chunk size from one byte to the size of the full three-reply stream and races the two guests using an event-controlled shutter. The browser replays those measurements. The final fox shift is a new practice case with different IDs. [Runnable lab](https://michi-koko-ai.github.io/miko-learning-town/examples/pipepost.py) · [Protocol curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-09).
