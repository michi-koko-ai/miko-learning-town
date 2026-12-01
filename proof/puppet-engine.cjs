(function () {
  const assert = require('node:assert/strict'),
    E = require('../dist/puppet-engine');
  const expected = [
    { css: { x: 240, y: 120 }, pin: { x: 360, y: 180 }, send: { x: 240, y: 120 } },
    { css: { x: 404, y: 136 }, pin: { x: 568, y: 200 }, send: { x: 808, y: 272 } },
    { css: { x: 404, y: 204 }, pin: { x: 505, y: 204 }, send: { x: 404, y: 204 } },
  ];
  for (const [i, f] of E.shots.entries()) {
    const ex = expected[i];
    assert.deepEqual(E.toImage(ex.css, f), ex.pin);
    assert.deepEqual(E.fromImage(ex.pin, f), ex.css);
    const r = E.pull(f, ex.pin, f.driver, 'recorded');
    assert.deepEqual(r.send, ex.send);
    assert.deepEqual(r.at, ex.css);
    assert.ok(r.grounded && r.executed);
    assert.equal(
      E.performPull({ revision: 1, latched: true, pulled: null }, r, f.actor).pulled,
      null,
    );
    assert.equal(
      E.performPull({ revision: 2, latched: false, pulled: null }, r, f.actor).pulled,
      f.actor,
    );
  }
  const crop = E.shots[1];
  assert.equal(E.fromImage({ x: 12, y: 16 }, crop), null);
  assert.equal(E.pull(crop, expected[1].pin, 'device', 'plain').executed, false);
  assert.equal(E.inside({ x: 280, y: 101 }, E.shots[0].box), false);
  assert.ok(!E.pull(E.shots[0], expected[0].pin, 'copy', 'plain').executed);
  assert.deepEqual(
    E.sceneTree().map((n) => n.ref),
    ['N5', 'N2', 'N9'],
  );
  assert.equal(E.castAction('ref', 'N2').accepted, false);
  assert.equal(E.castAction('ref', 'N9').accepted, false);
  assert.equal(E.castAction('ref', 'N5').state, 'curtain raised');
  assert.equal(E.castAction('point', { x: 327, y: 176 }).state, 'koi swimming');
  assert.ok(!E.castAction('point', null).accepted);
  const old = E.cueStart(),
    snap = E.observe(old),
    moving = E.cue(old, { version: 42, action: 'raise' }).scene;
  assert.equal(snap.curtain, 'closed');
  assert.equal(moving.clock, 0);
  assert.equal(moving.version, 43);
  assert.equal(
    E.cue(moving, { version: 42, action: 'bow', point: snap.spot }).kind,
    'stale observation',
  );
  const expired = E.wait(moving, 'pixels', 500);
  assert.ok(!expired.met);
  assert.equal(expired.scene.curtain, 'open');
  assert.equal(E.wait(expired.scene, 'ready', 100).elapsed, 0);
  const short = E.wait(moving, 'ready', 100);
  assert.equal(short.met, false);
  const timely = E.wait(short.scene, 'ready', 500);
  assert.equal(timely.elapsed, 300);
  assert.equal(timely.scene.version, 44);
  const newView = E.observe(timely.scene);
  assert.equal(
    E.cue(timely.scene, { version: 44, action: 'bow', point: snap.spot }).kind,
    'missed cue',
  );
  const bowed = E.cue(timely.scene, { version: 44, action: 'bow', point: newView.spot });
  assert.equal(bowed.scene.pose, 'bow');
  assert.equal(bowed.scene.actions, 2);
  const show = E.edit(E.show(), 0, 'moon', 'bow'),
    changed = E.edit(show, 1, 'koi', 'swing');
  assert.equal(show.beats[1].koi, 'hold');
  assert.equal(E.edit(show, 0, 'moon', 'bow'), show);
  for (const id of ['A', 'B']) {
    const empty = E.press(id);
    assert.equal(E.authorize(show, empty, 'scenery'), empty);
    const approved = E.authorize(show, empty, 'director');
    assert.equal(E.issue(changed, approved).result, 'approval required');
    assert.equal(
      E.issue({ ...show, id: 'Another performance' }, approved).result,
      'approval required',
    );
    const first = E.issue(show, approved);
    assert.equal(first.desk.status, 'unknown');
    assert.equal(E.issue(show, first.desk).result, 'inspect the receipt first');
    let desk = E.inspect(show, first.desk);
    if (id === 'B') {
      assert.equal(desk.status, 'absent');
      assert.equal(desk.effects, 0);
      desk = E.inspect(show, E.issue(show, desk).desk);
    }
    assert.equal(desk.effects, 1);
    assert.equal(desk.status, 'verified');
    assert.equal(E.issue(show, desk).result, 'same receipt');
    assert.equal(desk.receipts.length, 1);
  }
  const code = E.playbill(show),
    decoded = E.readPlaybill(code);
  assert.deepEqual(decoded.beats, show.beats);
  assert.equal(decoded.backdrop, show.backdrop);
  for (const c of ['', 'v1-x-000000000000', 'v1-l-012301230129', 'v1-d-000000000000junk'])
    assert.equal(E.readPlaybill(c), null);
  console.log(
    'PASS crop/inset and anisotropic transforms, DPR conversion, grounding vs latched effect, simulated tree bounds, revision guards, bounded waits, immutable dance score, scoped approvals and one seal under both ambiguous outcomes.',
  );
})();
