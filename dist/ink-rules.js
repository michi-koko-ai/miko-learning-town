const InkDungeon = (() => {
  const book = typeof module === 'undefined' ? InkScores : require('./ink-scores.js');
  const lenses = ['plain', 'call', 'result'];
  const names = { plain: 'Bare page', call: 'Empty call', result: 'Answered call' };
  const rooms = [
    {
      id: 'seal',
      name: 'The inkcap’s seal press',
      enemy: 'Little Inkcap',
      threshold: 1,
      goal: 'Decide whether a lookup teaches the model the secret number on Koko’s peach envelope.',
    },
    {
      id: 'red',
      name: 'The origami echo pool',
      enemy: 'Paper Echo',
      threshold: 0.2,
      goal: 'Catch a false win. The tool call itself already names the color of the lantern.',
    },
    {
      id: 'name',
      name: 'The violet dragon library',
      enemy: 'Ink Dragon',
      threshold: 0.75,
      goal: 'A correct answer improves prediction. Decide whether the improvement is large enough to spend a page on it.',
    },
  ];
  function loss(score) {
    return score.tokenNll.reduce((n, v, i) => n + book.weights[i] * v, 0);
  }
  function compare(card) {
    const plain = loss(card.scores.plain),
      call = loss(card.scores.call),
      result = loss(card.scores.result);
    return {
      plain,
      call,
      result,
      best: plain <= call ? 'plain' : 'call',
      gain: Math.min(plain, call) - result,
    };
  }
  function kept(threshold) {
    return book.cards.filter((c) => compare(c).gain >= threshold).map((c) => c.id);
  }
  function initial() {
    return {
      floor: 0,
      stage: 'hunt',
      seen: [],
      lens: null,
      decisions: [],
      threshold: null,
      moves: [],
    };
  }
  function cardAt(s) {
    return book.cards.find((c) => c.id === rooms[s.floor].id);
  }
  function move(s, cmd, value) {
    const room = rooms[s.floor],
      c = compare(cardAt(s));
    if (
      ['hunt', 'baseline', 'judge'].includes(s.stage) &&
      cmd === 'lens' &&
      lenses.includes(value)
    ) {
      if (s.lens === value) return false;
      s.lens = value;
      if (!s.seen.includes(value)) s.seen.push(value);
      if (s.stage === 'hunt' && s.seen.length === 3) s.stage = 'baseline';
    } else if (s.stage === 'baseline' && cmd === 'baseline' && value === c.best) {
      s.stage = 'judge';
    } else if (
      s.stage === 'judge' &&
      cmd === 'judge' &&
      value === (c.gain >= room.threshold ? 'keep' : 'skip')
    ) {
      s.decisions.push({
        id: room.id,
        best: c.best,
        gain: c.gain,
        threshold: room.threshold,
        choice: value,
      });
      s.stage = 'stairs';
    } else if (s.stage === 'stairs' && cmd === 'descend') {
      if (s.floor === rooms.length - 1) {
        s.stage = 'shelf';
        s.threshold = 0.25;
      } else {
        s.floor++;
        s.stage = 'hunt';
        s.seen = [];
        s.lens = null;
      }
    } else if (
      s.stage === 'shelf' &&
      cmd === 'dial' &&
      [0.25, 1, 2].includes(value) &&
      s.threshold !== value
    )
      s.threshold = value;
    else if (s.stage === 'shelf' && cmd === 'bind' && kept(s.threshold).length === 3)
      s.stage = 'audit';
    else if (s.stage === 'audit' && cmd === 'trust' && value === 'verify') s.stage = 'won';
    else return false;
    s.moves.push(value === undefined ? { cmd } : { cmd, value });
    return true;
  }
  function replay(moves) {
    const s = initial();
    if (Array.isArray(moves))
      for (const m of moves) if (!m || !move(s, m.cmd, m.value)) return initial();
    return s;
  }
  return { book, lenses, names, rooms, loss, compare, kept, initial, cardAt, move, replay };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = InkDungeon;
