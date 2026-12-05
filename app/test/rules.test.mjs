import assert from 'node:assert/strict';
import test from 'node:test';
import { isSelection, patternFor, score } from '../src/server/core/rules.ts';

test('daily grid is deterministic and has five unique valid cells', () => {
  const day = '2026-12-03';
  const cells = patternFor(day);
  assert.ok(isSelection(cells));
  assert.deepEqual(patternFor(day), cells);
  assert.notDeepEqual(patternFor('2026-12-04'), cells);
  const others = Array.from({ length: 16 }, (_, i) => i).filter(
    (i) => !cells.includes(i)
  );
  assert.equal(score(day, cells), 5);
  assert.equal(score(day, others.slice(0, 5)), 0);
  assert.equal(score(day, [...cells.slice(0, 3), ...others.slice(0, 2)]), 3);
});
