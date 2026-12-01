const E = require('../dist/bazaar-engine'),
  verify = require('../examples/replay-bazaar.cjs'),
  assert = require('node:assert/strict');
const loaded = (tenant, rev, q) => ({ tenant, rev, defs: E.search(E.inventory(tenant, rev), q) });
const layouts = [0, 1, 2],
  winds = [0, 1],
  dirs = (c) => {
    const all = [];
    for (let i = 0; i < 3; i++) {
      all.push('launch', ...E.manifest(c, i).top.map((t) => (t ? 0 : 1)));
      if (i < 2) all.push('next');
    }
    return all;
  };
function main() {
  const W = require('../dist/bazaar-whistle');
  const music = W.tune(E.replay([0, 0, 0], dirs([0, 0, 0])).state.seals);
  assert.equal(music.length, 9);
  assert.ok(new Int16Array(W.wav(music).buffer, 44).some((v) => v > 2000));
  assert.throws(() => W.tune([]));
  assert.equal(E.inventory().length, 8);
  assert.equal(E.budget(E.inventory(), 'eager'), 960);
  assert.equal(E.budget(loaded('Mint', 7, 'parcel').defs), 330);
  assert.equal(E.search(E.inventory('Coral'), 'tea').length, 0);
  assert.deepEqual(
    E.audit(2)
      .records.filter((x) => x.found && !x.selected)
      .map((x) => x.gold),
    ['parcel.redirect'],
  );
  const store = E.shop(),
    args = { ticket: 'P7', destination: 'Plum Gate' },
    p = {
      tenant: 'Mint',
      rev: 8,
      loaded: loaded('Mint', 8, 'parcel'),
      proposed: { name: 'parcel.redirect', args },
      op: 'd1',
    };
  for (const wrong of [
    { loaded: loaded('Mint', 7, 'parcel') },
    { loaded: loaded('Coral', 8, 'parcel') },
    { loaded: loaded('Mint', 8, 'tea') },
    { proposed: { name: 'parcel.redirect', args: { id: 'P7', destination: 'Moon' } } },
    {},
  ]) {
    assert.equal(E.invoke({ ...p, ...wrong }, store).ok, false);
    assert.equal(store.receipts.length, 0);
  }
  const permit = { tenant: 'Mint', tool: 'parcel.redirect', op: 'd1', args };
  assert.equal(
    E.invoke({ ...p, permit: { ...permit, args: { ...args, destination: 'Moon' } } }, store).ok,
    false,
  );
  assert.equal(E.invoke({ ...p, permit }, store).executed, true);
  assert.equal(E.invoke({ ...p, permit }, store).executed, false);
  assert.equal(store.parcels.P7, 'Plum Gate');
  assert.equal(store.receipts.length, 1);
  for (const protocol of E.versions) {
    assert.equal(!!E.bell(protocol, true, false), protocol === E.versions[0]);
    assert.ok(E.bell(protocol, true, true));
    assert.equal(E.bell(protocol, false, true), null);
    for (const t of E.tenants)
      for (const rev of [7, 8]) {
        const a = E.listPage(t, rev, null, 1, protocol),
          cursor = a.response.result.nextCursor,
          b = E.listPage(t, rev, cursor, 2, protocol);
        assert.ok(cursor);
        assert.equal(b.response.result.nextCursor, undefined);
        assert.deepEqual(
          [...a.response.result.tools, ...b.response.result.tools],
          E.listed(t, rev),
        );
        assert.ok(E.listPage(t, rev, 'page-2').response.error);
        assert.ok(E.listPage(t === 'Mint' ? 'Coral' : 'Mint', rev, cursor).response.error);
        assert.ok(E.listPage(t, rev === 7 ? 8 : 7, cursor).response.error);
      }
  }
  let combinations = 0;
  for (const t of winds)
    for (const m of layouts)
      for (const v of layouts) {
        const c = [t, m, v],
          g = verify(E.replay(c, dirs(c)));
        assert.ok(g.state.won);
        assert.equal(g.state.seals.length, 3);
        assert.equal(g.state.store.receipts.length, m === 0 ? 1 : 0);
        assert.equal(g.state.seals[1].spent, 570);
        assert.equal(g.state.seals[2].output.executed, !(t === 1 && m === 2));
        assert.deepEqual(E.readFlag(E.flag(c)), c);
        for (const leg of layouts) {
          const spec = E.manifest(c, leg);
          for (let mask = 0; mask < 8; mask++) {
            const s = E.session(c);
            s.leg = leg;
            E.progress(c, s, 'launch');
            let r;
            const sw = [(mask >> 2) & 1, (mask >> 1) & 1, mask & 1];
            for (const k of sw) r = E.progress(c, s, k);
            assert.equal(
              r.output.ok,
              sw.every((n, i) => n === (spec.top[i] ? 0 : 1)),
              JSON.stringify({ c, leg, mask, r }),
            );
            if (!r.output.ok) assert.equal(s.store.receipts.length, 0);
            combinations++;
          }
        }
      }
  const failure = ['launch', 1, 1, 1],
    rep = [...failure, 'retry', ...failure, 'retry', ...failure, 'rest', ...dirs(E.defaultFlag)];
  assert.equal(E.replay(E.defaultFlag, rep).state.repairs, 1);
  assert.throws(() => verify({ ...E.replay(E.defaultFlag, []), flag: 't1-999' }));
  console.log(
    'PASS 18 complete market flags and ' +
      combinations +
      ' turnout combinations, scoped search and cost, versioned pagination, invalidation, schema checks, signed arguments, duplicate effects, recovery and replay.',
  );
}
if (require.main === module) main();
module.exports = { dirs };
