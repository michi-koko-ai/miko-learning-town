/* Build paper strips from role-labelled message cards and check the assembled bytes against the pinned print. */
const Origami = (() => {
  const tapes = typeof module === 'undefined' ? OrigamiTapes : require('./origami-tapes.js');
  const cards = tapes.zephyr.history.messages;
  const crossings = [
    {
      name: 'Bell Gate',
      model: 'zephyr',
      target: 'start',
      task: 'Start a fresh assistant reply after “Plum Pier.”',
      lanes: ['history', 'draft_closed', 'start'],
    },
    {
      name: 'Ink Gate',
      model: 'mistral',
      target: 'start',
      task: 'Start the reply with exactly the Mistral input IDs. Count the beginning tokens.',
      lanes: ['extra', 'start', 'continue'],
    },
    {
      name: 'Moon Gate',
      model: 'zephyr',
      target: 'continue',
      task: 'Continue the unfinished assistant sentence “One ticket for”.',
      lanes: ['continue', 'draft_new', 'draft_closed'],
    },
  ];
  function ink(model, mode) {
    return mode === 'extra'
      ? tapes[model].start.encoded_with_extra_specials
      : tapes[model][mode].ids;
  }
  function sameIds(a, b) {
    return a.length === b.length && a.every((id, i) => id === b[i]);
  }
  function segment(model, card) {
    if (model === 'zephyr') return '<|' + card.role + '|>\n' + card.content + '</s>\n';
    if (model === 'mistral')
      return card.role === 'user'
        ? ' [INST] ' + card.content + ' [/INST]'
        : ' ' + card.content + '</s>';
    throw Error('Choose an installed print block.');
  }
  function print(model, order) {
    return (model === 'mistral' ? '<s>' : '') + order.map((i) => segment(model, cards[i])).join('');
  }
  function begin() {
    return { phase: 'sort', order: [], block: 'zephyr', seals: [], gate: 0, lane: 1, moves: [] };
  }
  function play(s, m) {
    if (!m || typeof m !== 'object') return false;
    const { type, value } = m;
    if (s.phase === 'sort' && type === 'place') {
      if (!Number.isInteger(value) || !cards[value] || s.order.includes(value)) return false;
      s.order.push(value);
    } else if (s.phase === 'sort' && type === 'lift' && s.order.length) {
      s.order.pop();
    } else if (s.phase === 'sort' && type === 'launch') {
      if (print('zephyr', s.order) !== tapes.zephyr.history.serialized) return false;
      s.phase = 'bows';
    } else if (s.phase === 'bows' && type === 'stamp') {
      const history = print(s.block, s.order);
      const endings = { open: '<|assistant|>\n', fold: '</s>', leave: '' };
      if (
        !Object.hasOwn(endings, value) ||
        history + endings[value] !== tapes[s.block].start.serialized
      )
        return false;
      s.seals.push(s.block);
      if (s.block === 'zephyr') s.block = 'mistral';
      else s.phase = 'encode';
    } else if (s.phase === 'encode' && type === 'encode') {
      const ref = tapes.mistral.start;
      const tokens =
        value === 'direct' ? ref.ids : value === 'extra' ? ref.encoded_with_extra_specials : null;
      if (!tokens || !sameIds(tokens, ref.ids)) return false;
      s.phase = 'continue';
    } else if (s.phase === 'continue' && type === 'finish') {
      if (
        !['draft_new', 'draft_closed', 'continue'].includes(value) ||
        !sameIds(ink('zephyr', value), tapes.zephyr.continue.ids)
      )
        return false;
      s.phase = 'sail';
    } else if (s.phase === 'sail' && type === 'steer') {
      if (!Number.isInteger(value) || value < 0 || value > 2 || s.lane === value) return false;
      s.lane = value;
    } else if (s.phase === 'sail' && type === 'cross') {
      const gate = crossings[s.gate];
      if (!sameIds(ink(gate.model, gate.lanes[s.lane]), ink(gate.model, gate.target))) return false;
      if (++s.gate === crossings.length) s.phase = 'done';
    } else return false;
    s.moves.push(
      ['place', 'stamp', 'encode', 'finish', 'steer'].includes(type) ? { type, value } : { type },
    );
    return true;
  }
  function replay(moves) {
    const s = begin();
    if (!Array.isArray(moves)) return s;
    for (const move of moves) if (!play(s, move)) return begin();
    return s;
  }
  return { cards, tapes, crossings, ink, segment, print, begin, play, replay };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Origami;
