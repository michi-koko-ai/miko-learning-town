const BazaarBook = {
  signs: {
    name: 'Shutter Street',
    rank: 'Beginner',
    topic: 'Deferred tool schemas',
    reward: 'Brass Shutter Key',
    story:
      'The shelf sprites have opened every shutter at once. Help Michi find P7 while keeping room for the next guest.',
    example:
      'Eight full tool definitions cost 960 teaching tokens. One catalog sign (30), a search tool (60) and two matching definitions (240) cost 330.',
    stages: [
      {
        label: 'Find a family',
        detail:
          'The eight installed tools have names and argument schemas. A compact sign lets the harness postpone loading most definitions.',
      },
      {
        label: 'Unfold',
        detail:
          'Searching “parcel” returns track and redirect. Unfolding both makes their argument schemas visible.',
      },
      {
        label: 'Use the right stall',
        detail:
          'The guest asks where P7 is. Choose parcel.track and pass its ID. Redirect is a different operation.',
      },
    ],
    source: [
      'Anthropic · advanced tool use',
      'https://www.anthropic.com/research/advanced-tool-use',
    ],
  },
  fold: {
    name: 'Folded Recipe House',
    rank: 'Beginner',
    topic: 'Agent skill loading',
    reward: 'Origami Recipe Cat',
    story:
      'Three visiting harness keepers have brought recipe cards. Find each keeper’s instructions and the tool that can carry them out.',
    example:
      'A card named parcel-status-card tells Pi to read its instructions, then track P7. If the current Pi session lacks parcel.track, reading the card still leaves the request unfinished.',
    stages: [
      {
        label: 'Read the sign',
        detail:
          'The host exposes a short skill description first. The card tells the agent when to open the recipe.',
      },
      {
        label: 'Read the recipe',
        detail:
          'Codex loads a selected SKILL.md. Pi’s loader supplies skill metadata and the agent can read the matching file. Claude Code can invoke eligible local skills.',
      },
      {
        label: 'Check the tool',
        detail:
          'A recipe can name a dependency. Availability and permission for that tool still come from the current harness.',
      },
    ],
    source: ['Agent Skills · progressive disclosure', 'https://agentskills.io/specification'],
  },
  search: {
    name: 'Search Lantern Theatre',
    rank: 'Intermediate',
    topic: 'Hosted and client tool search',
    reward: 'Search Lantern',
    story:
      'Three lantern stages perform a tool-search exchange. Carry the next message to its correct actor before the curtain falls.',
    example:
      'For a tenant-dependent catalog, an OpenAI client search emits tool_search_call. The app searches the active tenant and returns tool_search_output before a function call can run.',
    stages: [
      {
        label: 'Declare',
        detail:
          'Anthropic and OpenAI hosted search can start from caller-supplied definitions. In the client-executed case the application owns the discovery step.',
      },
      {
        label: 'Deliver',
        detail:
          'Anthropic search yields tool references. OpenAI hosted search loads matching definitions. OpenAI client search needs the app’s tool_search_output.',
      },
      {
        label: 'Validate',
        detail:
          'Match the selected schema against the caller’s current scope, arguments and authority before execution.',
      },
    ],
    source: [
      'OpenAI · tool search',
      'https://developers.openai.com/api/docs/guides/tools-tool-search',
    ],
  },
  pages: {
    name: 'Cursor River',
    rank: 'Intermediate',
    topic: 'MCP catalog pagination',
    reward: 'River Ferry Pass',
    story:
      'The ferry carries two stall cards at a time. Row every page home, hear the closing bell, and rebuild Koko’s catalog.',
    example:
      'Mint’s first page contains parcel.track and tea.lookup. A nextCursor is the ferry ticket for page two. The next page contains weather.now and parcel.redirect.',
    stages: [
      {
        label: 'List',
        detail:
          'Start tools/list without a cursor. Collect the tools and keep the exact token the server returned.',
      },
      {
        label: 'Continue',
        detail:
          'Send that opaque cursor on the next request. Publish your collected inventory only after a page omits nextCursor.',
      },
      {
        label: 'Refresh',
        detail:
          'On the modern subscribed stream a list_changed event invalidates the old view. Start again with the first page.',
      },
    ],
    source: [
      'MCP · 2026-07-28 tools',
      'https://modelcontextprotocol.io/specification/2026-07-28/server/tools',
    ],
  },
  counter: {
    name: 'Three Ledger Counter',
    rank: 'Advanced',
    topic: 'Runtime call validation',
    reward: 'Stamped Parcel Seal',
    story:
      'A tanuki clerk has a proposal, an approval and a parcel. Match all three ledgers before the cart changes a delivery.',
    example:
      'P7 is at Moon Stall. An R7 proposal uses id. After the runtime moves to R8, reload the schema and supply ticket instead. Bind approval to this exact redirect.',
    stages: [
      {
        label: 'Inventory',
        detail:
          'An R7 search receipt names the tools and the market that supplied their definitions. A bell can make that receipt stale.',
      },
      {
        label: 'Proposal',
        detail:
          'A proposed call names the tool and supplies arguments. The new R8 schema requires ticket and destination.',
      },
      {
        label: 'Effect',
        detail:
          'The classroom runtime verifies current scope, schema and the matching signed operation, executes once, and returns its receipt on a retry.',
      },
    ],
    source: [
      'MCP · tools and execution responsibilities',
      'https://modelcontextprotocol.io/specification/2026-07-28/server/tools',
    ],
  },
  rail: {
    name: 'Tanuki Switchback Express',
    rank: 'Expert',
    topic: 'Tool discovery races',
    reward: 'Maple Switch Whistle',
    story:
      'The leaf-wheel merchant challenges you to dispatch three market carts. Set the points before the wheels reach them and bring home a receipt from each stall.',
    example:
      'Michi opens the parcel shelf at R7. A bell changes the schema while her cart is moving. Take the refresh branch, use ticket at the counter, and keep the cost within 570 toy tokens.',
    stages: [
      {
        label: 'Switch the search',
        detail:
          'The first fork opens a family of schemas for the active market. Two hits cost 240 plus 90 for the compact catalog and search.',
      },
      {
        label: 'Meet the bell',
        detail:
          'A fresh catalog can be reused. If a bell changes the revision, relist and reopen the requested family before calling.',
      },
      {
        label: 'Dispatch',
        detail:
          'Validate the final call or confirm the requested stall is absent. The route ledger records the switches, context cost and observed result.',
      },
    ],
    source: [
      'Anthropic · tool search mechanism',
      'https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool',
    ],
  },
};
