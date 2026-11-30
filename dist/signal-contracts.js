/* Miniature, offline protocol exchanges. The routing board is the game's UI, independent of transport. */
window.SignalBook = (() => {
  const modern = '2026-07-28',
    legacy = '2025-11-25';
  const links = {
    versions: [
      'MCP versioning and compatibility',
      'https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning',
    ],
    discover: [
      'Modern server discovery',
      'https://modelcontextprotocol.io/specification/2026-07-28/server/discover',
    ],
    history: [
      'Legacy initialization lifecycle',
      'https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle',
    ],
    change: [
      'MCP maintainers’ revision announcement',
      'https://blog.modelcontextprotocol.io/posts/2026-07-28/',
    ],
    tools: ['MCP tools', 'https://modelcontextprotocol.io/specification/2026-07-28/server/tools'],
    resources: [
      'MCP resources',
      'https://modelcontextprotocol.io/specification/2026-07-28/server/resources',
    ],
    prompts: [
      'MCP prompts',
      'https://modelcontextprotocol.io/specification/2026-07-28/server/prompts',
    ],
    pages: [
      'Pagination · pinned legacy catalog example',
      'https://modelcontextprotocol.io/specification/2025-11-25/server/utilities/pagination',
    ],
    a2a: ['A2A 1.0.0 specification', 'https://a2a-protocol.org/v1.0.0/specification/'],
    blog: [
      'Google’s original A2A announcement',
      'https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/',
    ],
    video: [
      'Anthropic’s MCP introduction · historical talk',
      'https://www.youtube.com/watch?v=CQywdSdi5iA',
    ],
  };
  const mcpMeta = {
    'io.modelcontextprotocol/protocolVersion': modern,
    'io.modelcontextprotocol/clientInfo': { name: 'MikoCanal', version: '1.0.0' },
    'io.modelcontextprotocol/clientCapabilities': {},
  };
  const call = (id, method, params = {}, modernWire = true) => ({
    jsonrpc: '2.0',
    id,
    method,
    params: modernWire ? { ...params, _meta: mcpMeta } : params,
  });
  const task = (state, more = {}) => ({
    task: { id: 'T8', contextId: 'C2', status: { state: 'TASK_STATE_' + state }, ...more },
  });
  function message(id, text, follow = false) {
    return {
      http: 'POST /message:send',
      headers: { 'A2A-Version': '1.0', 'Content-Type': 'application/a2a+json' },
      body: {
        message: {
          messageId: id,
          role: 'ROLE_USER',
          parts: [{ text }],
          ...(follow ? { taskId: 'T8', contextId: 'C2' } : {}),
        },
      },
    };
  }
  const part = (name, request, port, wire, receipt, stamp = null) => ({
    name,
    request,
    port,
    wire,
    receipt,
    stamp,
  });
  const stamp = (label, options, match, feedback) => ({ label, options, match, feedback });
  const slips = [
    {
      id: 'eras',
      title: 'Two clocks at the canal',
      topic: 'MCP version negotiation',
      level: 'Beginner',
      ports: ['Legacy request', 'Legacy notice', 'Modern request', 'Agent task'],
      refs: ['versions', 'discover', 'history', 'change'],
      example:
        'Michi repairs one 2025 booth and one 2026 booth. The first uses initialization and a ready notice. The second can accept a self-describing resource read immediately.',
      steps: [
        part(
          'Old counter',
          'The 2025-11-25 counter is starting its session. Route the initial version-and-capabilities request.',
          0,
          call(
            1,
            'initialize',
            {
              protocolVersion: legacy,
              capabilities: {},
              clientInfo: { name: 'MikoCanal', version: '1.0.0' },
            },
            false,
          ),
          'Server agreed on 2025-11-25 and returned its capabilities.',
        ),
        part(
          'Ready bell',
          'After the successful initialization response, ring the one-way ready bell on that same legacy counter.',
          1,
          { jsonrpc: '2.0', method: 'notifications/initialized' },
          'Legacy session is ready. A notification has no request ID.',
        ),
        part(
          'New counter',
          'The 2026-07-28 booth already supplied its hours URI. Read it directly. Stamp the request with this revision’s per-request metadata.',
          2,
          call(2, 'resources/read', { uri: 'cat-town://canal/hours' }),
          'The modern booth returns “Open at six”. Optional discovery could have supplied capability information first.',
          stamp(
            'Envelope metadata',
            ['Absent', '2026 revision + capabilities'],
            1,
            'This revision requires metadata on each request, even after discovery.',
          ),
        ),
      ],
    },
    {
      id: 'catalogs',
      title: 'The three pigeonholes',
      topic: 'Resources, prompts and tools',
      level: 'Beginner',
      ports: ['Read resource', 'Get prompt', 'Call tool', 'Crew task'],
      refs: ['resources', 'prompts', 'tools', 'video'],
      example:
        'A schedule is retrieved by URI, a postcard template by name, and a lantern count by running a named tool with typed input.',
      steps: [
        part(
          'Timetable',
          'Koko needs to read the ferry timetable at a known URI.',
          0,
          call(7, 'resources/read', { uri: 'cat-town://canal/timetable' }),
          'The resource supplies the printed ferry times as context.',
        ),
        part(
          'Postcard',
          'Michi selects a reusable postcard-drafting template with a cheerful mood.',
          1,
          call(8, 'prompts/get', { name: 'postcard_helper', arguments: { mood: 'cheerful' } }),
          'The prompt resolves to messages the host can present or use.',
        ),
        part(
          'Lantern count',
          'The guest asks the local calculator to count the mint lanterns. It expects a color argument.',
          2,
          call(9, 'tools/call', { name: 'count_lanterns', arguments: { color: 'mint' } }),
          'The local game tool returns a count of three mint lanterns.',
        ),
      ],
    },
    {
      id: 'cursor',
      title: 'The missing catalog page',
      topic: 'Pagination and discovery',
      level: 'Intermediate',
      ports: ['List catalog', 'Call listed tool', 'Invent cursor', 'Ask crew'],
      refs: ['pages', 'history'],
      example:
        'A legacy session is already initialized. Page one lists read_hours and returns cursor k:5Q. Only the next page lists fold_map. Finish by calling the tool with its mapped input.',
      steps: [
        part(
          'First shelf',
          'The legacy server uses a paginated catalog. Request the first tool list.',
          0,
          call(10, 'tools/list', {}, false),
          'Page one · read_hours. The server supplied nextCursor “k:5Q”.',
        ),
        part(
          'Next page',
          'Find the second page with the server’s opaque cursor. Keep the token intact.',
          0,
          call(11, 'tools/list', { cursor: 'k:5Q' }, false),
          'Page two · fold_map. The server returned no nextCursor. The catalog is complete.',
          stamp(
            'Page token',
            ['page=2', 'k:5Q', 'k:6Q'],
            1,
            'Use the exact opaque cursor returned by page one. Guessing a page number can skip or repeat results.',
          ),
        ),
        part(
          'Fold a map',
          'The discovered fold_map schema accepts pier as a string. Fold the Reed map.',
          1,
          call(12, 'tools/call', { name: 'fold_map', arguments: { pier: 'Reed' } }, false),
          'One folded Reed map returned. No extra catalog page is needed.',
        ),
      ],
    },
    {
      id: 'parcel',
      title: 'A parcel that asks back',
      topic: 'A2A task continuity and artifacts',
      level: 'Advanced',
      ports: ['Agent inbox', 'Ask the guest', 'Status log', 'Artifact shelf'],
      refs: ['a2a', 'blog'],
      example:
        'The postcard agent needs a color halfway through task T8. Continue that same task with coral. The completed task carries a postcard artifact that Koko can place on the shelf.',
      steps: [
        part(
          'Start the task',
          'Send a message to the postcard agent using the A2A 1.0 HTTP+JSON binding.',
          0,
          message('m1', 'Make one festival postcard.'),
          'The server assigns task T8 in context C2.',
        ),
        part(
          'Missing color',
          'The server returns INPUT_REQUIRED for T8. Send its request for a color to the guest.',
          1,
          task('INPUT_REQUIRED'),
          'The guest chooses coral. T8 can resume after a follow-up.',
        ),
        part(
          'Continue',
          'Deliver the guest’s color to the same agent and the same task.',
          0,
          message('m2', 'Use coral.', true),
          'T8 resumes with the guest’s color.',
          stamp(
            'Task reference',
            ['New task', 'T8 in C2', 'T9 in C2'],
            1,
            'Use the server-issued task ID T8 when continuing this task.',
          ),
        ),
        part(
          'Receipt',
          'Log the terminal status first. The next envelope carries the output extracted from the same completed response.',
          2,
          task('COMPLETED', {
            artifacts: [{ artifactId: 'postcard-1', parts: [{ text: 'Coral festival postcard' }] }],
          }),
          'Status shows the work completed. Open the output parcel.',
        ),
        part(
          'Finished postcard',
          'Place the actual postcard in the collection. This envelope is the artifact from T8.',
          3,
          { artifactId: 'postcard-1', parts: [{ text: 'Coral festival postcard' }] },
          'The shelf now holds postcard-1 and its text.',
        ),
      ],
    },
    {
      id: 'relay',
      title: 'Two protocols, one picnic',
      topic: 'MCP inside an A2A workflow',
      level: 'Expert',
      ports: ['MCP context', 'MCP action', 'A2A delegate', 'A2A result'],
      refs: ['a2a', 'resources', 'tools', 'discover', 'blog'],
      example:
        'The picnic planner reads local opening hours through MCP, counts the picnic lanterns with a local tool, and asks a separate A2A agent to make a signed itinerary. Its artifact is the deliverable.',
      steps: [
        part(
          'Read the gate',
          'The planner needs the gate schedule from the local information server.',
          0,
          call(20, 'resources/read', { uri: 'cat-town://canal/hours' }),
          'Gate opens at six. The schedule becomes planner context.',
        ),
        part(
          'Count lanterns',
          'Use the planner’s local named tool to count the mint lanterns before making the itinerary.',
          1,
          call(21, 'tools/call', { name: 'count_lanterns', arguments: { color: 'mint' } }),
          'The fixture inventory has three mint lanterns.',
        ),
        part(
          'Delegate the design',
          'A separate itinerary agent owns the creative job. Hand it the time and count.',
          2,
          message('picnic-1', 'Design an itinerary for six o’clock with three mint lanterns.'),
          'The remote role accepts the itinerary task in the simulation.',
        ),
        part(
          'Collect the itinerary',
          'The itinerary agent’s completed response includes artifact picnic-card. Route the extracted artifact to the output shelf.',
          3,
          {
            artifactId: 'picnic-card',
            parts: [{ text: 'At six, meet by the three mint lanterns.' }],
          },
          'Koko carries a sourced itinerary home.',
        ),
      ],
    },
  ];
  return { links, slips };
})();
