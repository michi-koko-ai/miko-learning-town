/* Replay accepted player moves so an interrupted shift resumes at the same kettle. */
const TeaShift = (() => {
  const model = typeof module === 'undefined' ? TeaModel : require('./tea-model.js');
  const slips = [
    'plum kettle ready',
    'mint kettle empty',
    'plum kettle ready',
    'mint kettle ready',
  ];
  const days = [
    { name: 'Morning bell', flavor: 'plum', cups: 0, ticket: 'TEA-01' },
    { name: 'Afternoon bell', flavor: 'plum', cups: 1, ticket: 'TEA-02' },
    { name: 'Lantern bell', flavor: 'yuzu', cups: 1, ticket: 'TEA-03' },
  ];
  const prefix = ['plum', 'kettle'];
  function start() {
    return {
      phase: 'window',
      width: 1,
      additions: [],
      day: 0,
      observation: null,
      served: [],
      actions: [],
    };
  }
  function forecast(s) {
    const flavor = s.phase === 'counter' ? days[s.day].flavor : 'plum';
    return model.tally(
      model.menuBook.concat(s.additions.map((i) => slips[i])),
      [flavor, prefix[1]],
      s.width,
    );
  }
  function move(s, a) {
    if (!a || typeof a.type !== 'string') return false;
    const { type, value } = a;
    let action = { type };
    if (s.phase === 'window' && type === 'predict') {
      if (forecast(s)[0]?.token !== value) return false;
      action = { type, value };
      if (s.width === 1) s.width = 2;
      else s.phase = 'book';
    } else if (s.phase === 'book' && type === 'add') {
      if (
        !Number.isInteger(value) ||
        !slips[value] ||
        s.additions.includes(value) ||
        s.additions.length >= 2
      )
        return false;
      s.additions.push(value);
      action = { type, value };
    } else if (s.phase === 'book' && type === 'erase' && s.additions.length) {
      s.additions = [];
    } else if (s.phase === 'book' && type === 'train') {
      const rows = forecast(s);
      if (s.additions.length !== 2 || rows[0]?.token !== 'ready' || rows[0].count <= rows[1].count)
        return false;
      s.phase = 'counter';
    } else if (s.phase === 'counter' && type === 'read' && !s.observation) {
      s.observation = model.serve(days[s.day], 'read_kettle');
    } else if (s.phase === 'counter' && s.observation && (type === 'pour' || type === 'empty')) {
      const day = days[s.day];
      if ((type === 'empty') !== (s.observation.cups === 0)) return false;
      const result =
        type === 'pour'
          ? model.serve(day, 'pour')
          : { kind: 'sold out', flavor: day.flavor, cups: 0 };
      if (!result) return false;
      s.served.push({
        ticket: day.ticket,
        flavor: day.flavor,
        prediction: forecast(s)[0]?.token ?? null,
        seen: s.observation.cups,
        result,
      });
      s.day++;
      s.observation = null;
      if (s.day === days.length) s.phase = 'done';
    } else return false;
    s.actions.push(action);
    return true;
  }
  function replay(actions) {
    const state = start();
    if (!Array.isArray(actions)) return state;
    for (const a of actions) if (!move(state, a)) return start();
    return state;
  }
  return { slips, days, start, forecast, move, replay };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = TeaShift;
