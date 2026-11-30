/* Hand-authored vectors and relevance judgments keep the arithmetic visible. */
const StackBook = {
  find: {
    name: 'Michi’s Twin Catalogs',
    rank: 'Beginner',
    topic: 'Exact terms and dense retrieval',
    goal: 'Predict the first note from each catalog, then give Michi the note that answers the guest.',
    example:
      'A query has the cue “bell”. The string catalog counts one hit in “bell repair” and zero in “quiet chime”. With a hand-drawn query vector [1, 2], the dot products of [1, 0] and [0, 2] are 1 and 4. The catalogs can disagree.',
    stages: [
      [
        'Token match',
        'Count distinct query tokens also present in each note. Exact part numbers can matter. This simple game counter leaves out BM25 weighting and length normalization.',
      ],
      [
        'Vector match',
        'Multiply matching vector coordinates and add the products. The example uses hand-authored coordinates. DPR learns its query and passage encoders.',
      ],
      [
        'Read evidence',
        'A high rank proposes a candidate. Read the note itself to see whether it answers this guest’s request.',
      ],
    ],
    refs: [
      [
        'Dense Passage Retrieval · Karpukhin et al.',
        'https://aclanthology.org/2020.emnlp-main.550/',
      ],
      [
        'Anthropic · Contextual Retrieval',
        'https://www.anthropic.com/research/contextual-retrieval',
      ],
    ],
  },
  fuse: {
    name: 'The Ribbon Loom',
    rank: 'Advanced',
    topic: 'Reciprocal rank fusion',
    goal: 'Weave the first three bookmarks from two ranked lists. Count both ranks when a note appears twice.',
    example:
      'Two catalogs return [A, B] and [B, C]. With smoothing constant 2, A scores 1/3, B scores 1/4 + 1/3, and C scores 1/4. The combined order is B, A, C.',
    stages: [
      [
        'Read ranks',
        'The first item is rank 1. A note outside a returned list gets no contribution from that list.',
      ],
      [
        'Add votes',
        'For each catalog that returns a note, add 1 / (constant + its rank). This combines positions even when the catalog scores have different units.',
      ],
      [
        'Sort the union',
        'Use descending totals across the union. This desk resolves exact ties by note ID. Fusion cannot introduce an item missing from both lists.',
      ],
    ],
    refs: [
      [
        'Reciprocal Rank Fusion · Cormack, Clarke & Buettcher',
        'https://doi.org/10.1145/1571941.1572114',
      ],
      [
        'OpenSearch · RRF with partial result lists',
        'https://docs.opensearch.org/latest/vector-search/ai-search/hybrid-search/rrf/',
      ],
    ],
  },
  judge: {
    name: 'Koko’s Evidence Cart',
    rank: 'Expert',
    topic: 'Candidate reranking, Recall@2 and reciprocal rank',
    goal: 'Measure a narrow cart, widen the candidate pool, and shelve the strongest two notes. Report precisely how many useful notes the guest can now find.',
    example:
      'Three notes in the whole archive are relevant. Returning [irrelevant, relevant] gives Recall@2 = 1/3 and reciprocal rank@2 = 1/2. A better order [relevant, irrelevant] keeps recall at 1/3 and raises reciprocal rank to 1.',
    stages: [
      [
        'Retrieve a pool',
        'A first-stage retriever chooses the candidates. A reranker can reorder only the notes admitted to its pool.',
      ],
      [
        'Judge the shortlist',
        'Compare the query against the actual contents. Here the player acts as the reranker. Relevance judgments for the fixture provide the scoring key.',
      ],
      [
        'Measure',
        'Recall@2 divides relevant notes returned by all relevant notes in the archive. Reciprocal rank@2 is 1 divided by the position of the first relevant result, or 0 when both miss. MRR averages those reciprocal ranks across queries.',
      ],
    ],
    refs: [
      ['Passage Re-ranking with BERT · Nogueira & Cho', 'https://arxiv.org/abs/1901.04085'],
      [
        'Rodrigo Nogueira · Transformers at Work (talk)',
        'https://www.youtube.com/watch?v=VP4wErb6afM',
      ],
      [
        'Stanford IR book · Evaluation of ranked retrieval',
        'https://nlp.stanford.edu/IR-book/html/htmledition/evaluation-of-ranked-retrieval-results-1.html',
      ],
      [
        'Anthropic · Retrieval and reranking',
        'https://www.anthropic.com/research/contextual-retrieval',
      ],
    ],
  },
};
const StackCases = [
  {
    name: 'A hinge for the bell',
    guest: 'Which spare fits the current B-17 bell?',
    tokens: ['b-17', 'bell', 'spare'],
    vector: [2, 1],
    docs: [
      [
        'A',
        'Parts envelope',
        'B-17 bell spare: a copper hinge fits the current model.',
        ['b-17', 'bell', 'spare'],
        [1, 1],
      ],
      [
        'B',
        'Sound diary',
        'A quiet chime sounds at supper. The diary lists no spare part.',
        ['quiet', 'chime'],
        [3, 1],
      ],
      [
        'C',
        'Old drawer',
        'B-16 bell spare: a brass hinge fits the old model.',
        ['b-16', 'bell', 'spare'],
        [1, 0],
      ],
      ['D', 'Town map', 'The plaza clock sits beside the tea shop.', ['plaza', 'clock'], [0, 1]],
    ],
    answer: 'A',
  },
  {
    name: 'Somewhere soft to rest',
    guest: 'Which place offers the shy kitten a quiet nap?',
    tokens: ['quiet', 'nap'],
    vector: [1, 3],
    docs: [
      [
        'D',
        'Party banner',
        'Quiet Nap is the name of tonight’s brass band. The hall is loud.',
        ['quiet', 'nap'],
        [1, 0],
      ],
      [
        'C',
        'Keeper’s memo',
        'A padded nook behind the curtain stays peaceful. Kittens may sleep there.',
        ['padded', 'nook'],
        [1, 3],
      ],
      ['A', 'Clock tower', 'The old clock rings each quarter-hour.', ['clock', 'rings'], [0, 1]],
      [
        'B',
        'Fabric order',
        'Four curtains arrived for the market stall.',
        ['curtains', 'order'],
        [1, 1],
      ],
    ],
    answer: 'C',
  },
];
const StackRibbons = [
  { name: 'The cedar index', left: ['P', 'Q', 'R'], right: ['Q', 'S', 'P'], constant: 4 },
  { name: 'The moon index', left: ['E', 'F', 'G'], right: ['H', 'G', 'F'], constant: 10 },
];
const StackJudgments = [
  {
    name: 'Tonight’s ferry',
    guest: 'Find notices that explicitly confirm tonight’s ferry is running.',
    candidates: ['A', 'B', 'C', 'D'],
    relevant: ['B', 'D'],
    notes: {
      A: 'Yesterday’s log says the ferry ran at dusk.',
      B: 'Tonight’s harbor master confirms that the ferry will sail.',
      C: 'Tonight’s menu at the ferry café.',
      D: 'A signed dispatch confirms the boat is running tonight.',
    },
  },
  {
    name: 'Mint without sugar',
    guest: 'Find current recipes for unsweetened mint drinks.',
    candidates: ['K', 'N', 'M', 'L', 'P'],
    relevant: ['L', 'M', 'P'],
    notes: {
      K: 'Sweet mint syrup, two spoons of sugar.',
      L: 'Current tea card: fresh mint, water, no sweetener.',
      M: 'This season’s cold mint infusion contains only mint and water.',
      N: 'Last year’s discontinued sugar-free mint punch.',
      P: 'Today’s spearmint brew is unsweetened.',
    },
  },
];
if (typeof module === 'object' && module.exports)
  module.exports = { StackBook, StackCases, StackRibbons, StackJudgments };
