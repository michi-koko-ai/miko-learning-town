const CafeBook = {
  press: {
    name: 'Michi’s mochi press',
    rank: 'Beginner',
    topic: 'Exact prompt prefixes and prefill work',
    example:
      'Two 16-token orders share their first twelve tokens in complete blocks. The second order computes four prompt tokens and then generates its own answer.',
    steps: [
      [
        'Set the cards',
        'Tokens are the units the model reads. In this café each printed word or time is one invented token. Real tokenizers split text differently.',
      ],
      [
        'Reuse full blocks',
        'A transformer stores attention keys and values for earlier tokens at each layer. This press reuses complete blocks of that state from the beginning of a matching order.',
      ],
      [
        'Serve fresh',
        'Prefill processes input. Decode generates new output tokens. Here both guests still get fresh replies totaling seven generated tokens.',
      ],
    ],
  },
  garden: {
    name: 'The branching tea garden',
    rank: 'Advanced',
    topic: 'RadixAttention, exact matches and eviction',
    example:
      'Two recipes begin “Miko serves tea”. The tree stores those three tokens along one path. Each recipe then grows its own branch.',
    steps: [
      [
        'Plant a path',
        'A single radix edge can hold several consecutive tokens. Each bead on the edge represents one reusable token position.',
      ],
      [
        'Split the edge',
        'A second path follows equal tokens until the first mismatch. If it diverges halfway along an edge, split that edge there.',
      ],
      [
        'Prune a leaf',
        'Our garden evicts the least recently touched eligible order. Shared prefixes stay as long as another planted order needs them.',
      ],
    ],
  },
  windows: {
    name: 'Koko’s two-window rush',
    rank: 'Expert',
    topic: 'Paged KV memory, copy-on-write and cache-aware routing',
    example:
      'A warm window needs 4 ms of prefill and a cold one needs 22 ms. Both need 10 ms of decode. An extra 18 ms in the warm queue uses up its whole advantage.',
    steps: [
      [
        'Share a page',
        'A logical block is a position in a sample’s sequence. Its table points to a physical page. Several samples can point at the same page.',
      ],
      [
        'Fork the tail',
        'Two samples diverge on a partially filled shared page. Give the writer its own copy before changing the next slot.',
      ],
      [
        'Check the window',
        'A router can estimate a cache hit. Eviction can make its view stale. Confirm resident state and compare queue, prefill and decode.',
      ],
    ],
  },
};
const CafeSources = [
  [
    'ACM SIGOPS · watch the SOSP PagedAttention presentation',
    'https://www.youtube.com/watch?v=UdNocRPQS3Y',
  ],
  [
    'Anthropic on X · August 2024 prompt-caching announcement',
    'https://x.com/AnthropicAI/status/1823751314444021899',
  ],
  [
    'vLLM · automatic prefix caching',
    'https://docs.vllm.ai/en/stable/features/automatic_prefix_caching/',
  ],
  [
    'vLLM V1 · full blocks and prefix identity',
    'https://docs.vllm.ai/en/v0.8.5/design/v1/prefix_caching.html',
  ],
  ['PagedAttention · research paper', 'https://arxiv.org/abs/2309.06180'],
  ['vLLM authors · sharing and copy-on-write', 'https://vllm.ai/blog/2023-06-20-vllm'],
  ['SGLang · RadixAttention paper', 'https://arxiv.org/abs/2312.07104'],
  ['SGLang authors · illustrated radix operations', 'https://lmsys.org/blog/2024-01-17-sglang/'],
  [
    'Ray Serve · prefix-aware routing',
    'https://docs.ray.io/en/latest/serve/llm/user-guides/prefix-aware-routing.html',
  ],
  ['OpenAI · prompt caching', 'https://developers.openai.com/api/docs/guides/prompt-caching'],
  [
    'Anthropic · prompt caching',
    'https://platform.claude.com/docs/en/build-with-claude/prompt-caching',
  ],
];
