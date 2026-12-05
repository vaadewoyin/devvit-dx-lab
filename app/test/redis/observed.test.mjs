import { createDevvitTest } from '@devvit/test/server/vitest';
import { redis } from '@devvit/web/server';
import { expect } from 'vitest';

const test = createDevvitTest();
test('0.15.6 harness commits a stale writer after WATCH', async () => {
  const tx = await redis.watch('attempt');
  await redis.set('attempt', 'winner');
  await tx.multi();
  await tx.set('attempt', 'stale');
  expect(await tx.exec()).toEqual(['OK']);
  expect(await redis.get('attempt')).toBe('stale');
});
test('0.15.6 harness accepts an empty field list', async () => {
  expect(await redis.hMGet('hash', [])).toEqual([]);
  expect(await redis.hMGet('hash', ['missing'])).toEqual([null]);
});
