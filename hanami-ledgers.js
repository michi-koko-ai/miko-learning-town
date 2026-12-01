/* Two independent picnic shops. A coordinator can lose a reply without changing the shop receipt. */
const HanamiLedgers = (() => {
  const shops = ['bento', 'ferry'];
  function start({ bento = 3, ferry = 2 } = {}) {
    if (![bento, ferry].every((n) => Number.isSafeInteger(n) && n >= 0))
      throw Error('Use nonnegative shop capacities.');
    return {
      shops: { bento: { capacity: bento, orders: {} }, ferry: { capacity: ferry, orders: {} } },
      journal: { planned: [], confirmed: [], undone: [], closed: false, outcome: null },
    };
  }
  function occupied(shop) {
    return Object.values(shop.orders).reduce((n, r) => n + (r.state === 'held' ? r.qty : 0), 0);
  }
  function keyFor(shop) {
    return 'picnic-' + shop;
  }
  function change(shop, key, qty, verb) {
    if (
      !Number.isSafeInteger(qty) ||
      qty < 1 ||
      typeof key !== 'string' ||
      !key.length ||
      !['release', 'reserve'].includes(verb)
    )
      return { status: 'invalid' };
    const r = Object.hasOwn(shop.orders, key) ? shop.orders[key] : null;
    if (r && r.qty !== qty) return { status: 'intent_conflict' };
    const receipt = 'slip-' + key;
    if (verb === 'release') {
      if (r?.state === 'cancelled') return { status: 'already_released', receipt };
      // A cancellation recorded before a delayed forward call protects this same logical order.
      shop.orders = { ...shop.orders, [key]: { qty, state: 'cancelled', receipt } };
      return { status: r ? 'released' : 'cancelled_before_arrival', receipt };
    }
    if (r?.state === 'cancelled') return { status: 'order_closed', receipt };
    if (r?.state === 'held') return { status: 'already_held', receipt };
    if (occupied(shop) + qty > shop.capacity) return { status: 'sold_out' };
    shop.orders = { ...shop.orders, [key]: { qty, state: 'held', receipt } };
    return { status: 'held', receipt };
  }
  function plan(s, shop) {
    const j = s.journal;
    if (j.closed || j.outcome || !shops.includes(shop) || j.planned.includes(shop)) return false;
    if (shop === 'ferry' && !j.confirmed.includes('bento')) return false;
    j.planned.push(shop);
    return true;
  }
  function send(s, shop, { loseReply = false, offline = false } = {}) {
    const j = s.journal;
    if (j.closed || j.outcome || !j.planned.includes(shop)) return { status: 'unplanned' };
    if (offline) return { status: 'timeout' };
    const response = change(s.shops[shop], keyFor(shop), 2, 'reserve');
    if (loseReply) return { status: 'timeout' };
    if (['held', 'already_held'].includes(response.status) && !j.confirmed.includes(shop))
      j.confirmed.push(shop);
    return response;
  }
  function stop(s) {
    if (s.journal.closed || s.journal.outcome) return false;
    s.journal.outcome = 'cancelling';
    return true;
  }
  function undo(s, { loseReply = false, offline = false } = {}) {
    const j = s.journal;
    if (j.outcome !== 'cancelling' || j.closed) return { status: 'not_cancelling' };
    const next = j.planned
      .slice()
      .reverse()
      .find((k) => !j.undone.includes(k));
    if (!next) return { status: 'all_releases_observed' };
    if (offline) return { status: 'timeout', shop: next };
    const result = change(s.shops[next], keyFor(next), 2, 'release');
    if (loseReply) return { status: 'timeout', shop: next };
    if (['released', 'already_released', 'cancelled_before_arrival'].includes(result.status))
      j.undone.push(next);
    return { ...result, shop: next };
  }
  function finish(s) {
    const j = s.journal;
    if (j.closed) return j.outcome;
    if (j.outcome === 'cancelling' && j.undone.length === j.planned.length) {
      j.closed = true;
      j.outcome = 'cancelled';
    } else if (!j.outcome && shops.every((k) => j.confirmed.includes(k))) {
      j.closed = true;
      j.outcome = 'booked';
    }
    return j.closed ? j.outcome : 'pending';
  }
  return { shops, start, occupied, keyFor, change, plan, send, stop, undo, finish };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = HanamiLedgers;
