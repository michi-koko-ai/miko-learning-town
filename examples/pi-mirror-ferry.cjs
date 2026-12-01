/* Node >=22.19. Install @earendil-works/pi-ai@1.7.0 in your checkout to run this optional offline lab.
   node examples/pi-mirror-ferry.cjs [downloaded-successful-event-trace.json] */
const fs = require('node:fs');
const { mirror } = require('../dist/koi-mirrors.js'),
  inspect = require('./read-mirror-stream.cjs');
async function voyage(file) {
  const { createModels, fauxProvider, fauxToolCall, fauxAssistantMessage } =
    await import('@earendil-works/pi-ai');
  const fixture = file
    ? inspect(JSON.parse(fs.readFileSync(file, 'utf8'))).validatedCalls.find(
        (c) => c.name === 'set_display_lamp',
      )
    : { name: 'set_display_lamp', arguments: { color: 'amber' } };
  if (!fixture) throw Error('Choose a completed lake trace with a validated lamp order.');
  const faux = fauxProvider({ tokensPerSecond: 10000 }),
    models = createModels();
  models.setProvider(faux.provider);
  const model = faux.getModel();
  const context = {
    messages: [{ role: 'user', content: 'Light the festival lamp.', timestamp: 0 }],
  };
  faux.setResponses([
    fauxAssistantMessage([fauxToolCall(fixture.name, fixture.arguments, { id: 'pi-ferry-1' })], {
      stopReason: 'toolUse',
    }),
  ]);
  const adapter = mirror('pi'),
    events = [];
  const stream = models.stream(model, context);
  for await (const e of stream) {
    events.push(e.type);
    adapter.receive(e);
  }
  const answer = adapter.ready()[0];
  if (!answer) throw Error(adapter.fault || 'Lamp call was not released');
  context.messages.push(await stream.result(), {
    role: 'toolResult',
    toolCallId: answer.call_id,
    toolName: answer.name,
    content: [{ type: 'text', text: 'Kiln slip 1' }],
    isError: false,
    timestamp: 1,
  });
  faux.setResponses([fauxAssistantMessage('The festival keeper received Kiln slip 1.')]);
  const final = await models.complete(model, context);
  return {
    provider: 'Pi faux provider (scripted, offline)',
    events,
    validated: answer,
    result: context.messages.at(-1),
    final: final.content,
  };
}
if (require.main === module)
  voyage(process.argv[2])
    .then((x) => console.log(JSON.stringify(x, null, 2)))
    .catch((e) => {
      console.error(e.message);
      process.exitCode = 1;
    });
module.exports = voyage;
