/* Public, seeded teaching fixtures. Rational arithmetic preserves valid fractional branches. */
(() => {
  const operations = ['+', '−', '×', '÷'];
  function fraction(n, d = 1) {
    if (d === 0) return null;
    let a = Math.abs(n),
      b = Math.abs(d);
    while (b) {
      const tmp = b;
      b = a % b;
      a = tmp;
    }
    const gcd = a || 1,
      sgn = d < 0 ? -1 : 1;
    return { n: (n / gcd) * sgn, d: Math.abs(d / gcd) };
  }
  const show = (v) => (v.d === 1 ? String(v.n) : v.n + '/' + v.d);
  function calc(a, b, op) {
    if (op === '+') return fraction(a.n * b.d + b.n * a.d, a.d * b.d);
    if (op === '−') return fraction(a.n * b.d - b.n * a.d, a.d * b.d);
    if (op === '×') return fraction(a.n * b.n, a.d * b.d);
    if (op === '÷') return fraction(a.n * b.d, a.d * b.n);
    return null;
  }
  function combine(stones, i, j, op) {
    if (i === j || !stones[i] || !stones[j]) return null;
    const value = calc(stones[i], stones[j], op);
    return value ? [...stones.filter((_, k) => k !== i && k !== j), value] : null;
  }
  function solve(stones, target) {
    if (stones.length === 1) return stones[0].n === target * stones[0].d ? [] : null;
    for (let i = 0; i < stones.length; i++)
      for (let j = 0; j < stones.length; j++)
        if (i !== j)
          for (const op of operations) {
            const result = combine(stones, i, j, op);
            if (!result) continue;
            const next = solve(result, target);
            if (next) return [[i, j, op], ...next];
          }
    return null;
  }
  function random(seed) {
    let n = ((seed + 1) * 0x9e3779b1) >>> 0;
    return (limit) => {
      n ^= n << 13;
      n ^= n >>> 17;
      n ^= n << 5;
      return (n >>> 0) % limit;
    };
  }
  function shuffle(arr, draw) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = draw(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  const hazards = [
    {
      cue: 'slick planks',
      tool: 'grip boots',
      feedback: 'The scout slipped on slick planks. Grip boots held during the recovery test.',
    },
    {
      cue: 'deep puddles',
      tool: 'raft',
      feedback: 'The walking path flooded. A trial raft floated across the deep puddles.',
    },
    {
      cue: 'fallen branches',
      tool: 'detour map',
      feedback: 'Fallen branches blocked the lane. A marked detour took the scout around them.',
    },
  ];
  function make(id, seed) {
    const draw = random(seed);
    const base = { id, seed, won: false, msg: '', hints: 0 };
    if (id === 'search') {
      const [a, b, c, d] = [2 + draw(4), 2 + draw(5), 3 + draw(5), 1 + draw(4)];
      const values = shuffle([a, b, c, d], draw).map((n) => fraction(n));
      return {
        ...base,
        values,
        target: (a + b) * c - d,
        stones: values.slice(),
        stack: [],
        marks: null,
        firsts: [],
        chosen: [],
        op: '+',
        trail: [],
      };
    }
    const boxes = 5 + draw(6),
      each = 3 + draw(5),
      away = 1 + draw(5),
      total = boxes * each - away;
    if (id === 'chorus') {
      const majority = seed % 2 === 0 ? total : total + away,
        alternate = majority === total ? total + away : total;
      return {
        ...base,
        boxes,
        each,
        away,
        total,
        samples: shuffle([majority, majority, alternate, majority, total - 1], draw),
        bins: shuffle([majority, alternate, total - 1], draw),
        filed: Array(5).fill(null),
        pick: null,
        mode: null,
      };
    }
    if (id === 'reflect') {
      const incident = draw(3);
      return {
        ...base,
        incident,
        next: seed % 2 === 0 ? incident : (incident + 1 + draw(2)) % 3,
        failed: false,
        cue: '',
        tool: '',
        sealed: false,
      };
    }
    const wrong = boxes * each + 1 + draw(4),
      split = draw(2),
      idx = draw(2),
      valid = [
        [boxes + ' × ' + each + ' = ' + boxes * each, true],
        [boxes * each + ' − ' + away + ' = ' + total, true],
      ];
    // The second line sometimes has valid local arithmetic while violating the guest's original quantity.
    const bad = [
      [boxes + ' × ' + each + ' = ' + wrong, false],
      [wrong + ' − ' + (split ? wrong - total : away) + ' = ' + total, Boolean(split)],
    ];
    return {
      ...base,
      boxes,
      each,
      away,
      total,
      scrolls: idx ? [bad, valid] : [valid, bad],
      good: idx ? 1 : 0,
      votes: [null, null, null, null],
    };
  }
  function commit(s, msg) {
    s.won = true;
    s.msg = msg;
  }
  function search(s, a, v) {
    if (a === 'stone') {
      const i = Number(v);
      if (!s.stones[i]) return;
      if (s.chosen.includes(i)) s.chosen = s.chosen.filter((k) => k !== i);
      else if (s.chosen.length < 2) s.chosen.push(i);
      else s.msg = 'Two stones are selected. Tap one to put it back.';
    }
    if (a === 'op' && operations.includes(v)) s.op = v;
    if (a === 'combine') {
      const [i, j] = s.chosen;
      if (i === undefined || j === undefined)
        return void (s.msg = 'Choose a left stone and a right stone.');
      const next = combine(s.stones, i, j, s.op);
      if (!next)
        return void (s.msg = 'Division by zero cannot make a branch. Pick another operation.');
      const line =
        show(s.stones[i]) + ' ' + s.op + ' ' + show(s.stones[j]) + ' = ' + show(next.at(-1));
      if (!s.stack.length) {
        const sig = next.map(show).sort().join('|');
        if (!s.firsts.includes(sig)) s.firsts.push(sig);
      }
      s.stack.push(s.stones);
      s.stones = next;
      s.trail.push(line);
      s.chosen = [];
      s.msg = line + '.';
      if (next.length === 1) {
        if (next[0].n !== s.target * next[0].d)
          s.msg += ' This leaf misses the target. Backtrack or return to the trailhead.';
        else if (s.firsts.length < 2)
          s.msg +=
            ' This branch works! Bookmark it, then try a different opening before submitting.';
        else s.msg += ' Exact target reached. Submit your verified branch.';
      }
    }
    if (a === 'back' && s.stack.length) {
      s.stones = s.stack.pop();
      s.trail.pop();
      s.chosen = [];
      s.msg = 'Returned one move. Your other explored opening still counts.';
    }
    if (a === 'root') {
      s.stack = [];
      s.trail = [];
      s.stones = s.values.slice();
      s.chosen = [];
      s.msg = 'Back at the trailhead. Explore a different opening.';
    }
    if (a === 'mark') {
      s.marks = { stones: s.stones.slice(), stack: s.stack.slice(), trail: s.trail.slice() };
      s.msg = 'Lantern planted. This complete branch state can be restored.';
    }
    if (a === 'restore') {
      if (!s.marks) return void (s.msg = 'Plant a lantern on a branch first.');
      s.stones = s.marks.stones.slice();
      s.stack = s.marks.stack.slice();
      s.trail = s.marks.trail.slice();
      s.chosen = [];
      s.msg = 'The lantern restored the saved branch.';
    }
    if (a === 'hint') {
      const moves = solve(s.stones, s.target);
      s.hints++;
      s.msg =
        moves === null
          ? 'No continuation from these stones reaches the target. Try a saved branch.'
          : moves.length
            ? 'Trail clue · try ' +
              show(s.stones[moves[0][0]]) +
              ' ' +
              moves[0][2] +
              ' ' +
              show(s.stones[moves[0][1]]) +
              '.'
            : 'The current leaf already matches the target.';
    }
    if (a === 'submit') {
      const leaf = s.stones[0];
      if (s.stones.length !== 1 || leaf.n !== s.target * leaf.d)
        return void (s.msg = 'Use all four stones to reach the target before submitting.');
      if (s.firsts.length < 2)
        return void (s.msg = 'Preserve this branch, then explore a second distinct opening.');
      commit(
        s,
        'Trail verified exactly. You explored ' +
          s.firsts.length +
          ' distinct opening states and used ' +
          s.hints +
          ' trail clues.',
      );
    }
  }
  function chorus(s, a, v) {
    if (a === 'slip' && s.mode === null) {
      const i = Number(v);
      if (Number.isInteger(i) && i >= 0 && i < 5) s.pick = i;
    }
    if (a === 'bin' && s.mode === null && s.bins.includes(Number(v))) {
      if (s.pick === null) return void (s.msg = 'Pick a scout’s slip first.');
      if (s.samples[s.pick] !== Number(v))
        return void (s.msg =
          'That bin has a different answer value. Keep equivalent counts together.');
      s.filed[s.pick] = Number(v);
      s.pick = null;
      s.msg = 'One slip filed. Each scout gets one vote.';
    }
    if (a === 'mode' && s.bins.includes(Number(v))) {
      if (s.filed.includes(null))
        return void (s.msg = 'File all five slips before choosing the mode.');
      const n = s.filed.filter((x) => x === Number(v)).length;
      if (n < 3)
        return void (s.msg = 'Count the slips. This bin does not hold the most frequent answer.');
      s.mode = Number(v);
      s.msg = 'The chorus chose ' + s.mode + '. Now verify the guest’s order independently.';
    }
    if (a === 'audit' && s.mode !== null) {
      if (String(s.total) !== v.trim())
        return void (s.msg =
          'Read the original order. Multiply the number of boxes by the stars per box and subtract the gift.');
      commit(
        s,
        s.mode === s.total
          ? 'The verified order agrees with the sample majority.'
          : 'The majority repeated a mistake. The verified order gives ' + s.total + ' stars.',
      );
    }
  }
  function reflection(s, a, v) {
    const h = hazards[s.incident],
      n = hazards[s.next];
    if (a === 'baseline') {
      s.failed = true;
      s.msg = h.feedback;
    }
    if (!s.failed) return;
    if (a === 'cue' && hazards.some((x) => x.cue === v)) s.cue = v;
    if (a === 'tool' && hazards.some((x) => x.tool === v)) s.tool = v;
    if (a === 'seal') {
      if (s.cue !== h.cue || s.tool !== h.tool)
        return void (s.msg =
          'The log supports one conditional correction. Match the observed condition and the tested gear.');
      s.sealed = true;
      s.msg = 'Camp note saved. A fresh scout is approaching a crossing with ' + n.cue + '.';
    }
    if (a === 'cross' && s.sealed) {
      if (v !== n.tool)
        return void (s.msg =
          'This gear did not fit the new crossing. Read the current sign and inspect whether the camp note applies.');
      commit(
        s,
        s.next === s.incident
          ? 'The next scout reused the applicable note and crossed safely.'
          : 'The next crossing had a different condition. The scout checked the new sign and avoided overgeneralizing the old note.',
      );
    }
  }
  function verify(s, a, v) {
    if (a === 'label') {
      const [i, mark] = v.split('/');
      if (['0', '1', '2', '3'].includes(i) && ['valid', 'invalid'].includes(mark))
        s.votes[Number(i)] = mark === 'valid';
    }
    if (a === 'choose') {
      if (s.votes.includes(null))
        return void (s.msg = 'Stamp all four equations before choosing a scroll.');
      const lines = s.scrolls.flat();
      const missed = s.votes.findIndex((v, i) => v !== lines[i][1]);
      if (missed !== -1)
        return void (s.msg =
          'Recheck the arithmetic of scroll ' +
          (missed < 2 ? 'A' : 'B') +
          ', line ' +
          ((missed % 2) + 1) +
          '. Grade whether the equation itself is true.');
      if (Number(v) !== s.good)
        return void (s.msg =
          'Both scrolls print the same result. Choose the one that uses the order quantities and supports every step.');
      commit(
        s,
        'The printed totals matched, but one derivation contained an invalid equation. The supported scroll earns the seal.',
      );
    }
  }
  function act(s, a, v = '') {
    if (s.won) return;
    ({ search, chorus, reflect: reflection, verify })[s.id](s, a, v);
  }
  const api = { operations, hazards, make, act, solve, combine, show };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.TrialEngine = api;
})();
