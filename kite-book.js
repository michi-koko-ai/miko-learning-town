const KiteBook = {
  bench: {
    name: 'The Kite Tailor’s Bench',
    rank: 'Beginner',
    topic: 'A fixed program, metric and data split',
    reward: 'Wind Gauge',
    story:
      'A prompt is the instruction a harness sends to a model. Michi’s first prompt tells a kite how to act on a weather report. Help Koko decide how to score its choices before it flies.',
    example:
      'A report gives gust 8, rain yes and storm yes. The seed kite looks only at gust, so it says LAUNCH. The fixed label says HOLD. That gate earns zero.',
    harness:
      'For a prompt experiment, keep the task model, adapter, decoding settings, input fields, metric and data partitions fixed. Here a local interpreter generates the decisions. One exact action match earns one point.',
    stages: [
      {
        label: 'Declare',
        detail: 'Read gust, rain and storm. Return one of HOLD, REEF or LAUNCH.',
      },
      {
        label: 'Separate',
        detail:
          'Demonstrations go in the prompt. Development reports guide changes. The championship stays closed during selection.',
      },
      {
        label: 'Score',
        detail:
          'Compare the seed kite’s action with each fixed development label. Keep every outcome beside its report.',
      },
    ],
    source: ['DSPy · programs and compilation', 'https://arxiv.org/abs/2310.03714'],
  },
  ribbons: {
    name: 'The Demonstration Ribbon Loom',
    rank: 'Beginner',
    topic: 'Few-shot demonstrations and shortcut rules',
    reward: 'Two-Tail Ribbon',
    story:
      'Koko has a wet-weather ribbon and a look-alike. Tie them to the same instruction spar and watch what the classroom kite learns.',
    example:
      'Example D1 pairs rain and storm with HOLD. Its alone-trained kite holds even in harmless rain. D2 shows rain without a storm and a LAUNCH label. Together the examples distinguish storm from rain in this simulator.',
    harness:
      'When choosing a few-shot prompt, vary the demonstrations and rerun exactly the same inputs. Real language models can infer different rules from the same examples. The ribbon loom uses a declared deterministic interpretation.',
    stages: [
      {
        label: 'Tie D1',
        detail:
          'D1 has gust 12, rain yes, storm yes and label HOLD. Rain and storm occur together.',
      },
      {
        label: 'Test contrast',
        detail:
          'At v2 it rains without a storm. A rain shortcut holds the kite, but the correct action is LAUNCH.',
      },
      {
        label: 'Tie D2',
        detail:
          'D2 supplies a rainy, storm-free LAUNCH example. The paired classroom kite now uses storm before the gust threshold.',
      },
    ],
    source: ['DSPy · MIPROv2 demonstrations', 'https://dspy.ai/current/api/optimizers/MIPROv2/'],
  },
  tunnel: {
    name: 'The Minibatch Gust Tunnel',
    rank: 'Intermediate',
    topic: 'Minibatch screening and full validation',
    reward: 'Tunnel Ticket',
    story:
      'Two kites race through a short wind tunnel. The fox wants to award the cup right away. Run the missing weather before signing his scorecard.',
    example:
      'On v1 and v4, K1 scores 2/2 and K0 scores 1/2. Across all four development gates both score 2/4. K1’s rainy shortcut loses v2 and misses the dry storm at v3.',
    harness:
      'A small batch can screen candidates cheaply. Adaptive decisions based on those scores can overstate their advantage. Promote a promising candidate, then compare the same full development set before selecting.',
    stages: [
      {
        label: 'Screen',
        detail: 'Run both kites on the same two reports v1 and v4.',
      },
      {
        label: 'Promote',
        detail: 'K1 earns another trial. Each task-model execution costs one simulated rollout.',
      },
      {
        label: 'Validate',
        detail:
          'Run all four development reports. Compare per-example wins and losses as well as the total.',
      },
    ],
    source: ['MIPRO · original optimization paper', 'https://arxiv.org/abs/2406.11695'],
  },
  workshop: {
    name: 'The Instruction-Spar Workshop',
    rank: 'Advanced',
    topic: 'Joint instruction and demonstration search',
    reward: 'Bamboo Instruction Spar',
    story:
      'The kitsune opens the tuning wall. Clip an instruction spar and a ribbon set together, then decide which combination gets the remaining trial.',
    example:
      'K0 and K2 share the same seed instruction. K0 carries no demos and scores 2/4. K2 carries D1 and D2 and scores 4/4. K3 reaches 4/4 through an explicit instruction and zero demos.',
    harness:
      'DSPy MIPROv2 bootstraps demonstrations, proposes instructions and uses Bayesian optimization to search combinations. Our small workshop lets you inspect a finite set of authored candidates and count its calls directly.',
    stages: [
      {
        label: 'Propose',
        detail: 'Identify the instruction and demonstrations in each candidate.',
      },
      {
        label: 'Trial',
        detail:
          'Spend the two-report screening budget and a four-report development pass on each promoted candidate.',
      },
      {
        label: 'Select',
        detail:
          'Choose using witnessed full-development results. Keep proposer calls separate from the task calls they induce.',
      },
    ],
    source: ['DSPy · MIPROv2', 'https://dspy.ai/current/api/optimizers/MIPROv2/'],
  },
  roost: {
    name: 'The Reflection Roost',
    rank: 'Advanced',
    topic: 'Trace feedback and complementary candidates',
    reward: 'Fox Feather Quill',
    story:
      'Two knotted tails share a score, but their knots are in different places. Unroll the failing traces and use both to mend the next instruction.',
    example:
      'K0 gets v2 right. K1 gets v1 right. Their full averages tie. On v2 the rain shortcut fires in a harmless shower. On v3 the fallback launches during a dry storm. The two traces suggest a storm-first rule.',
    harness:
      'GEPA uses execution traces and natural-language feedback to propose prompt mutations, with instance-level coverage helping preserve complementary candidates. Here you assemble one fixed mutation from two observed mistakes.',
    stages: [
      {
        label: 'Keep evidence',
        detail:
          'Record who succeeded on each report. The same average can hide different successes.',
      },
      {
        label: 'Reflect',
        detail: 'Find what fired on the wet, safe v2 and what failed to fire on the dry storm v3.',
      },
      {
        label: 'Mutate',
        detail:
          'Write the storm check before the gust check. Rerun the resulting program under the same metric.',
      },
    ],
    source: ['GEPA · reflective prompt evolution', 'https://arxiv.org/abs/2507.19457'],
  },
  derby: {
    name: 'The Moon-Gate Kite Derby',
    rank: 'Expert',
    topic: 'Budgeted optimization and a frozen held-out test',
    reward: 'Champion’s Washi Kite',
    story:
      'The kite-master fox guards three paper seals above the cliff. Tune a real instruction-and-demo loadout, read the wind, and carry its decisions through the championship gates.',
    example:
      'A full branch uses 16 development rollouts and two proposal or reflection calls. The chosen champion then flies three separate test reports. Rewinding a missed physical gate reuses its recorded model decision.',
    harness:
      'A trustworthy harness keeps the optimizer’s data and receipts apart from the held-out evaluation. Publish the selected artifact, development choices, test outcomes and cost ledger together. This course simulates call counts locally.',
    stages: [
      {
        label: 'Tune',
        detail: 'Fly a seed, follow a tempting short trial, and examine the full development tie.',
      },
      {
        label: 'Improve',
        detail:
          'Use contrasting demonstrations or trace feedback. Keep one call ledger for the entire branch.',
      },
      {
        label: 'Seal and fly',
        detail:
          'Lock one champion before opening the final weather. Fly its three decisions and save the artifact and replay.',
      },
    ],
    source: ['GEPA · authors’ implementation', 'https://github.com/gepa-ai/gepa'],
  },
};
