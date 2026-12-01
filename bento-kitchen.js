/* Deterministic single-server teaching schedules. Times and work are nonnegative integer units. */
const BentoKitchen = (() => {
  const lunch = [
    ['A1', 'A', 0, 8, 20],
    ['A2', 'A', 0, 1, 10],
    ['B1', 'B', 0, 1, 5],
    ['B2', 'B', 1, 1, 6],
    ['B3', 'B', 2, 1, 7],
    ['B4', 'B', 3, 1, 8],
  ].map(([id, tenant, arrival, work, deadline]) => ({ id, tenant, arrival, work, deadline }));
  function schedule(jobs, policy, quantum = { A: 2, B: 2 }) {
    if (!['fifo', 'drr'].includes(policy)) throw Error('Unknown service policy');
    const pending = jobs
      .map((job, order) => ({ ...job, order }))
      .sort((a, b) => a.arrival - b.arrival || a.order - b.order);
    if (new Set(pending.map((j) => j.id)).size !== pending.length) throw Error('Duplicate job ID');
    for (const j of pending) {
      if (
        !Number.isSafeInteger(j.arrival) ||
        j.arrival < 0 ||
        !Number.isSafeInteger(j.work) ||
        j.work <= 0 ||
        !Number.isSafeInteger(j.deadline)
      )
        throw Error('Invalid bento ticket');
      if (policy === 'drr' && (!Number.isSafeInteger(quantum[j.tenant]) || quantum[j.tenant] <= 0))
        throw Error('Every active kitchen needs a positive quantum');
    }
    const events = [],
      service = [],
      ready = new Map(),
      ring = [],
      active = new Set(),
      credit = new Map();
    let t = 0,
      next = 0;
    function serve(j) {
      const start = t;
      t += j.work;
      const r = {
        id: j.id,
        tenant: j.tenant,
        start,
        end: t,
        queueWait: start - j.arrival,
        met: t <= j.deadline,
        work: j.work,
      };
      service.push(r);
      events.push({ kind: 'served', ...r });
    }
    if (policy === 'fifo') {
      for (const j of pending) {
        t = Math.max(t, j.arrival);
        serve(j);
      }
      return { policy, events, service, finish: t };
    }
    function arrivals() {
      while (next < pending.length && pending[next].arrival <= t) {
        const j = pending[next++];
        if (!ready.has(j.tenant)) ready.set(j.tenant, []);
        ready.get(j.tenant).push(j);
        if (!active.has(j.tenant)) {
          active.add(j.tenant);
          ring.push(j.tenant);
          credit.set(j.tenant, 0);
        }
        events.push({ kind: 'arrived', at: j.arrival, id: j.id, tenant: j.tenant });
      }
    }
    while (next < pending.length || ring.length) {
      if (!ring.length) t = Math.max(t, pending[next].arrival);
      arrivals();
      const tenant = ring.shift(),
        line = ready.get(tenant);
      let balance = credit.get(tenant) + quantum[tenant];
      events.push({ kind: 'visit', at: t, tenant, balance });
      while (line.length && line[0].work <= balance) {
        const j = line.shift();
        balance -= j.work;
        serve(j);
        arrivals();
      }
      if (line.length) {
        credit.set(tenant, balance);
        ring.push(tenant);
        events.push({ kind: 'carry', at: t, tenant, balance, head: line[0].id });
      } else {
        credit.set(tenant, 0);
        active.delete(tenant);
        events.push({ kind: 'idle', at: t, tenant, balance: 0 });
      }
    }
    return { policy, events, service, finish: t };
  }
  function retry({ now, latestStart, retryAfter, backoff, jitter, remaining }) {
    if (
      ![now, latestStart, retryAfter, backoff, jitter, remaining].every(
        (v) => Number.isSafeInteger(v) && v >= 0,
      )
    )
      throw Error('Retry fixture uses nonnegative integer ticks');
    const at = now + Math.max(retryAfter, backoff) + jitter;
    return remaining === 0
      ? { action: 'stop', reason: 'retry budget exhausted' }
      : at > latestStart
        ? { action: 'stop', reason: 'dispatch deadline' }
        : { action: 'retry', at, remaining: remaining - 1 };
  }
  function gate({ tokens, capacity, refill, last, now, running, slots, price }) {
    if (now < last) throw Error('Gate clock moved backwards');
    const available = tokens.map((v, i) => Math.min(capacity[i], v + refill[i] * (now - last)));
    const names = ['request', 'input', 'output'],
      reasons = names.filter((_, i) => available[i] < price[i]);
    if (running >= slots) reasons.push('slot');
    return {
      ok: reasons.length === 0,
      reasons,
      available,
      after: reasons.length ? available : available.map((v, i) => v - price[i]),
    };
  }
  return { lunch, schedule, retry, gate };
})();
if (typeof module !== 'undefined') module.exports = BentoKitchen;
