# The bell that knew no address

Koko tied a plum-colored ribbon to the library chime before setting out. Her morning slip said East Gate. At dusk the bell rang once. “Which gate?” she asked. Michi held out the slip with its library address on it. “Open it again.” [Play Suzumushi Wind-Chime Library](https://michi-koko-ai.github.io/miko-learning-town/suzumushi.html#library).

## First delivery · Find the missing fact

A resource is data the server exposes at a URI. A harness can choose to read that data and place the result in a model’s context. At the bakery, the agent asks to run a tray-reading tool. At the library, the application browses a catalog of named notices and reads the selected one. The guest can move while the notice keeps its address. [Hugging Face course on MCP capabilities](https://huggingface.co/learn/mcp-course/unit1/capabilities) · [Anthropic’s introduction](https://www.anthropic.com/news/model-context-protocol).

1. **Discover.** The morning list includes `town://notices/plum`. Read it and the slip says East Gate.
2. **Listen.** The clerk moves plum to West Bridge, moves peach to Pearl Dock and hangs an ink notice. Koko’s stream watches plum and the catalog. It gets one resource update naming plum and a separate catalog-change message.
3. **Read.** Fetch the plum URI again to learn West Bridge. List the catalog again to discover ink. Read ink to learn Lamp Row. Peach’s notice is outside this ribbon’s filter, so Koko must check it before promising a current gate.
4. **Act.** Walk each invitation to the gate printed on its evening slip. In the game, an evening delivery requires an evening read. An application defines the freshness its own job needs. [MCP resource specification](https://modelcontextprotocol.io/specification/2026-07-28/server/resources).

## Moth Tower · What happened while the bell was down?

The clerk moves peach while Koko’s listening stream is closed. The new stream acknowledges the ribbon and hears the bellkeeper’s closing tap. The earlier guest change is absent from its event sequence. Reopening the stream and reading the facts the application needs recovers the current destinations. The workshop uses a cleanly closed stream for a repeatable experiment. The SDK also documents how an unexpected loss is reported. [Python SDK subscription lifecycle](https://py.sdk.modelcontextprotocol.io/v2/api/mcp/client/subscriptions/).

## Chime workshop · Design a counterexample

Try hill wind with only a peach ribbon and the catalog bell on. Plum moves, peach stays at Tea Steps and the shelf still contains two notices. Predict silence for all three game bells. Then change only the ribbon to plum and repeat. You can make a real change visible to one harness and silent to the other. The closing clock is a separate resource on every workshop stream. Its final tick lets the workshop check the end of the experiment without guessing how long to wait.

## How a real harness exposes this

Interactive Claude Code can attach an MCP resource selected with an @ mention. A connected server named library could expose the plum slip as `@library:town://notices/plum`. Codex’s open-source implementation includes handlers to list resources or resource templates and read a selected resource. The way a host shows a resource and the protocol edition it negotiates are separate decisions. [Claude Code resource references](https://code.claude.com/docs/en/mcp#use-mcp-resources) · [Codex resource handlers](https://github.com/openai/codex/tree/main/codex-rs/core/src/tools/handlers/mcp_resource).

The older workshop uses `resources/subscribe` and `resources/unsubscribe` on one URI. A later read remains available after the subscription ends. In the newer workshop, the client requests a stream and inspects the accepted notification filter. Both programs run their own in-memory MCP client and server. [November 2025 specification](https://modelcontextprotocol.io/specification/2025-11-25/server/resources) · [Run the older workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/suzumushi-legacy.py) · [Run the newer workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/suzumushi.py).

For a transfer exercise, design a support assistant that tracks a changing pickup document. Dropbox webhooks identify accounts with changes. The app can follow its saved cursor to discover the file changes. Which information should the harness refresh before promising a customer a pickup time? Compare that case with Koko’s URI-specific chime. [Dropbox change detection guide](https://docs.dropboxapi.com/dropbox-api/docs/detecting-changes) · [Anthropic’s talk on building with MCP](https://www.youtube.com/watch?v=aZLr962R6Ag).
