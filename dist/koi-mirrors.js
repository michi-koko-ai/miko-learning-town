/* Classroom tool-use streams for the moon kiln. Every mirror owns a single attempt. */
const KoiMirrors = (() => {
  const kiln =
    typeof module !== 'undefined' && module.exports ? require('./koi-stream.js') : KoiStream;
  const check = (ok, message) => {
    if (!ok) throw Error(message);
  };
  function mirror(provider) {
    check(['anthropic', 'pi'].includes(provider), 'Choose the Anthropic Messages or Pi mirror');
    const blocks = new Map(),
      warnings = [],
      late = [],
      ids = new Set();
    let started = false,
      status = 'open',
      reason = '',
      fault = '';
    function begin(index, call) {
      check(
        Number.isInteger(index) && index >= 0 && !blocks.has(index),
        'A block needs a fresh index',
      );
      blocks.set(index, {
        index,
        id: call?.id || '',
        name: call?.name || '',
        raw: '',
        closed: false,
        args: null,
      });
    }
    function block(i) {
      const b = blocks.get(i);
      check(b && !b.closed, 'No open tool block at that index');
      return b;
    }
    function append(i, delta) {
      const b = block(i);
      check(typeof delta === 'string', 'Delta must be text');
      b.raw += delta;
    }
    function close(b, id, name, args) {
      check(
        typeof id === 'string' && id && !ids.has(id) && kiln.valid(name, args),
        'Check the tool ID and validate its complete inputs',
      );
      b.id = id;
      b.name = name;
      b.args = { ...args };
      b.closed = true;
      ids.add(id);
    }
    function finish(toolReason) {
      if (reason === 'max_tokens' || reason === 'length') {
        status = 'incomplete';
        return;
      }
      check(
        reason === toolReason &&
          blocks.size > 0 &&
          [...blocks.values()].every((b) => b.closed && !b.invalid),
        'Tool response did not reconcile',
      );
      status = 'completed';
    }
    function receive(e) {
      if (status !== 'open') {
        late.push(e.type);
        return;
      }
      try {
        if (e.type === 'error') {
          status = e.reason === 'aborted' ? 'cancelled' : 'failed';
          return;
        }
        const startEvent = provider === 'anthropic' ? 'message_start' : 'start';
        if (e.type === startEvent) {
          check(!started, 'A fresh stream can start only once');
          started = true;
          return;
        }
        if (provider === 'anthropic' && e.type === 'ping') return;
        check(started, 'The mirror has no open stream');
        if (provider === 'anthropic') {
          if (e.type === 'content_block_start') {
            if (e.content_block?.type === 'tool_use') begin(e.index, e.content_block);
          } else if (e.type === 'content_block_delta') {
            if (e.delta?.type === 'input_json_delta') append(e.index, e.delta.partial_json);
          } else if (e.type === 'content_block_stop') {
            if (blocks.has(e.index)) {
              const b = block(e.index);
              try {
                close(b, b.id, b.name, JSON.parse(b.raw || '{}'));
              } catch (error) {
                // A length-limited message can close an unfinished JSON block before reporting max_tokens.
                b.closed = true;
                b.invalid = error.message;
              }
            }
          } else if (e.type === 'message_delta') {
            if (e.delta?.stop_reason) reason = e.delta.stop_reason;
          } else if (e.type === 'message_stop') finish('tool_use');
          else warnings.push(e.type);
        } else if (e.type === 'toolcall_start') begin(e.contentIndex);
        else if (e.type === 'toolcall_delta') append(e.contentIndex, e.delta);
        else if (e.type === 'toolcall_end') {
          const b = block(e.contentIndex),
            c = e.toolCall;
          // Pinned Pi exposes the complete argument object here. partial is mutable preview state.
          close(b, c.id, c.name, c.arguments);
        } else if (e.type === 'done') {
          reason = e.reason;
          finish('toolUse');
        } else if (!/^(text|thinking)_(start|delta|end)$/.test(e.type)) warnings.push(e.type);
      } catch (err) {
        fault = err.message;
        status = 'protocol_error';
      }
    }
    return {
      receive,
      blocks,
      warnings,
      late,
      get status() {
        return status;
      },
      get fault() {
        return fault;
      },
      cancel() {
        if (status === 'open') status = 'cancelled';
      },
      eof() {
        if (status === 'open') status = 'incomplete';
      },
      ready() {
        return status === 'completed'
          ? [...blocks.values()].map((b) => ({
              index: b.index,
              call_id: b.id,
              name: b.name,
              arguments: { ...b.args },
            }))
          : [];
      },
    };
  }
  return { mirror };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KoiMirrors;
