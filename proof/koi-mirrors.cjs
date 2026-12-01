const assert = require('node:assert/strict'),
  { mirror } = require('../dist/koi-mirrors.js');
const colors = ['amber', 'mint', 'rose'];
for (const color of colors) {
  const a = mirror('anthropic'),
    p = mirror('pi'),
    args = { color },
    id = 'pot_7',
    name = 'set_display_lamp';
  const anth = [
    { type: 'message_start', message: { id: 'msg_moon' } },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Painting…' } },
    { type: 'content_block_stop', index: 0 },
    {
      type: 'content_block_start',
      index: 1,
      content_block: { type: 'tool_use', id, name, input: {} },
    },
    { type: 'ping' },
    {
      type: 'content_block_delta',
      index: 1,
      delta: { type: 'input_json_delta', partial_json: '{"color":"' },
    },
    {
      type: 'content_block_delta',
      index: 1,
      delta: { type: 'input_json_delta', partial_json: color + '"}' },
    },
    { type: 'content_block_stop', index: 1 },
    { type: 'message_delta', delta: { stop_reason: 'tool_use' } },
    { type: 'message_stop' },
  ];
  const pi = [
    { type: 'start', partial: { content: [] } },
    { type: 'toolcall_start', contentIndex: 1 },
    {
      type: 'toolcall_delta',
      contentIndex: 1,
      delta: '{"color":"',
      partial: { content: [null, { type: 'toolCall', arguments: { color: '' } }] },
    },
    { type: 'text_delta', contentIndex: 0, delta: 'Glaze' },
    { type: 'toolcall_delta', contentIndex: 1, delta: color + '"}' },
    {
      type: 'toolcall_end',
      contentIndex: 1,
      toolCall: { type: 'toolCall', id, name, arguments: args },
    },
    { type: 'done', reason: 'toolUse' },
  ];
  for (const [engine, events] of [
    [a, anth],
    [p, pi],
  ]) {
    for (const e of events.slice(0, -1)) {
      engine.receive(e);
      assert.deepEqual(engine.ready(), []);
    }
    engine.receive(events.at(-1));
    assert.equal(engine.status, 'completed');
    engine.receive(events.at(-1));
    assert.equal(engine.late.length, 1);
  }
  assert.deepEqual(a.ready(), p.ready());
  assert.equal(a.ready()[0].arguments.color, color);
  const short = mirror('anthropic');
  anth.slice(0, 7).forEach((e) => short.receive(e));
  short.receive({ type: 'message_delta', delta: { stop_reason: 'max_tokens' } });
  short.receive({ type: 'message_stop' });
  assert.equal(short.status, 'incomplete');
  assert.deepEqual(short.ready(), []);
  const truncated = mirror('pi');
  pi.slice(0, 3).forEach((e) => truncated.receive(e));
  truncated.receive({ type: 'done', reason: 'length' });
  assert.equal(truncated.status, 'incomplete');
  const bad = mirror('pi');
  pi.slice(0, 4).forEach((e) => bad.receive(e));
  bad.receive({
    type: 'toolcall_end',
    contentIndex: 1,
    toolCall: { id, name, arguments: { color: 'invisible' } },
  });
  assert.equal(bad.status, 'protocol_error');
  const cancelled = mirror('anthropic');
  anth.slice(0, 7).forEach((e) => cancelled.receive(e));
  cancelled.cancel();
  anth.slice(7).forEach((e) => cancelled.receive(e));
  assert.equal(cancelled.status, 'cancelled');
  assert.equal(cancelled.late.length, 4);
}
console.log(
  'PASS Anthropic and pinned Pi event fixtures converge on identical tool calls for three glaze colors, suppress previews, reject invalid input and quarantine late or truncated attempts.',
);
