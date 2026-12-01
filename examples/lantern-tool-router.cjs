/* node examples/lantern-tool-router.cjs [seed 1..9999] [Archive slips 0,1,5,10] */
const engine = require('../dist/lantern-engine');
const seed = Number(process.argv[2] ?? 1),
  slots = Number(process.argv[3] ?? 5);
const run = engine.newCohort(seed, slots);
console.table(
  run.log.map((r) => ({
    day: r.id,
    policy: r.version,
    tool: engine.acts[r.a],
    action_probability: r.p,
    returned_day: r.answer.day,
    verified_reward: r.r,
  })),
);
console.log(
  'Prospective Sealed guests:',
  run.log.length,
  '· observed target actions:',
  run.matches,
);
console.log(
  run.estimate.identified
    ? 'Always-Archive ordinary IPS = ' + engine.fraction(run.estimate.ips)
    : 'Always-Archive value is unidentified under this logging policy.',
);
