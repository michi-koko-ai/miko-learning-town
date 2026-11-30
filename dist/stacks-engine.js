const StackEngine = (() => {
  function lexical(q, doc) {
    return [...new Set(q)].filter((term) => doc.includes(term)).length;
  }
  function dot(q, doc) {
    return q.reduce((sum, n, i) => sum + n * doc[i], 0);
  }
  const byScore = (a, b) => b.score - a.score || a.id.localeCompare(b.id);
  function catalogs(c) {
    return [(doc) => lexical(c.tokens, doc[3]), (doc) => dot(c.vector, doc[4])].map((fn) =>
      c.docs.map((doc) => ({ id: doc[0], score: fn(doc) })).sort(byScore),
    );
  }
  function fusion(c) {
    return [...new Set([...c.left, ...c.right])]
      .map((id) => {
        const ranks = [c.left, c.right].map((list) => list.indexOf(id) + 1);
        return {
          id,
          ranks,
          score: ranks.reduce((sum, rank) => sum + (rank ? 1 / (c.constant + rank) : 0), 0),
        };
      })
      .sort(byScore);
  }
  function metrics(order, relevant) {
    const top = [...new Set(order)].slice(0, 2),
      hits = top.filter((id) => relevant.includes(id)).length,
      first = top.findIndex((id) => relevant.includes(id)) + 1;
    return {
      hits,
      first,
      total: relevant.length,
      recall: hits / relevant.length,
      rr: first ? 1 / first : 0,
    };
  }
  function fractionText(n, d) {
    if (!n) return '0';
    if (n === d) return '1';
    return n + '/' + d;
  }
  return { lexical, dot, catalogs, fusion, metrics, fractionText };
})();
if (typeof module === 'object' && module.exports) module.exports = StackEngine;
