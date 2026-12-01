/* Deterministic, projected classroom fixtures. Only the event fields inspected by the lesson are included. */
const LakeTides = (() => {
  const adapters =
    typeof module !== 'undefined' && module.exports ? require('./koi-mirrors.js') : KoiMirrors;
  const colors = ['amber', 'mint', 'rose'],
    inscriptions = ['Moon Koi', 'Plum Koi', 'Star Koi'];
  const stories = {
    first: 'A little lamp shape appears on the water. The brush is still moving.',
    single: 'The bell rings across the lake. Check the mirror before serving the lamp.',
    sealed: 'The argument pot has a finished rim. Listen for the message bell.',
    short: 'The moon sets before the painter can finish.',
    braid: 'Two tails carry shards across different writing wheels.',
    pairSign: 'The potter asks for the painted sign. Leave the other order on the tray.',
    pairLamp: 'The lantern keeper asks for the lamp. Check the ID on its wheel.',
    invalid: 'The dragon gives the lamp a color the festival kiln cannot make.',
    late: 'The keeper cancels. A wet shard arrives from the abandoned run.',
    retry: 'A fresh order asks for a lamp at the eclipse festival.',
    echo: 'Another caller brings the very same festival lamp order.',
  };
  function exhibit(seed, room, wave, provider) {
    const book =
      typeof module !== 'undefined' && module.exports ? require('./lake-book.js') : LakeBook;
    const kind = book[room].waves[wave],
      pair = ['braid', 'pairSign', 'pairLamp'].includes(kind);
    const color = kind === 'invalid' ? 'invisible' : colors[seed % 3],
      text = inscriptions[Math.floor(seed / 3) % 3];
    const primary = kind === 'pairSign' ? 'glaze_label' : 'set_display_lamp',
      records = [],
      copy = (x) => JSON.parse(JSON.stringify(x));
    const mirror = adapters.mirror(provider),
      prefix = provider === 'pi' ? 'pi_' : 'toolu_';
    const turn = room + '_' + (wave + 1) + '_' + seed;
    const items = (
      pair
        ? [
            ['glaze_label', { text }],
            ['set_display_lamp', { color }],
          ]
        : [['set_display_lamp', { color }]]
    ).map(([name, args], i) => {
      const raw = JSON.stringify(args),
        split = raw.indexOf(':') + 4;
      return {
        name,
        args,
        raw,
        index: i + (seed % 2),
        id: prefix + turn + '_' + (i + 1),
        parts: [raw.slice(0, split), raw.slice(split)],
      };
    });
    const chosen = items.find((i) => i.name === primary),
      p = provider === 'pi',
      content = [];
    function add(e) {
      if (p) {
        const i = e.contentIndex;
        if (e.type === 'text_start') content[i] = { type: 'text', text: '' };
        if (e.type === 'text_delta') content[i].text += e.delta;
        if (e.type === 'toolcall_start') {
          const c = items.find((item) => item.index === i);
          content[i] = { type: 'toolCall', id: c.id, name: c.name, arguments: {} };
        }
        if (e.type === 'toolcall_delta') {
          const c = items.find((item) => item.index === i);
          content[i].arguments =
            e.delta === c.parts[0]
              ? { [Object.keys(c.args)[0]]: String(Object.values(c.args)[0]).slice(0, 2) }
              : copy(c.args);
        }
        if (e.type === 'toolcall_end') content[i] = copy(e.toolCall);
        if (e.type === 'done')
          e.message = { role: 'assistant', content: copy(content), stopReason: e.reason };
        else e.partial = { role: 'assistant', content: copy(content) };
      }
      records.push(e);
      mirror.receive(e);
    }
    function start(c) {
      add(
        p
          ? { type: 'toolcall_start', contentIndex: c.index }
          : {
              type: 'content_block_start',
              index: c.index,
              content_block: { type: 'tool_use', id: c.id, name: c.name, input: {} },
            },
      );
    }
    function delta(c, part) {
      add(
        p
          ? {
              type: 'toolcall_delta',
              contentIndex: c.index,
              delta: c.parts[part],
            }
          : {
              type: 'content_block_delta',
              index: c.index,
              delta: { type: 'input_json_delta', partial_json: c.parts[part] },
            },
      );
    }
    function close(c) {
      add(
        p
          ? {
              type: 'toolcall_end',
              contentIndex: c.index,
              toolCall: { type: 'toolCall', id: c.id, name: c.name, arguments: copy(c.args) },
            }
          : { type: 'content_block_stop', index: c.index },
      );
    }
    function finish(length = false) {
      if (p) add({ type: 'done', reason: length ? 'length' : 'toolUse' });
      else {
        add({ type: 'message_delta', delta: { stop_reason: length ? 'max_tokens' : 'tool_use' } });
        add({ type: 'message_stop' });
      }
    }
    add(
      p
        ? { type: 'start', partial: { content: [] } }
        : { type: 'message_start', message: { id: 'msg_' + turn } },
    );
    if (items[0].index === 1) {
      if (p) {
        add({ type: 'text_start', contentIndex: 0 });
        add({ type: 'text_delta', contentIndex: 0, delta: 'Festival order' });
        add({ type: 'text_end', contentIndex: 0, content: 'Festival order' });
      } else {
        add({ type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } });
        add({
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'text_delta', text: 'Festival order' },
        });
        add({ type: 'content_block_stop', index: 0 });
      }
    }
    const c = items[0];
    start(c);
    delta(c, 0);
    if (kind === 'late') {
      records.push({ type: 'town.cancel' });
      mirror.cancel();
      delta(c, 1);
    } else if (kind === 'short') {
      if (!p) close(c);
      finish(true);
    } else if (pair) {
      const d = items[1];
      if (p) {
        start(d);
        delta(d, 0);
        delta(c, 1);
        if (kind !== 'braid') {
          delta(d, 1);
          close(d);
          close(c);
        }
      } else {
        delta(c, 1);
        close(c);
        start(d);
        delta(d, 0);
        if (kind !== 'braid') {
          delta(d, 1);
          close(d);
        }
      }
      if (kind !== 'braid') finish();
    } else if (kind !== 'first') {
      delta(c, 1);
      close(c);
      if (kind !== 'sealed') finish();
    }
    const ready = mirror.ready();
    const lane =
      mirror.status === 'open'
        ? 'carry'
        : mirror.status === 'completed' && ready.some((r) => r.name === primary)
          ? 'fire'
          : 'shelve';
    const field = p ? 'toolCallId' : 'tool_use_id',
      job =
        'festival/' + seed + '/' + room + '/' + (kind === 'echo' ? 'retry' : kind) + '/' + primary;
    return {
      kind,
      provider,
      story: stories[kind],
      records,
      status: mirror.status,
      fault: mirror.fault,
      late: mirror.late.slice(),
      blocks: [...mirror.blocks.values()].map((b) => ({ ...b })),
      lane,
      ready,
      field,
      job,
      primary,
      chosen: chosen.id,
      items,
    };
  }
  return { exhibit };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LakeTides;
