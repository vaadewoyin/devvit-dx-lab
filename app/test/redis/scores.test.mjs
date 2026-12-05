import { createDevvitTest } from '@devvit/test/server/vitest';
import { redis } from '@devvit/web/server';
import { expect } from 'vitest';
import { acceptScore, standings } from '../../src/server/core/scores.ts';
import { createApi } from '../../src/server/routes/api.ts';

const test = createDevvitTest();
const day = '2026-12-03';
test('same-player simultaneous conflicting writes accept one score and replay it', async ({
  userId,
}) => {
  const results = await Promise.all(
    [0, 5].map((score) => acceptScore(redis, day, userId, score))
  );
  expect(results.filter((result) => result.accepted)).toHaveLength(1);
  expect(results[0].score).toBe(results[1].score);
  const winner = results[0].score;
  expect(await acceptScore(redis, day, userId, 3)).toEqual({
    score: winner,
    accepted: false,
  });
  const view = await standings(redis, day, userId);
  expect(view.leaders).toEqual([{ id: userId, score: winner }]);
  expect(view.history).toEqual([{ day, score: winner }]);
});

test('independent players and days retain isolated scores with stable paging', async ({
  userId,
}) => {
  expect(await standings(redis, day, userId)).toEqual({
    leaders: [],
    history: [],
  });
  await Promise.all(
    ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => acceptScore(redis, day, id, 2))
  );
  await acceptScore(redis, '2026-12-02', 'a', 0);
  await acceptScore(redis, '2026-11-26', 'a', 5);
  expect((await standings(redis, day, 'a')).leaders.map((x) => x.id)).toEqual([
    'a',
    'b',
    'c',
    'd',
    'e',
  ]);
  expect((await standings(redis, day, 'a', 5)).leaders).toEqual([
    { id: 'f', score: 2 },
  ]);
  expect((await standings(redis, day, 'a')).history).toEqual([
    { day, score: 2 },
    { day: '2026-12-02', score: 0 },
  ]);
  expect((await standings(redis, day, 'b')).history).toEqual([
    { day, score: 2 },
  ]);
});

test('lost success response and forged client identity cannot replace a saved result', async ({
  userId,
}) => {
  const api = createApi(() => ({ store: redis, player: userId }));
  const round = await (await api.request('/round')).json();
  const send = (cells) =>
    api.request('/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        day: round.day,
        cells,
        player: 'other',
        score: 0,
      }),
    });
  await send(round.targets); // Simulate the client losing the committed response.
  const other = Array.from({ length: 16 }, (_, i) => i)
    .filter((i) => !round.targets.includes(i))
    .slice(0, 5);
  expect(await (await send(other)).json()).toEqual({
    score: 5,
    accepted: false,
  });
  expect((await (await api.request('/round')).json()).board.leaders).toEqual([
    { id: userId, score: 5 },
  ]);
});
