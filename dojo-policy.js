/* A categorical, one-split decision tree and an independent crossing tool host. */
const RainDojo = (() => {
  const actions = ['inspect', 'ferry', 'bridge'];
  const charms = ['bamboo', 'blossom', 'cloud'];
  const boards = ['unknown', 'open', 'closed'];
  const guide = { unknown: 'inspect', open: 'ferry', closed: 'bridge' };
  const schoolCards = [
    { charm: 'bamboo', board: 'unknown', action: 'inspect' },
    { charm: 'blossom', board: 'open', action: 'ferry' },
    { charm: 'cloud', board: 'closed', action: 'bridge' },
  ];
  const repairCard = { charm: 'blossom', board: 'unknown', action: 'inspect' };
  const visitors = [
    { name: 'Pip', charm: 'blossom', river: 'closed' },
    { name: 'Fig', charm: 'cloud', river: 'open' },
  ];
  function counts(cards) {
    return actions.map((action) => cards.filter((c) => c.action === action).length);
  }
  function majority(cards) {
    const ns = counts(cards);
    return actions[ns.indexOf(Math.max(...ns))];
  }
  function entropy(cards) {
    return counts(cards).reduce((bits, n) => {
      const p = n / cards.length;
      return n ? bits - p * Math.log2(p) : bits;
    }, 0);
  }
  function fit(cards) {
    if (
      !cards.length ||
      cards.some(
        (c) =>
          !charms.includes(c.charm) || !boards.includes(c.board) || !actions.includes(c.action),
      )
    )
      throw Error('Use a labeled dojo card.');
    const splits = ['charm', 'board'].map((feature) => {
      const values = feature === 'charm' ? charms : boards;
      const leaves = {};
      let remaining = 0;
      for (const value of values) {
        const group = cards.filter((card) => card[feature] === value);
        if (group.length) {
          remaining += (group.length / cards.length) * entropy(group);
          leaves[value] = majority(group);
        }
      }
      return { feature, gain: entropy(cards) - remaining, leaves };
    });
    // Both features can explain the original cards. The tie goes to the first candidate.
    const best = splits[1].gain > splits[0].gain + 1e-12 ? splits[1] : splits[0];
    return {
      feature: best.feature,
      leaves: best.leaves,
      fallback: majority(cards),
      scores: splits.map(({ feature, gain }) => ({ feature, gain })),
    };
  }
  function propose(model, input) {
    return model.leaves[input[model.feature]] ?? model.fallback;
  }
  // These five pairs are reserved before training. The repair pair also stays out of this score.
  function evaluate(model) {
    const reserved = [...schoolCards, repairCard];
    return boards.flatMap((board) =>
      charms
        .filter((charm) => !reserved.some((c) => c.charm === charm && c.board === board))
        .map((charm) => {
          const predicted = propose(model, { board, charm });
          return {
            board,
            charm,
            predicted,
            expected: guide[board],
            correct: predicted === guide[board],
          };
        }),
    );
  }
  function guest(index) {
    return { ...visitors[index], board: 'unknown', turns: 0, crossing: null, log: [] };
  }
  function execute(g, action) {
    if (g.crossing || g.turns >= 2)
      return { kind: 'stopped', detail: 'The runtime ended this trip.' };
    g.turns++;
    let event;
    if (!actions.includes(action)) event = { kind: 'denied', detail: 'Unknown crossing tool.' };
    else if (action === 'inspect') {
      g.board = g.river;
      event = { kind: 'observed', detail: g.board };
    } else if (g.board === 'unknown')
      event = { kind: 'denied', detail: 'Read the river board before sending the guest.' };
    else if (action === 'ferry' && g.board === 'closed')
      event = { kind: 'denied', detail: 'The ferry is closed.' };
    else {
      g.crossing = action;
      event = { kind: 'crossed', detail: action };
    }
    g.log.push({ turn: g.turns, action, ...event });
    return event;
  }
  function initial() {
    return {
      phase: 'classroom',
      cards: schoolCards.map((c) => ({ ...c })),
      model: null,
      practice: guest(0),
      runner: null,
      round: 0,
      pending: null,
      prediction: null,
      runs: [],
      moves: [],
    };
  }
  function move(s, type, value) {
    if (s.phase === 'classroom' && type === 'fit') {
      s.model = fit(s.cards);
      s.phase = 'practice';
    } else if (s.phase === 'practice' && type === 'try') {
      const g = s.practice;
      const action = propose(s.model, g);
      execute(g, action);
      s.phase = 'repair';
    } else if (s.phase === 'repair' && type === 'label' && value === repairCard.action) {
      s.cards.push({ ...repairCard });
      s.model = fit(s.cards);
      s.phase = 'ready';
    } else if (s.phase === 'ready' && type === 'start') {
      s.runner = guest(s.round);
      s.phase = 'predict';
    } else if (s.phase === 'predict' && type === 'predict' && actions.includes(value)) {
      s.prediction = value;
      s.pending = propose(s.model, s.runner);
      s.phase = 'dispatch';
    } else if (s.phase === 'dispatch' && type === 'dispatch') {
      const event = execute(s.runner, s.pending);
      if (event.kind === 'observed') {
        s.phase = 'predict';
      } else if (event.kind === 'crossed') {
        s.runs.push({
          name: s.runner.name,
          charm: s.runner.charm,
          river: s.runner.river,
          crossing: s.runner.crossing,
          log: s.runner.log.map((x) => ({ ...x })),
        });
        s.phase = 'arrival';
      } else throw Error('Trained policy could not finish its crossing.');
      s.pending = null;
    } else if (s.phase === 'arrival' && type === 'next') {
      if (s.round === 0) {
        s.round++;
        s.phase = 'ready';
      } else s.phase = 'ticket';
    } else if (s.phase === 'ticket' && type === 'graduate' && value === 'guard') {
      s.phase = 'won';
    } else return false;
    s.moves.push(value === undefined ? { type } : { type, value });
    return true;
  }
  function replay(moves) {
    const s = initial();
    if (Array.isArray(moves))
      for (const m of moves) if (!m || !move(s, m.type, m.value)) return initial();
    return s;
  }
  return {
    actions,
    charms,
    boards,
    guide,
    schoolCards,
    repairCard,
    visitors,
    fit,
    propose,
    evaluate,
    guest,
    execute,
    initial,
    move,
    replay,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = RainDojo;
