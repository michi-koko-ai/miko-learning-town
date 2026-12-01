/* Inspect a lake download with Node. No network or model key is needed. */
const fs = require('node:fs'),
  { mirror } = require('../dist/koi-mirrors.js');
function inspect(input) {
  if (input.format !== 'miko-lake-events/1' || !Array.isArray(input.events))
    throw Error('Expected a lake event download');
  const m = mirror(input.provider);
  for (const e of input.events) {
    if (e.type === 'town.cancel') m.cancel();
    else m.receive(e);
  }
  return {
    provider: input.provider,
    status: m.status,
    fault: m.fault,
    late: m.late.slice(),
    validatedCalls: m.ready(),
  };
}
if (require.main === module) {
  try {
    console.log(
      JSON.stringify(inspect(JSON.parse(fs.readFileSync(process.argv[2] || 0, 'utf8'))), null, 2),
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
module.exports = inspect;
