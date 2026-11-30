const TraceBook = {
  stars: {
    name: 'Michi’s constellation atlas',
    rank: 'Beginner',
    topic: 'Trace membership, parent spans and causal links',
    goal: 'Fit three glass plates over the telescope. Match trace IDs, connect the parent, then find both branches of the blocking join.',
    example:
      'A neighboring request reuses span ID …a3 and links to the failed catalog read. Its trace ID ends in 02. Every span in Michi’s request has a trace ID ending in 01.',
    steps: [
      [
        'Match trace',
        'A trace ID identifies the request. In these OpenTelemetry-shaped records it has 32 hexadecimal characters.',
      ],
      [
        'Find parent',
        'A span has its own 16-character span ID. Match its parentSpanId to another span in the same trace.',
      ],
      [
        'Follow links',
        'A span can link to several spans, even across traces. Here the wait-all attributes record what blocks the reply.',
      ],
    ],
  },
  clock: {
    name: 'Koko’s waterfall clock',
    rank: 'Advanced',
    topic: 'Parallel spans, retries and the critical response path',
    goal: 'Move the clock across a span waterfall. Find the join, shorten a blocking branch and predict a storm’s effect on the response.',
    example:
      'With both readers starting at 10 ms, a catalog chain lasting 80 ms ends at 90. A weather read lasting 60 ms ends at 70. The wait-all gate opens at 90, followed by 34 ms of synthesis and delivery.',
    steps: [
      [
        'Read intervals',
        'Each bar has a start and an end. The failed attempt and successful retry have separate span IDs.',
      ],
      [
        'Open the gate',
        'This operation explicitly waits for both worker results. Take the later end time.',
      ],
      [
        'Change one branch',
        'Shortening a branch can leave arrival time unchanged when the other branch still finishes later.',
      ],
    ],
  },
  shutter: {
    name: 'The two-jar night watch',
    rank: 'Expert',
    topic: 'Head sampling, tail sampling and late evidence',
    goal: 'Export two traces from five arrivals. Try an early decision, then budget enough temporary space and time for a late error span.',
    example:
      'T1’s request ends successfully at 124 ms. Its failed child span reaches the collector at 230 ms. A 140 ms decision sees an incomplete trace even though it already has the root.',
    steps: [
      [
        'Decide at entry',
        'The classroom head rule uses the trace ID. Outcome and duration have not been observed yet.',
      ],
      [
        'Buffer arrivals',
        'Five traces start together. A full buffer drops new arrivals. A deadline limits which spans reach the decision.',
      ],
      [
        'Choose complete traces',
        'The tail rule favors any internal error, then the longest root. Two export jars are available after collection.',
      ],
    ],
  },
};
const TraceSources = [
  [
    'Google Research · Dapper paper',
    'https://research.google/pubs/dapper-a-large-scale-distributed-systems-tracing-infrastructure/',
  ],
  [
    'OpenTelemetry · trace data model',
    'https://opentelemetry.io/docs/specs/otel/trace/data-model/',
  ],
  ['OpenTelemetry · sampling', 'https://opentelemetry.io/docs/concepts/sampling/'],
  [
    'OpenTelemetry · OTLP JSON encoding',
    'https://opentelemetry.io/docs/specs/otlp/#json-protobuf-encoding',
  ],
  [
    'OpenAI Agents SDK · tracing a workflow',
    'https://openai.github.io/openai-agents-python/tracing/',
  ],
  ['Watch Ben Sigelman discuss Dapper and tracing', 'https://www.youtube.com/watch?v=ZaBty85XwBE'],
];
