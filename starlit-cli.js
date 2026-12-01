function runStarlitCli(engine, defaultBoard, policy) {
  const fs = require('node:fs');
  const args = process.argv.slice(2);
  const value = (flag) => {
    const at = args.indexOf(flag);
    if (at < 0) return null;
    if (!args[at + 1] || args[at + 1].startsWith('--')) throw Error('Supply a value after ' + flag);
    return args[at + 1];
  };
  const path = value('--ticket'),
    file = value('--db') || ':memory:';
  if (args.includes('--step') && file === ':memory:')
    throw Error('Use --db shift.sqlite to keep each step.');
  const board = path ? JSON.parse(fs.readFileSync(path, 'utf8')) : defaultBoard;
  const db = engine.native(file);
  try {
    engine.open(db, board, policy);
    const state = args.includes('--step') ? engine.step(db) : engine.finish(db);
    console.log(JSON.stringify(state, null, 2));
  } finally {
    db.close();
  }
}
