const VectorBook = {
  metric: {
    name: 'The Moon Ruler',
    rank: 'Beginner',
    topic: 'Exact search, metrics and normalization',
    reward: 'Moonstone Ruler',
    story:
      'An embedding turns a note into a list of numbers. The same model turns a question into another list. Our garden uses just two numbers so you can see each note as a firefly and the question as a moon.',
    example:
      'At q=(0,0), N=(0.1,0) gives squared distance 0.01. C=(1,0) gives 1. For a separate query (1,0), a long vector can win on dot product even when a shorter vector points exactly toward the query.',
    harness:
      'A memory store needs one embedding version, a metric and a tie rule. An exact scan of the permitted snapshot gives an oracle for evaluating approximate results.',
    stages: [
      {
        label: 'Measure',
        detail:
          'Square both coordinate differences and add them. The square root would preserve the same ordering.',
      },
      {
        label: 'Thread',
        detail:
          'Sort the five lanterns by ascending squared distance. Break ties by ID in this garden.',
      },
      {
        label: 'Change metric',
        detail:
          'For raw dot product, (3,4) beats (0.8,0). Normalize both vectors and the second wins on cosine.',
      },
    ],
    source: [
      'Faiss · metrics and distances',
      'https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances',
    ],
  },
  cells: {
    name: 'The Paper Screen Garden',
    rank: 'Intermediate',
    topic: 'Inverted-file cells and probe budgets',
    reward: 'Twin Screen Fan',
    story:
      'Michi can lift one paper screen before the lantern fades. A second lantern lets her search across the boundary.',
    example:
      'The query is at −0.10. The nearer centroid is L at −1. L holds P at −0.80, distance squared 0.49. R holds X at +0.01, just 0.0121 from the query in squared units.',
    harness:
      'In an IVFFlat memory index, the query probes nearby coarse lists. Full-precision distances inside the chosen lists cannot recover a record kept in an unopened list.',
    stages: [
      {
        label: 'Assign',
        detail: 'Place every record behind its nearest supplied centroid.',
      },
      {
        label: 'Probe',
        detail: 'Rank both centroids for this query. One lantern opens L. Two open L and R.',
      },
      {
        label: 'Compare',
        detail:
          'Scanning both full-precision lists reveals X. A compressed index would also have code approximation to consider.',
      },
    ],
    source: [
      'Faiss · inverted files and nprobe',
      'https://github.com/facebookresearch/faiss/wiki/Faiss-indexes',
    ],
  },
  bridge: {
    name: 'The Firefly Footbridges',
    rank: 'Intermediate',
    topic: 'HNSW layer search and retained candidates',
    reward: 'Three-Wick Lantern',
    story:
      'Lantern hooks stretch across the wisteria terraces. Carry a small bowl, then a larger one, and follow the search frontier.',
    example:
      'At E the search inspects A at distance squared 4 and B at 9. With width one, A stays and B drops. With width three, B later opens the only bridge to N at 0.01.',
    harness:
      'Real HNSW descends upper layers before searching the base layer. This hand-linked map isolates the paper’s SEARCH-LAYER routine. The search width ef bounds the retained best set. The frontier holds admitted nodes waiting to be expanded. Its entries can outlive their place in the best set.',
    stages: [
      {
        label: 'Enter',
        detail: 'Start at E with a candidate frontier, a bounded best set and a visited set.',
      },
      {
        label: 'Expand',
        detail:
          'Pop the nearest frontier entry. Consider unseen neighbors and retain competitive candidates.',
      },
      {
        label: 'Finish',
        detail:
          'Stop when the nearest frontier entry is farther than the worst retained item, or when the frontier empties.',
      },
    ],
    source: ['Malkov and Yashunin · HNSW', 'https://arxiv.org/abs/1603.09320'],
  },
  tray: {
    name: 'The Candidate Tea Balcony',
    rank: 'Advanced',
    topic: 'Candidate recall and reranker reach',
    reward: 'Porcelain Candidate Tray',
    story:
      'Koko pours tea only for fireflies that actually made it through the gate. Stamp the candidate tray before changing the serving order.',
    example:
      'The narrow bowl contains C. A reranker cannot select N from that bowl. The wide bowl contains N, C and A. A second scorer can put C ahead of N even when the nearest neighbor was retrieved.',
    harness:
      'Log both the candidate IDs reaching the reranker and the final IDs supplied to the agent. For this one-query drill, the frozen geometric oracle contains only N.',
    stages: [
      {
        label: 'Lock IDs',
        detail: 'Freeze the candidate set returned by the first stage.',
      },
      {
        label: 'Score',
        detail:
          'Apply the second-stage scores to those IDs alone. The scoring objective can differ from squared distance.',
      },
      {
        label: 'Audit',
        detail: 'Measure candidate coverage of N and final top-one coverage of N separately.',
      },
    ],
    source: [
      'Faiss · similarity search systems',
      'https://engineering.fb.com/2017/03/29/data-infrastructure/faiss-a-library-for-efficient-similarity-search/',
    ],
  },
  clock: {
    name: 'The Revision Lantern',
    rank: 'Advanced',
    topic: 'Filtered retrieval and memory freshness',
    reward: 'Revision Bell',
    story:
      'A red guest pass and a slow index clock have arrived together. Find the eligible firefly, then check whether its memory still exists.',
    example:
      'The global nearest firefly N is blue. Removing blue after top-one leaves an empty tray. C is the exact nearest red firefly. A separate hit for m17 revision 7 can still be stale when the store already holds revision 8.',
    harness:
      'Apply authorization to the retrieval scope and recheck at the canonical store. A revision mismatch can trigger a scoped recent-write lookup. A tombstone closes the record.',
    stages: [
      {
        label: 'Scope',
        detail:
          'Build the exact red oracle from eligible points. Compare it with filtering a global result.',
      },
      {
        label: 'Fetch',
        detail: 'Use tenant, stable memory ID, embedding version and revision to validate the hit.',
      },
      {
        label: 'Resolve',
        detail:
          'Use the current permitted record for a confirmed update. With a tombstone, suppress the result.',
      },
    ],
    source: [
      'Weaviate · asynchronous vector indexing',
      'https://docs.weaviate.io/weaviate/concepts/vector-index',
    ],
  },
  atlas: {
    name: 'The Eclipse Cartographer',
    rank: 'Expert',
    topic: 'Auditing an approximate agent-memory pipeline',
    reward: 'Wisteria Firefly Atlas',
    story:
      'The atlas moth has folded three moon seals around the garden. Walk the terraces with Michi. A seal opens only when the lanterns tell the whole search story.',
    example:
      'With ef=1 the nearest returned ID is C. At ef=3, visiting a farther bridge B uncovers N. Under the red filter, C becomes the correct geometric target. At the archive, the same ID must still name an authorized, current memory.',
    harness:
      'A memory tool can return candidate receipts, ranked IDs and a checked source revision alongside its answer. The audit exposes a retrieval miss separately from a reranking mistake or a stale index hit.',
    stages: [
      {
        label: 'Open screens',
        detail: 'Visit the two coarse gates and compare a one-list and two-list search.',
      },
      {
        label: 'Cross bridges',
        detail: 'Use the search frontier on each map and carry only admitted IDs to the reranker.',
      },
      {
        label: 'Ring the bell',
        detail:
          'Set the filter scope and resolve the canonical update or deletion. Seal the reproducible atlas.',
      },
    ],
    source: [
      'Microsoft Research · ANN systems at scale',
      'https://www.microsoft.com/en-us/research/video/research-talk-approximate-nearest-neighbor-search-systems-at-scale/',
    ],
  },
};
