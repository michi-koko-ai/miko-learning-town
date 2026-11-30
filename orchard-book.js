const OrchardBook = {
  handoff: {
    name: 'Pass the speaking bell',
    rank: 'Beginner',
    topic: 'Handoff ownership and context',
    guest: 'The visitor wants to speak directly with the keeper about wilting pear tree P-7.',
    example:
      'For peach T-2, triage hands the speaking bell and the tree ID to the frost specialist. The specialist checks the thermometer and answers the visitor.',
    stages: [
      ['Triage', 'Michi receives a question and identifies a specialist.'],
      [
        'Transfer',
        'A handoff makes Koko the active agent. In the SDK the conversation history passes by default. This game uses an explicit filter to carry just the task context.',
      ],
      ['Respond', 'Koko obtains a current observation and gives the visitor the final answer.'],
    ],
    refs: [
      [
        'OpenAI Agents SDK · Handoffs',
        'https://openai.github.io/openai-agents-js/guides/handoffs/',
      ],
    ],
  },
  crew: {
    name: 'The picnic dispatch',
    rank: 'Advanced',
    topic: 'Manager, specialist tools and parallel joins',
    guest:
      'Open the picnic only if there are six ripe pears and the bridge is open. Michi owes the visitor a single recommendation.',
    example:
      'A trip planner asks one specialist for the forecast and another for the last ferry. Both return evidence to the planner, who owns the final recommendation.',
    stages: [
      [
        'Dispatch',
        'The manager assigns independent source checks. In agents-as-tools the specialist returns a result to the calling manager.',
      ],
      ['Scout', 'Both jobs start together. Their receipts become available at ticks 2 and 3.'],
      [
        'Join',
        'Wait for every required source and spend one tick synthesizing. max(2, 3) + 1 = 4 ticks.',
      ],
    ],
    refs: [
      [
        'OpenAI Agents SDK · Agent orchestration',
        'https://openai.github.io/openai-agents-js/guides/multi-agent/',
      ],
      [
        'Anthropic · Multi-agent research system',
        'https://www.anthropic.com/engineering/multi-agent-research-system',
      ],
    ],
  },
  board: {
    name: 'The notice tree',
    rank: 'Expert',
    topic: 'Shared blackboards and source provenance',
    guest:
      'The delivery cart needs a current report about lane L-2. Trace repeated claims back to their original observation.',
    example:
      'Two cats repeat yesterday’s broadcast about rain. A current rain gauge records 4 mm at the field. Trace the broadcast copies to one source and cite the dated field observation.',
    stages: [
      ['Post', 'Several agents can contribute partial findings to a shared workspace.'],
      [
        'Trace',
        'Each note names its original observation. Several copies with one origin add no independent measurement.',
      ],
      [
        'Decide',
        'Use current, independent evidence about the correct lane. The board stores claims; the application chooses the acceptance rule.',
      ],
    ],
    refs: [
      [
        'Hearsay-II · Original blackboard architecture',
        'https://mas.cs.umass.edu/Documents/Erman_Hearsay80.pdf',
      ],
      [
        'Du et al. · Multiagent debate experiments',
        'https://proceedings.mlr.press/v235/du24e.html',
      ],
    ],
  },
};
if (typeof module === 'object' && module.exports) module.exports = OrchardBook;
