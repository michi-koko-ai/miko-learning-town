const KoiTrace = (() => {
  const S =
    typeof module !== 'undefined' && module.exports ? require('./koi-stream.js') : KoiStream;
  const rune = '鯉';
  const shards = ['E9', 'AF', '89'];
  const framePrefix = ': pottery bell\r\nevent: glaze\r\ndata: Moon bowl\r\ndata: ';
  function glaze(order, joined) {
    const frames = [],
      encoder = new TextEncoder(),
      ink = S.reader((f) => frames.push(f));
    ink.push(encoder.encode(framePrefix));
    for (const shard of order) {
      const byte = Uint8Array.of(parseInt(shard, 16));
      ink.push(joined ? byte : encoder.encode(new TextDecoder().decode(byte)));
    }
    ink.push(encoder.encode('\r\n\r\n'));
    ink.end();
    return frames[0];
  }
  const pots = [
    {
      item: 'fc_7',
      call: 'call_blue',
      index: 0,
      name: 'glaze_label',
      parts: ['{"text":"', '鯉', ' Moon"}'],
    },
    {
      item: 'fc_9',
      call: 'call_gold',
      index: 1,
      name: 'set_display_lamp',
      parts: ['{"color":"', 'am', 'ber"}'],
    },
  ];
  const ribbonOrder = [0, 1, 1, 0, 1, 0];
  function begin(identity) {
    const run = S.attempt(identity);
    run.accept({ type: 'response.created', response: { id: 'resp_' + identity } });
    for (const p of pots)
      run.accept({
        type: 'response.output_item.added',
        output_index: p.index,
        item: {
          type: 'function_call',
          id: p.item,
          call_id: p.call,
          name: p.name,
          arguments: '',
        },
      });
    return run;
  }
  function ribbons() {
    const taken = [0, 0];
    return ribbonOrder.map((i) => {
      const p = pots[i];
      return {
        type: 'response.function_call_arguments.delta',
        item_id: p.item,
        output_index: i,
        delta: p.parts[taken[i]++],
      };
    });
  }
  function seal(run, i) {
    const p = pots[i],
      args = p.parts.join('');
    run.accept({
      type: 'response.function_call_arguments.done',
      item_id: p.item,
      output_index: i,
      arguments: args,
    });
    run.accept({
      type: 'response.output_item.done',
      output_index: i,
      item: { type: 'function_call', id: p.item, call_id: p.call, name: p.name, arguments: args },
    });
  }
  function finish(run) {
    run.accept({ type: 'response.completed', response: { id: run.responseId } });
  }
  function replay(identity) {
    const run = begin(identity);
    ribbons().forEach((e) => run.accept(e));
    seal(run, 1);
    seal(run, 0);
    finish(run);
    return run;
  }
  const jobs = ['festa-7:sign', 'festa-7:lamp'];
  return { rune, shards, glaze, pots, ribbons, begin, seal, finish, replay, jobs };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KoiTrace;
