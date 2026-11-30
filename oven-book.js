const OvenBook = {
  greedy: {
    name: 'The draft tray',
    rank: 'Beginner',
    topic: 'Greedy draft verification',
    goal: 'Keep matching buns from the front of the tray. On a mismatch, bake the target bun and clear the rest of that draft. A fully matched tray earns an extra target bun.',
    example:
      'Draft [mint, plum, honey]. The target’s top flavors for these prefixes are [mint, pear, honey]. Keep mint, replace plum with pear, and stop. The third prediction used the discarded plum prefix.',
    stages: [
      ['Draft', 'The quick baker proposes several tokens in sequence.'],
      [
        'Verify prefix',
        'The target checks the proposed positions together. Accept its greedy match while the prefix still agrees.',
      ],
      [
        'Finish the block',
        'On the first mismatch, emit the target choice and discard the suffix. If all match, emit the extra target choice.',
      ],
    ],
    refs: [
      [
        'vLLM · Speculative decoding',
        'https://docs.vllm.ai/en/latest/features/speculative_decoding/',
      ],
    ],
  },
  sample: {
    name: 'The probability oven',
    rank: 'Expert',
    topic: 'Distribution-preserving speculative sampling',
    goal: 'Read the acceptance die, preserve a valid proposal, and rebuild the correction jar on rejection. The first rejection ends the block.',
    example:
      'For [mint, pear, plum], target p=[5,3,2]/10 and draft q=[4,4,2]/10. A pear proposal passes with 3/4 probability. A die of 0.8 rejects it. The only positive p−q weight belongs to mint, so the replacement is mint.',
    stages: [
      [
        'Compare',
        'For proposed token x with positive draft probability, accept with min(1, target p(x) / draft q(x)).',
      ],
      [
        'Correct',
        'After rejection put weight max(p−q, 0) on each flavor. Normalize these positive weights and sample the replacement. The later draft suffix is discarded.',
      ],
      [
        'Continue',
        'If all drafted tokens pass, the target supplies a bonus token at the next position. With exact probabilities the algorithm preserves the target distribution.',
      ],
    ],
    refs: [
      [
        'Leviathan, Kalman & Matias · Fast Inference',
        'https://proceedings.mlr.press/v202/leviathan23a.html',
      ],
      ['Chen et al. · Speculative Sampling', 'https://arxiv.org/abs/2302.01318'],
      [
        'Yaniv Leviathan · ICML author talk',
        'https://yanivle.github.io/ai/2023/07/25/speculative-decoding-icml.html',
      ],
    ],
  },
  clock: {
    name: 'The shift clock',
    rank: 'Advanced',
    topic: 'Inference latency and verification cost',
    goal: 'Run the same nine-token workload through the plain and speculative ovens. Choose the quicker configuration for each shift using measured toy costs.',
    example:
      'For six emitted tokens, six ordinary steps at 5 ticks cost 30. Two speculative blocks at 8 ticks each cost 16 if each emits three tokens. Poor matches or slower drafting can reverse the result.',
    stages: [
      ['Fix the job', 'Compare configurations on the same request and output length.'],
      [
        'Time each cost',
        'A block pays for its proposed tokens and one target verification. Count actual emitted tokens, including one correction or bonus.',
      ],
      [
        'Compare',
        'Check elapsed cost as well as accepted tokens. The toy clock models one workload. Real throughput and latency require measurements on the serving setup.',
      ],
    ],
    refs: [
      [
        'vLLM · Speculative decoding and benchmarking',
        'https://docs.vllm.ai/en/latest/features/speculative_decoding/',
      ],
      [
        'Leviathan et al. · Speculative decoding',
        'https://proceedings.mlr.press/v202/leviathan23a.html',
      ],
    ],
  },
};
if (typeof module === 'object' && module.exports) module.exports = OvenBook;
