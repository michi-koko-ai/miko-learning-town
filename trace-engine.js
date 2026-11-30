/* Timings and arrival order belong to the fictional Willow Pond request. */
const Observatory = (() => {
  const traceId = (index) => '4bf92f3577b34da6a3ce929d0e0e47' + index.toString(16).padStart(2, '0');
  const spanId = (index) => (0xa0 + index).toString(16).padStart(16, '0');
  const ref = (trace, span) => ({ traceId: traceId(trace), spanId: spanId(span) });
  function span(trace, index, name, start, end, extra = {}) {
    return {
      ...ref(trace, index),
      name,
      start,
      end,
      parentSpanId: index === 0 ? null : spanId(0),
      status: 'OK',
      links: [],
      attributes: {},
      arrives: end,
      ...extra,
    };
  }
  function observe(weather = 60, retry = 50) {
    const catalogEnd = 40 + retry,
      weatherEnd = 10 + weather,
      join = Math.max(catalogEnd, weatherEnd),
      elapsed = join + 34;
    const spans = [
      span(1, 0, 'agent.request', 0, elapsed),
      span(1, 1, 'plan', 0, 8),
      span(1, 2, 'spawn.two_readers', 8, 10, { attributes: { 'town.spawn.count': 2 } }),
      span(1, 3, 'catalog.attempt_1', 10, 30, {
        status: 'Error',
        arrives: 230,
        attributes: { 'town.retryable': true, 'town.attempt': 1 },
      }),
      span(1, 4, 'retry.backoff', 30, 40, { links: [ref(1, 3)] }),
      span(1, 5, 'catalog.attempt_2', 40, catalogEnd, {
        links: [ref(1, 4)],
        attributes: { 'town.attempt': 2 },
      }),
      span(1, 6, 'weather.read', 10, weatherEnd),
      span(1, 7, 'wait.all', 10, join, {
        links: [ref(1, 5), ref(1, 6)],
        attributes: { 'town.wait.mode': 'all', 'town.blocking': true },
      }),
      span(1, 8, 'synthesize', join, join + 32, { links: [ref(1, 7)] }),
      span(1, 9, 'respond', join + 32, elapsed),
    ];
    return {
      spans,
      join,
      elapsed,
      catalogEnd,
      weatherEnd,
      blocking:
        catalogEnd === weatherEnd ? 'both' : catalogEnd > weatherEnd ? 'catalog' : 'weather',
      sum: spans.slice(1).reduce((n, s) => n + s.end - s.start, 0),
    };
  }
  function batch() {
    return [40, 124, 70, 220, 90].map((duration, i) => {
      const child =
        i === 2
          ? span(i, 3, 'neighbor.note', 4, duration - 2, { links: [ref(1, 3)] })
          : span(i, 1, 'card.read', 2, duration - 2);
      const spans = i === 1 ? observe().spans : [span(i, 0, 'agent.request', 0, duration), child];
      return { id: 'T' + i, traceId: traceId(i), duration, spans };
    });
  }
  function head(traces = batch()) {
    return traces
      .filter((t) => [0, 2].includes(parseInt(t.traceId.slice(-2), 16) % 5))
      .map((t) => t.id);
  }
  function expose(slots, deadline) {
    const traces = batch();
    const rows = traces.map((t, i) => {
      const stored = i < slots;
      const seen = stored ? t.spans.filter((s) => s.arrives <= deadline) : [];
      const root = seen.find((s) => s.parentSpanId === null);
      return {
        id: t.id,
        stored,
        seen: seen.length,
        expected: t.spans.length,
        complete: seen.length === t.spans.length,
        rootMs: root ? root.end - root.start : null,
        rootStatus: root?.status ?? null,
        anyError: seen.some((s) => s.status === 'Error'),
      };
    });
    const picked = rows
      .filter((r) => r.complete)
      .sort((a, b) => Number(b.anyError) - Number(a.anyError) || b.rootMs - a.rootMs)
      .slice(0, 2)
      .map((r) => r.id);
    return { rows, picked, slots, deadline };
  }
  function sameSet(actual, expected) {
    return (
      actual.length === expected.length &&
      new Set(actual).size === actual.length &&
      expected.every((k) => actual.includes(k))
    );
  }
  function attr(key, value) {
    const field =
      typeof value === 'number'
        ? { intValue: String(value) }
        : typeof value === 'boolean'
          ? { boolValue: value }
          : { stringValue: value };
    return { key, value: field };
  }
  function otlp(ids) {
    const nano = (ms) => String(1735689600000000000n + BigInt(ms) * 1000000n);
    const spans = batch()
      .filter((t) => ids.includes(t.id))
      .flatMap((t) =>
        t.spans.map((s) => ({
          traceId: s.traceId,
          spanId: s.spanId,
          ...(s.parentSpanId ? { parentSpanId: s.parentSpanId } : {}),
          name: s.name,
          kind: 1,
          startTimeUnixNano: nano(s.start),
          endTimeUnixNano: nano(s.end),
          status: { code: s.status === 'Error' ? 2 : 1 },
          ...(s.links.length ? { links: s.links } : {}),
          attributes: Object.entries(s.attributes).map(([k, v]) => attr(k, v)),
        })),
      );
    return {
      resourceSpans: [
        {
          resource: {
            attributes: [
              attr('service.name', 'firefly-observatory'),
              attr('town.fixture', 'willow-pond-v1'),
            ],
          },
          scopeSpans: [{ scope: { name: 'miko.learning-town' }, spans }],
        },
      ],
    };
  }
  return { observe, batch, expose, head, otlp, ref, sameSet, spanId, traceId };
})();
if (typeof module === 'object' && module.exports) module.exports = Observatory;
