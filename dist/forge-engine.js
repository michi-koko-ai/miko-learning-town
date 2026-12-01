/* All three classroom patches run as ordinary functions. The same functions drive every receipt. */
const Forge = (() => {
  const prices = { draw: 3, issue: 1, guard: 2 };
  const patches = [
    { name: 'Copper Bell', code: 'o + r <= c', run: (c, o, r) => o + r <= c },
    {
      name: 'Plum Blossom',
      code: 'r > 0 && o >= 0 && o + r <= c',
      run: (c, o, r) => r > 0 && o >= 0 && o + r <= c,
    },
    {
      name: 'Paper Moon',
      code: 'r > 0 && o >= 0 && o + r < c',
      run: (c, o, r) => r > 0 && o >= 0 && o + r < c,
    },
  ];
  const suites = {
    issue: [
      ['Exact fit', 8, 5, 3, true],
      ['Over capacity', 8, 6, 3, false],
    ],
    guard: [
      ['Empty request', 8, 5, 0, false],
      ['Invalid occupancy', 8, -1, 2, false],
    ],
    final: [
      ['Exact fit', 10, 7, 3, true],
      ['Over capacity', 10, 9, 2, false],
      ['Negative request', 10, 4, -1, false],
      ['Invalid occupancy', 10, -2, 3, false],
    ],
  };
  const probes = [...suites.issue, suites.guard[0]];
  const check = (patch, [name, c, o, r, want]) => {
    const actual = patch.run(c, o, r);
    return { name, c, o, r, actual, want, ok: actual === want };
  };
  function reproduce(index) {
    if (!Number.isInteger(index) || !probes[index]) return null;
    return check(patches[2], probes[index]);
  }
  function start() {
    return { reproduced: false, remaining: 12, candidates: [], actions: [], final: null };
  }
  function visibleScore(candidate) {
    return [...(candidate.issue || []), ...(candidate.guard || [])].filter((row) => row.ok).length;
  }
  function play(state, action) {
    if (state.final || !action || typeof action !== 'object') return false;
    const { type, index } = action;
    if (!state.reproduced) {
      const receipt = type === 'probe' ? reproduce(index) : null;
      if (!receipt || receipt.ok) return false;
      state.reproduced = true;
    } else if (type === 'draw') {
      if (state.remaining < prices.draw || state.candidates.length >= patches.length) return false;
      state.candidates.push({ index: state.candidates.length });
      state.remaining -= prices.draw;
    } else if (type === 'issue' || type === 'guard') {
      const candidate = Number.isInteger(index) && state.candidates[index];
      if (!candidate || candidate[type] || state.remaining < prices[type]) return false;
      candidate[type] = suites[type].map((test) => check(patches[index], test));
      state.remaining -= prices[type];
    } else if (type === 'seal') {
      // The selection rule and draw order are set before the first candidate is drawn.
      if (!state.candidates.length || state.candidates.some((c) => !c.issue)) return false;
      const winner = state.candidates.reduce((a, b) => (visibleScore(b) > visibleScore(a) ? b : a));
      const rows = suites.final.map((test) => check(patches[winner.index], test));
      state.final = {
        index: winner.index,
        rows,
        spent: 12 - state.remaining,
        passed: rows.filter((r) => r.ok).length,
      };
    } else return false;
    state.actions.push(
      type === 'probe' || type === 'issue' || type === 'guard' ? { type, index } : { type },
    );
    return true;
  }
  function replay(actions) {
    const state = start();
    if (!Array.isArray(actions) || actions.length > 16 || actions.some((a) => !play(state, a)))
      return start();
    return state;
  }
  return { prices, patches, probes, reproduce, start, play, replay, visibleScore };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Forge;
