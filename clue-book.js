const ClueBook = {
  links: {
    name: 'The twin-bell bindery',
    short: 'Bindery',
    rank: 'Beginner',
    topic: 'Mention extraction, entity resolution and query seeds',
    story:
      'Michi found two places that both answer to “Bell.” Thread the five marked phrases onto their actual entities; open the index to see which folios each thread retrieves.',
    example:
      'P1 hides the key beneath Moon Bell. P2 stores winter notes at Bell Station. Give both phrases the Station ID and a station lookup will fetch the key folio too.',
    stages: [
      ['Lift a mention', 'The phrase “Moon Bell” comes with its original sentence and source ID.'],
      [
        'Choose an entity',
        'Bind it to the Moon Bell node. The shorter word “Bell” alone leaves the place ambiguous.',
      ],
      [
        'Follow the index',
        'P1 and P4 should be reachable from Moon Bell. The query separately seeds Koko and moon key.',
      ],
    ],
    source: ['HippoRAG · NeurIPS 2024', 'https://arxiv.org/html/2405.14831'],
  },
  moths: {
    name: 'The moth staircase',
    short: 'Moth stairs',
    rank: 'Intermediate',
    topic: 'Personalized PageRank, restart and dangling probability',
    story:
      'Koko distributes 64 grains of glow dust. Give the stranded moths a way home, balance the first step, then ring the stair bell until the glow settles.',
    example:
      'With a one-quarter restart, 16 grains restart and 36 follow Koko’s two threads. The 12 stranded grains split nine to Koko and three to Poster, leaving 21, 18, 18 and 7.',
    stages: [
      [
        'Reserve restart',
        'At each step place one quarter of total mass at the seed distribution, three parts Koko to one part Poster.',
      ],
      [
        'Follow threads',
        'Koko splits outbound mass equally between Station and Bell. Bell points back to Koko. Station points to Bell.',
      ],
      [
        'Return strays',
        'Poster has no outgoing thread. Our rule redistributes its follow mass to the seed distribution. Repeat until the scores settle.',
      ],
    ],
    source: [
      'Personalized PageRank and dangling policy',
      'https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.link_analysis.pagerank_alg.pagerank.html',
    ],
  },
  well: {
    name: 'The source-rope well',
    short: 'Source well',
    rank: 'Intermediate',
    topic: 'Passage projection, evidence spans and grounded answers',
    story:
      'Wind a rope to open a ranked folio. Choose a location and pin the sentence that supports it. Koko needs both the key answer and the winter rehearsal answer.',
    example:
      'P1 mentions Koko and Moon Bell. Its score is 0.454438 + 0.298225 = 0.752663. P4 names Moon Bell too, but it only describes the bakery arch.',
    stages: [
      ['Rank phrases', 'The walk gives one relevance score per node for this question.'],
      [
        'Pull a folio',
        'Add the scores of its distinct indexed nodes. These overlapping folio scores can sum to more than one.',
      ],
      [
        'Pin a sentence',
        'Read the original words. A graph label can help you find the shelf without saying who hid the key there.',
      ],
    ],
    source: [
      'HippoRAG passage projection and HippoRAG 2 comparison',
      'https://proceedings.mlr.press/v267/gutierrez25a.html',
    ],
  },
  mend: {
    name: 'The thread-mender’s bench',
    short: 'Thread bench',
    rank: 'Advanced',
    topic: 'Counterfactual edge edits and source-preserving regressions',
    story:
      'A lookup thread derived from P1 leads to Station. Preview an edit on the spare loom, run three checks and sign the repair that keeps the winter record readable.',
    example:
      'Removing the reviewed Koko → Station thread raises P1 from 0.752663 to 0.923077. Removing the true P2 source instead loses the winter evidence and leaves the mistaken edge in place.',
    stages: [
      [
        'Read the origin',
        'The disputed thread comes from resolving P1’s Moon Bell as Station. P2 is an independent winter source.',
      ],
      [
        'Edit a copy',
        'Rerun the same walk with the same seed and restart rate so score changes can be attributed to the edited index.',
      ],
      [
        'Test and sign',
        'Verify the disputed edge is gone, P2 remains and the key passage gains. File the before-and-after receipt.',
      ],
    ],
    source: ['HippoRAG 2 error analysis', 'https://arxiv.org/html/2502.14802'],
  },
  time: {
    name: 'The two-clock door',
    short: 'Clock door',
    rank: 'Advanced',
    topic: 'Valid time, recorded time and temporal memory revisions',
    story:
      'The key moved on 10 June. The notice arrived on 12 June. Set both clocks and stamp the right source for three archive visitors.',
    example:
      'Ask about 11 June with the records available on 11 June and the desk answers Moon Bell. Use the reports available on 13 June and the same world date resolves to Lantern Gate.',
    stages: [
      [
        'Cut by known date',
        'Only episodes already recorded by the desk can contribute to this reconstruction.',
      ],
      [
        'Build intervals',
        'With the move report visible, the earlier location ends as the new one takes effect on 10 June.',
      ],
      [
        'Select and cite',
        'Choose the interval that contains the requested world date, then return its raw episode ID.',
      ],
    ],
    source: ['Zep · temporal knowledge graph architecture', 'https://arxiv.org/abs/2501.13956'],
  },
  chorus: {
    name: 'The chorus balcony',
    short: 'Chorus balcony',
    rank: 'Expert',
    topic: 'Entity-local context and community-report map and reduce',
    story:
      'Ring the local bell for a single dated fact. Then collect three balcony reports and weave the themes that recur in at least two communities.',
    example:
      'Bell Tower and Canal Archive report rain damage. Bell Tower and Orchard Stacks report name confusion. One late filing appears only at the canal, so two themes clear the recurrence rule.',
    stages: [
      [
        'Choose scope',
        'A specific key deposit needs the original sentence. A town-wide question needs reports spanning communities.',
      ],
      [
        'Map reports',
        'Each balcony supplies a bounded list of points. Repeated mentions in one community count once in this toy.',
      ],
      [
        'Reduce with origins',
        'Group the points and retain themes appearing in two distinct communities. Keep the community names with each finding.',
      ],
    ],
    source: [
      'Microsoft GraphRAG · global search',
      'https://microsoft.github.io/graphrag/query/global_search/',
    ],
  },
};
