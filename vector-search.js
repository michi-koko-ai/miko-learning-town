/* Positions are integer hundredths. Each squared-distance unit is 1/10000. */
const VectorSearch = (() => {
  const points = { E: [400, 0], A: [200, 0], C: [100, 0], B: [0, 300], N: [10, 0] };
  const edges = { E: ['A', 'B'], A: ['E', 'C'], C: ['A'], B: ['E', 'N'], N: ['B'] };
  const colors = { E: 'red', A: 'red', C: 'red', B: 'blue', N: 'blue' };
  function d2(a, b) {
    return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  }
  function exact(q, map, ids = Object.keys(map)) {
    return [...ids].sort((a, b) => d2(q, map[a]) - d2(q, map[b]) || (a < b ? -1 : a > b ? 1 : 0));
  }
  const distance = (units) => String(units / 10000);
  function layer(q, ef, { map = points, graph = edges, entry = 'E' } = {}) {
    if (!Number.isSafeInteger(ef) || ef < 1)
      throw Error('A positive integer search width is required');
    const distances = new Map();
    function measure(id) {
      if (!distances.has(id)) distances.set(id, d2(q, map[id]));
      return distances.get(id);
    }
    const sorted = (items) =>
      items.sort((a, b) => measure(a) - measure(b) || (a < b ? -1 : a > b ? 1 : 0));
    const seen = new Set([entry]),
      steps = [],
      expanded = [];
    let frontier = [entry],
      best = [entry];
    while (frontier.length) {
      const head = frontier.shift();
      if (measure(head) > measure(best.at(-1))) {
        steps.push({ kind: 'stop', head, frontier: [...frontier], best: [...best] });
        break;
      }
      const admitted = [],
        skipped = [];
      expanded.push(head);
      for (const n of graph[head]) {
        if (seen.has(n)) continue;
        seen.add(n);
        const score = measure(n);
        if (best.length < ef || score < measure(best.at(-1))) {
          admitted.push(n);
          frontier = sorted([...frontier, n]);
          best = sorted([...best, n]).slice(0, ef);
        } else skipped.push(n);
      }
      steps.push({
        kind: 'expand',
        head,
        admitted,
        skipped,
        frontier: [...frontier],
        best: [...best],
      });
    }
    return { candidates: best, expanded, steps, distanceEvaluations: distances.size };
  }
  const cells = { L: [-100, 0], R: [100, 0] },
    records = { P: [-80, 0], X: [1, 0] },
    iq = [-10, 0];
  function ivf(probes, q = iq) {
    if (!Number.isSafeInteger(probes) || probes < 1 || probes > 2)
      throw Error('Choose one or two lists');
    const lists = exact(q, cells).slice(0, probes);
    const assigned = Object.keys(records).filter((id) =>
      lists.includes(exact(records[id], cells)[0]),
    );
    return { lists, candidates: exact(q, records, assigned), visited: assigned.length };
  }
  function similarity(q, p, metric) {
    const inner = q[0] * p[0] + q[1] * p[1];
    if (metric === 'dot') return inner;
    if (metric !== 'cosine') throw Error('Unknown similarity');
    const denom = Math.hypot(...q) * Math.hypot(...p);
    if (!denom) throw Error('Zero vector cannot be normalized');
    return inner / denom;
  }
  function rerank(candidates, scores) {
    return [...new Set(candidates)].sort(
      (a, b) => scores[b] - scores[a] || (a < b ? -1 : a > b ? 1 : 0),
    );
  }
  function recall(candidates, oracle) {
    if (!oracle.length) return null;
    const hits = new Set(candidates);
    return oracle.filter((id) => hits.has(id)).length / oracle.length;
  }
  function fetchMemory(hit, canonical, scope) {
    if (!hit || hit.tenant !== scope || !Object.hasOwn(canonical, hit.id))
      return { state: 'unavailable' };
    const row = canonical[hit.id];
    if (row.tenant !== scope || row.deleted) return { state: 'unavailable' };
    if (row.revision !== hit.revision || row.model !== hit.model)
      return { state: 'stale', id: hit.id };
    return { state: 'fresh', id: hit.id, revision: row.revision, text: row.text };
  }
  return {
    points,
    edges,
    colors,
    d2,
    distance,
    exact,
    layer,
    ivf,
    cells,
    records,
    iq,
    similarity,
    rerank,
    recall,
    fetchMemory,
  };
})();
if (typeof module !== 'undefined') module.exports = VectorSearch;
