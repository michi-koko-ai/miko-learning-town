/* Run with Node: node scripts/check-fit.cjs 42 */
const TownCapeFit = (centimetres) => {
  if (typeof centimetres !== 'number' || !Number.isFinite(centimetres)) return null;
  const chart = [
    { size: 'S', min: 30, max: 39 },
    { size: 'M', min: 40, max: 46 },
    { size: 'L', min: 47, max: 55 },
  ];
  if (!Number.isInteger(centimetres)) return null;
  return chart.find(({ min, max }) => centimetres >= min && centimetres <= max) || null;
};
if (typeof module === 'object' && module.exports) {
  module.exports = TownCapeFit;
  if (require.main === module) {
    const raw = process.argv.slice(2);
    const fit = raw.length === 1 && /^\d+$/.test(raw[0]) ? TownCapeFit(Number(raw[0])) : null;
    if (fit) console.log(JSON.stringify(fit));
    else {
      console.error('Supply one whole cape length from 30 through 55 centimetres.');
      process.exitCode = 2;
    }
  }
}
