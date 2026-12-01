const { answer } = require('../dist/vector-agent.js');
const width = Number(process.argv[2] || 1),
  update = process.argv[3] || 'revised';
try {
  const run = answer({ width, update });
  for (const call of run.calls) console.log(JSON.stringify(call));
  console.log(run.answer || 'Abstain · ' + run.reason);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
