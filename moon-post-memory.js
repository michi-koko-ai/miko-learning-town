/* Two post offices exchange immutable state snapshots. Each add has one writer and a fresh dot. */
const MoonPostMemory = (() => {
  const writers = ['Moon', 'Star'];
  const zero = () => [0, 0];
  const tick = (local, received = 0) => Math.max(local, received) + 1;
  const union = (a, b) => [...new Set([...a, ...b])].sort();
  const maximum = (a, b) => a.map((n, i) => Math.max(n, b[i]));
  function compare(a, b) {
    const left = a.every((n, i) => n <= b[i]);
    const right = b.every((n, i) => n <= a[i]);
    if (left && right) return 'equal';
    if (left) return 'ancestor';
    if (right) return 'descendant';
    return 'concurrent';
  }
  function advance(vector, writer) {
    const next = [...vector];
    next[writer] += 1;
    return next;
  }
  function write(register, writer, note, source) {
    const observed = register.reduce((v, n) => maximum(v, n.vector), zero());
    return [{ vector: advance(observed, writer), note, source }];
  }
  function registerJoin(a, b) {
    const values = new Map();
    for (const note of [...a, ...b]) {
      const key = note.vector.join(',');
      const old = values.get(key);
      if (old && (old.note !== note.note || old.source !== note.source))
        throw Error('Conflicting payloads for one version');
      values.set(key, note);
    }
    const notes = [...values.values()];
    return notes
      .filter((n) => !notes.some((other) => compare(n.vector, other.vector) === 'ancestor'))
      .sort((x, y) => x.vector[0] - y.vector[0] || x.vector[1] - y.vector[1]);
  }
  const emptySet = () => ({ live: [], seen: [] });
  function add(state, writer, value) {
    const prefix = writers[writer] + '.';
    const seq =
      Math.max(
        0,
        ...state.seen
          .filter((k) => k.startsWith(prefix))
          .map((k) => Number(k.slice(prefix.length))),
      ) + 1;
    const dot = prefix + seq;
    return {
      live: [...state.live, { dot, value }].sort((a, b) => a.dot.localeCompare(b.dot)),
      seen: union(state.seen, [dot]),
    };
  }
  function remove(state, value) {
    return { live: state.live.filter((e) => e.value !== value), seen: [...state.seen] };
  }
  function setJoin(a, b) {
    const left = new Map(a.live.map((e) => [e.dot, e.value]));
    const right = new Map(b.live.map((e) => [e.dot, e.value]));
    const live = [];
    for (const dot of union(left.keys(), right.keys())) {
      if (left.has(dot) && right.has(dot) && left.get(dot) !== right.get(dot))
        throw Error('Two payloads claim one add-dot');
      if (
        (left.has(dot) && right.has(dot)) ||
        (left.has(dot) && !b.seen.includes(dot)) ||
        (right.has(dot) && !a.seen.includes(dot))
      ) {
        live.push({ dot, value: left.get(dot) ?? right.get(dot) });
      }
    }
    return { live, seen: union(a.seen, b.seen) };
  }
  return {
    writers,
    zero,
    tick,
    maximum,
    compare,
    advance,
    write,
    registerJoin,
    emptySet,
    add,
    remove,
    setJoin,
  };
})();
if (typeof module !== 'undefined') module.exports = MoonPostMemory;
