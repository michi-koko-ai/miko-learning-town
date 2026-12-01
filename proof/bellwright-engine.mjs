import assert from 'node:assert/strict';
import {
  orders,
  startRun,
  runShift,
  changeWorker,
  judge,
} from '../dist/bellwright-engine.mjs';
import { readRecord } from '../dist/bell-search.mjs';

let configurations = 0;
for (const [id, order] of Object.entries(orders)) {
  for (const helper of ['writer', 'routine', 'scout']) {
    for (const tool of [false, true]) {
      for (const save of [false, true]) {
        const setup = { helper, tool, save };
        const cases = order.days.map((day) => {
          const run = startRun(day);
          runShift(run, setup, order.job, id === 'night');
          if (!run.outcome && id === 'night') {
            run.observations = [];
            changeWorker(run);
            runShift(run, setup, order.job);
          }
          assert.ok(run.outcome);
          assert.ok(run.reads.length <= 2);
          assert.equal(
            run.reads.length,
            run.events.filter((e) => e.role === 'Tool').length,
          );
          const before = structuredClone(run);
          runShift(run, setup, order.job);
          assert.deepEqual(run, before);
          return { day, ok: judge(run, order.job), run };
        });
        let expected;
        if (id === 'notice') expected = helper === 'routine' ? [] : ['blossom'];
        if (id === 'rounds')
          expected = tool && helper === 'routine' ? ['lantern'] : [];
        if (id === 'search')
          expected =
            !tool || helper === 'writer'
              ? []
              : helper === 'routine'
                ? ['blossom']
                : ['blossom', 'lantern', 'rain'];
        if (id === 'night')
          expected = tool && save && helper === 'scout' ? ['lantern'] : [];
        assert.deepEqual(
          cases.filter((c) => c.ok).map((c) => c.day),
          expected,
          JSON.stringify({ id, ...setup }),
        );
        if (id === 'night' && helper === 'scout' && tool)
          assert.deepEqual(cases[0].run.reads, [
            'bakery',
            save ? 'post' : 'bakery',
          ]);
        if (id === 'search' && helper === 'scout' && tool) {
          assert.deepEqual(
            cases.map((c) => c.run.calls),
            [3, 3, 3],
          );
          assert.deepEqual(
            cases.map((c) => c.run.outcome),
            ['found', 'found', 'ask'],
          );
        }
        configurations++;
      }
    }
  }
}
console.log(
  'PASS All ' +
    configurations +
    ' helper configurations matched the independent order and route expectations, including the two-read interruption boundary.',
);
for (const lead of ['bridge', 'post']) {
  for (const found of [true, false]) {
    for (const [helper, calls] of [
      ['branch', 0],
      ['scout', 3],
    ]) {
      const run = startRun('festival');
      runShift(
        run,
        { helper, tool: true, save: false },
        'search',
        false,
        (_day, place) => readRecord({ lead, found }, place),
      );
      assert.deepEqual(run.reads, ['bakery', lead]);
      assert.equal(run.outcome, found ? 'found' : 'ask');
      assert.equal(run.calls, calls);
      assert.ok(judge(run, 'search'));
    }
  }
}
console.log(
  'PASS For all four learner-authored festival cases, the branching program and scripted agent produced the same evidence and decision with zero versus three model calls.',
);
