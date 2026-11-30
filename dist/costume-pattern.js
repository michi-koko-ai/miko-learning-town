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

const CapePatternFiles = {"SKILL.md": "---\nname: cape-fit\ndescription: Size a cape from its length in centimetres and fill a fitting card.\n---\n\n# Fit a town cape\n\nUse this pattern when a guest asks for a cape size. Ask for the length in whole centimetres if it is missing. Read `references/measure.md` when the guest needs help taking the measurement.\n\nRun `node scripts/check-fit.cjs LENGTH` from this skill’s directory to get a supported size and its inclusive range. When the helper rejects a measurement, explain the supported range and ask for a new measurement. Do not guess a size.\n\nUse the layout in `assets/order-card.md` for the reply. A preview belongs in the conversation. Change a saved fitting order only when the user requests that effect.\n", "assets/order-card.md": "# Cape fitting\nGuest: __________\nNeck seam to hem: ____ cm\nStandard size: ____\nSupported range: ____ to ____ cm\n", "references/measure.md": "# Taking a cape measurement\n\nMeasure from the neck seam to the finished hem. Use whole centimetres. The workshop fits lengths from 30 through 55 cm. For example, the helper returns M for 42 cm and L for 47 cm.\n", "scripts/check-fit.cjs": "/* Run with Node: node scripts/check-fit.cjs 42 */\nconst TownCapeFit = (centimetres) => {\n  if (typeof centimetres !== 'number' || !Number.isFinite(centimetres)) return null;\n  const chart = [\n    { size: 'S', min: 30, max: 39 },\n    { size: 'M', min: 40, max: 46 },\n    { size: 'L', min: 47, max: 55 },\n  ];\n  if (!Number.isInteger(centimetres)) return null;\n  return chart.find(({ min, max }) => centimetres >= min && centimetres <= max) || null;\n};\nif (typeof module === 'object' && module.exports) {\n  module.exports = TownCapeFit;\n  if (require.main === module) {\n    const raw = process.argv.slice(2);\n    const fit = raw.length === 1 && /^\\d+$/.test(raw[0]) ? TownCapeFit(Number(raw[0])) : null;\n    if (fit) console.log(JSON.stringify(fit));\n    else {\n      console.error('Supply one whole cape length from 30 through 55 centimetres.');\n      process.exitCode = 2;\n    }\n  }\n}\n"};
