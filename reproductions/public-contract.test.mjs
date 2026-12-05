// The runner copies this file and the candidate into a temporary Vitest project.
import { createDevvitTest } from '@devvit/test/server/vitest';
import { redis } from '@devvit/web/server';
import { expect } from 'vitest';
import { RedisPluginMock } from './RedisMock.mjs';

const test = createDevvitTest();
test('public SDK reports the hosted errors and preserves state after conflict', async ({ mocks }) => {
  const plugin = mocks.redis.plugin;
  const original = Object.getPrototypeOf(plugin);
  // Keep the real SDK, per-test connection, key prefix and async request context.
  Object.setPrototypeOf(plugin, RedisPluginMock.prototype);
  try {
    const tx = await redis.watch('attempt');
    await redis.set('attempt', 'winner');
    await tx.multi();
    await tx.set('attempt', 'stale');
    await tx.zAdd('rank', { member: 'p', score: 5 });
    await expect(tx.exec()).rejects.toThrow('2 UNKNOWN: redis: transaction failed');
    expect(await redis.get('attempt')).toBe('winner');
    expect(await redis.zScore('rank', 'p')).toBeUndefined();

    const fresh = await redis.watch('attempt');
    expect(await redis.get('attempt')).toBe('winner');
    await fresh.multi();
    await fresh.set('receipt', 'seen');
    await fresh.zAdd('rank', { member: 'p', score: 5 });
    expect(await fresh.exec()).toEqual(['OK', 1]);
    expect(await redis.get('receipt')).toBe('seen');

    await expect(redis.hMGet('hash', [])).rejects.toThrow('3 INVALID_ARGUMENT: HMGET requires at least one field');
    await redis.hSet('hash', { present: 'stored' });
    expect(await redis.hMGet('hash', ['present', 'missing'])).toEqual(['stored', null]);
  } finally {
    Object.setPrototypeOf(plugin, original);
  }
});
