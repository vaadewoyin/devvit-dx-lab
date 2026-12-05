import assert from 'node:assert/strict';
import test from 'node:test';
import { api } from '../src/server/routes/api.ts';

test('round routes score on the server and reject invalid submissions', async () => {
  const { day, targets } = await (await api.request('/round')).json();
  const submit = (payload) =>
    api.request('/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  assert.deepEqual(
    await (await submit({ day, cells: targets, score: 0 })).json(),
    { score: 5 }
  );
  for (const cells of [
    [],
    [0, 0, 1, 2, 3],
    [-1, 0, 1, 2, 3],
    [0, 1, 2, 3, 16],
    [0, 1, 2, 3, '4'],
  ]) {
    assert.equal((await submit({ day, cells })).status, 400);
  }
  assert.equal(
    (await submit({ day: '2001-01-01', cells: targets })).status,
    409
  );
});

test('UTC midnight closes the old board and opens the next daily round', async (t) => {
  t.mock.timers.enable({
    apis: ['Date'],
    now: Date.parse('2026-12-31T23:59:59.999Z'),
  });
  const getRound = async () => (await api.request('/round')).json();
  const submit = ({ day, targets }) =>
    api.request('/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day, cells: targets }),
    });

  const previous = await getRound();
  assert.equal(previous.day, '2026-12-31');
  assert.deepEqual(await (await submit(previous)).json(), { score: 5 });
  t.mock.timers.tick(1);
  assert.equal((await submit(previous)).status, 409);
  const current = await getRound();
  assert.equal(current.day, '2027-01-01');
  assert.deepEqual(await (await submit(current)).json(), { score: 5 });
});
