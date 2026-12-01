const L = require('../dist/kite-lab.js'),
  P = require('../dist/kite-program.js');
const candidate = process.argv[2] || 'K2';
(async () => {
  const pack = P.pack(candidate);
  if (process.argv.includes('--pack')) {
    console.log(JSON.stringify(pack, null, 2));
    return;
  }
  const weather = { gust: 18, rain: false, storm: true };
  const receipt = await P.call(
    pack,
    weather,
    async () => L.predict(L.artifact(candidate), weather).action,
  );
  console.log(JSON.stringify(receipt, null, 2));
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
