window.TrialBook = {
  search: {
    name: 'Willow Search Garden',
    topic: 'Branching search',
    rank: 'Intermediate',
    cat: 'Michi',
    goal: 'Try two distinct opening moves, then use every stone exactly once to reach the target.',
    story:
      'Michi can light only one bridge at a time. Plant a lantern on a promising branch so you can return after testing another.',
    example:
      'Practice hand: 2, 3, 4; target 20. Adding 2 + 3 leaves 5 and 4, which multiply to 20. Multiplying 2 × 3 instead leaves 6 and 4. A promising first move is a hypothesis until you check the remaining stones.',
    stages: [
      [
        'Expand',
        'Generate more than one possible partial state. Each arithmetic move consumes two stones and produces one.',
      ],
      [
        'Evaluate',
        'See whether the remaining stones can still reach the target. The game’s optional guide uses an exact checker; the paper studied model-evaluated branches.',
      ],
      [
        'Backtrack',
        'Return to a saved or earlier state and extend a different branch. Verify the final value exactly.',
      ],
    ],
    refs: [['Tree of Thoughts · Yao et al.', 'https://arxiv.org/abs/2305.10601']],
  },
  chorus: {
    name: 'Lantern Chorus',
    topic: 'Self-consistency and verification',
    rank: 'Intermediate',
    cat: 'Koko',
    goal: 'Tally five sampled answers, name the most frequent answer, and independently check the arithmetic.',
    story:
      'Five scouts count stars for the lantern festival. The loudest chorus can share the same mistake. Koko has the original order slip.',
    example:
      'Four baskets hold three buns each. Five example answers are 12, 12, 7, 12 and 16. The mode is 12. The separate calculation 4 × 3 also gives 12. In your hand the two answers may disagree.',
    stages: [
      [
        'Generate samples',
        'The paper samples multiple reasoning paths and aggregates final answers. The game supplies authored sample slips.',
      ],
      [
        'Group answers',
        '“12 stars” and “12” refer to the same count. Tally the output values and select the mode.',
      ],
      [
        'Verify',
        'Use the guest’s arithmetic to check the result. Agreement can repeat a common error.',
      ],
    ],
    refs: [['Self-Consistency · Wang et al.', 'https://arxiv.org/abs/2203.11171']],
  },
  reflect: {
    name: 'The Second Crossing',
    topic: 'Feedback and episodic reflection',
    rank: 'Advanced',
    cat: 'Michi',
    goal: 'Inspect a failed trip, write a narrow rule from its feedback, and apply it only when the next crossing matches.',
    story:
      'Yesterday’s scout returned with wet paws. The next cat can read its camp note, but the weather is allowed to change.',
    example:
      'On a loose-sand trail, the narrow wheels sink. The observation supports “use wide wheels on loose sand”. A dry paved lane does not require that change. Your route has different conditions.',
    stages: [
      ['Act and observe', 'A trial produces an environmental outcome and specific feedback.'],
      [
        'Write a reflection',
        'Preserve the observed condition and correction in a short episodic note.',
      ],
      [
        'Try again',
        'Recover the note on another attempt. Check the current conditions before reusing it. The game changes stored text; it does not train model weights.',
      ],
    ],
    refs: [['Reflexion · Shinn et al.', 'https://arxiv.org/abs/2303.11366']],
  },
  verify: {
    name: 'Starlight Proof Stand',
    topic: 'Process and outcome evaluation',
    rank: 'Advanced',
    cat: 'Koko',
    goal: 'Audit both steps on both scrolls. Choose the scroll whose derivation is supported.',
    story:
      'Two scribes may print the same answer. Koko can stamp the calculation that actually supports its conclusion.',
    example:
      'Five boxes × four stickers, then give away three. A correct scroll shows 5 × 4 = 20 and 20 − 3 = 17. A second scroll prints 17 after claiming 5 × 4 = 25. The final line alone hides the broken arithmetic.',
    stages: [
      [
        'Generate candidates',
        'Both scribes work on the same problem and print the same final result.',
      ],
      [
        'Label steps',
        'Check every equation against its inputs. A later legal subtraction can follow an earlier false statement.',
      ],
      [
        'Select the trace',
        'Choose a scroll with valid intermediate steps. This game has exact arithmetic labels; a learned process reward model can make mistakes.',
      ],
    ],
    refs: [
      ['Let’s Verify Step by Step · Lightman et al.', 'https://arxiv.org/abs/2305.20050'],
      [
        'OpenAI · Process supervision',
        'https://openai.com/index/improving-mathematical-reasoning-with-process-supervision/',
      ],
    ],
  },
};
