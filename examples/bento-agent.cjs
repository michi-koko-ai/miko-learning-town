const { demo } = require('../dist/bento-adapter.js');
const actual = process.argv[2] === undefined ? 1 : Number(process.argv[2]);
demo(actual)
  .then((r) => {
    for (const e of r.events) console.log(e);
    console.log('Local model calls', r.calls, '· final balances', r.balances.join('/'));
  })
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
