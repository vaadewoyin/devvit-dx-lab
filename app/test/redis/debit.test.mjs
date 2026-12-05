import { createDevvitTest } from '@devvit/test/server/vitest';
import { redis } from '@devvit/web/server';
import { expect } from 'vitest';
import { deductBalance } from '../contracts/transaction-corrected.mts';

const test = createDevvitTest();
test('corrected transaction example handles a clean debit and insufficient funds', async () => {
  await redis.set('balance', '5');
  expect(await deductBalance(redis, 'balance', 2)).toBe('committed');
  expect(await deductBalance(redis, 'balance', 4)).toBe('insufficient');
  expect(await redis.get('balance')).toBe('3');
});
