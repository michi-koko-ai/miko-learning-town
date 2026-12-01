const Clocktower = (() => {
  const book = typeof module === 'undefined' ? ClocktowerBook : require('./clocktower-book.js');
  const branches = { new_done: 'New seal first', old_done: 'Old command first' };
  function begin() {
    return { room: 'entry', visits: [], steps: [] };
  }
  function choices(s) {
    if (Object.hasOwn(branches, s.room)) {
      return s.visits.length === 2
        ? [{ command: 'proceed', label: 'Climb to the echo chamber', next: 'echo' }]
        : [
            {
              command: 'rewind',
              label: 'Rewind the clock and try the other delivery order',
              next: 'fork',
            },
          ];
    }
    return book[s.room].choices.filter(
      (c) =>
        s.room !== 'fork' ||
        !(
          (c.command === 'fence' && s.visits.includes('new_done')) ||
          (c.command === 'old' && s.visits.includes('old_done'))
        ),
    );
  }
  function act(s, command) {
    const c = choices(s).find((option) => option.command === command);
    if (!c) return null;
    const from = s.room;
    s.room = c.next;
    if (Object.hasOwn(branches, s.room) && !s.visits.includes(s.room)) s.visits.push(s.room);
    s.steps.push(command);
    return {
      from,
      command,
      to: c.next,
      result: c.result || { status: command },
      state: book[s.room].state,
    };
  }
  function replay(commands) {
    const s = begin(),
      log = [];
    if (!Array.isArray(commands)) return { s, log };
    for (const command of commands) {
      const receipt = act(s, command);
      if (!receipt) return { s: begin(), log: [] };
      log.push(receipt);
    }
    return { s, log };
  }
  return { book, branches, begin, choices, act, replay };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Clocktower;
