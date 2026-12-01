/* A classroom adapter for two local pottery tools and the Responses SSE function-call events. */
const KoiStream = (() => {
  // This parser consumes the event, data and comment subset needed for our byte fixtures.
  // Reconnect IDs and network retries belong to the HTTP client.
  function reader(onFrame) {
    const decoder = new TextDecoder();
    let pending = '',
      event = '',
      data = [],
      afterCR = false,
      ended = false;
    function line(value) {
      if (value === '') {
        if (data.length) onFrame({ event: event || 'message', data: data.join('\n') });
        event = '';
        data = [];
        return;
      }
      const split = value.indexOf(':');
      const field = split === -1 ? value : value.slice(0, split);
      const content = split === -1 ? '' : value.slice(split + 1).replace(/^ /, '');
      if (field === 'event') event = content;
      if (field === 'data') data.push(content);
    }
    function consume(chars) {
      for (const ch of chars) {
        if (ch === '\n' && afterCR) {
          afterCR = false;
          continue;
        }
        afterCR = ch === '\r';
        if (afterCR || ch === '\n') {
          line(pending);
          pending = '';
        } else pending += ch;
      }
    }
    return {
      push(bytes) {
        if (ended) throw Error('The byte stream is closed');
        consume(decoder.decode(bytes, { stream: true }));
      },
      end() {
        if (!ended) consume(decoder.decode());
        ended = true;
        // A final event without a blank line is discarded at EOF.
        pending = '';
        event = '';
        data = [];
      },
    };
  }
  const label = 'glaze_label',
    lamp = 'set_display_lamp';
  function valid(name, args) {
    if (!args || typeof args !== 'object' || Array.isArray(args) || Object.keys(args).length !== 1)
      return false;
    return name === label
      ? typeof args.text === 'string' && args.text.trim().length > 0 && args.text.length <= 40
      : name === lamp && ['amber', 'mint', 'rose'].includes(args.color);
  }
  function insist(test, message) {
    if (!test) throw Error(message);
  }
  function attempt(id) {
    const calls = new Map(),
      warnings = [],
      late = [];
    let responseId = null,
      status = 'open',
      fault = '';
    function accept(e) {
      if (status !== 'open') {
        late.push(e.type);
        return;
      }
      try {
        if (e.type === 'error') {
          status = 'failed';
          return;
        }
        if (e.type === 'response.created') {
          insist(!responseId && e.response?.id, 'The response needs a fresh identity');
          responseId = e.response.id;
          return;
        }
        insist(responseId, 'A response must start first');
        const item = e.item,
          type = e.type;
        if (['response.completed', 'response.failed', 'response.incomplete'].includes(type)) {
          insist(e.response?.id === responseId, 'Terminal belongs to another response');
          if (type === 'response.completed') {
            insist(
              [...calls.values()].every((c) => c.phase === 'sealed'),
              'A tool item is missing its final seal',
            );
            status = 'completed';
          } else status = type.slice(9);
          return;
        }
        if (type === 'response.output_item.added') {
          if (item?.type !== 'function_call') return;
          insist(
            item.id &&
              item.call_id &&
              Number.isInteger(e.output_index) &&
              e.output_index >= 0 &&
              typeof item.arguments === 'string' &&
              !calls.has(item.id) &&
              ![...calls.values()].some(
                (c) => c.index === e.output_index || c.link === item.call_id,
              ),
            'A call identity is missing or already in use',
          );
          calls.set(item.id, {
            item: item.id,
            link: item.call_id,
            name: item.name,
            index: e.output_index,
            raw: item.arguments,
            phase: 'collecting',
            args: null,
          });
          return;
        }
        if (type === 'response.output_item.done' && item?.type !== 'function_call') return;
        if (
          ![
            'response.function_call_arguments.delta',
            'response.function_call_arguments.done',
            'response.output_item.done',
          ].includes(type)
        ) {
          warnings.push(type);
          return;
        }
        const c = calls.get(e.item_id || item?.id);
        insist(c && c.index === e.output_index, 'This shard belongs to a different pot');
        if (type === 'response.output_item.done') {
          insist(
            c.phase === 'validated' &&
              item.call_id === c.link &&
              item.name === c.name &&
              item.arguments === c.raw,
            'Final item disagrees with its validated call',
          );
          c.phase = 'sealed';
          return;
        }
        insist(c.phase === 'collecting', 'The argument buffer has already closed');
        if (type === 'response.function_call_arguments.delta') {
          insist(typeof e.delta === 'string', 'Argument deltas carry text');
          c.raw += e.delta;
          return;
        }
        insist(c.raw === e.arguments, 'The final arguments disagree with the joined shards');
        c.args = JSON.parse(c.raw);
        insist(valid(c.name, c.args), 'The complete arguments do not fit this pottery tool');
        c.phase = 'validated';
      } catch (err) {
        status = 'protocol_error';
        fault = err.message;
      }
    }
    return {
      id,
      calls,
      warnings,
      late,
      accept,
      get status() {
        return status;
      },
      get fault() {
        return fault;
      },
      get responseId() {
        return responseId;
      },
      cancel() {
        if (status === 'open') status = 'cancelled';
      },
      eof() {
        if (status === 'open') status = 'incomplete';
      },
      ready() {
        return status === 'completed'
          ? [...calls.values()].map((c) => ({
              item: c.item,
              call_id: c.link,
              name: c.name,
              arguments: { ...c.args },
            }))
          : [];
      },
    };
  }
  // The pottery shop writes only to this local memory ledger. The caller supplies the job identity.
  function redeem(ledger, job, call) {
    insist(
      typeof job === 'string' && job.trim() && valid(call.name, call.arguments),
      'Invalid town job',
    );
    const previous = ledger.get(job),
      args = JSON.stringify(call.arguments);
    if (previous) {
      insist(
        previous.name === call.name && previous.args === args,
        'The same job key names a different order',
      );
      return { applied: false, call_id: call.call_id, receipt: previous.receipt };
    }
    const receipt = 'Kiln slip ' + (ledger.size + 1);
    ledger.set(job, { name: call.name, args, receipt });
    return { applied: true, call_id: call.call_id, receipt };
  }
  return { reader, attempt, redeem, valid };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KoiStream;
