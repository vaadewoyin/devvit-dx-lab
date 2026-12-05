// Fixed operations for a private, moderator-invoked comparison. Outside app/src.
import { randomUUID } from 'node:crypto';
import type { RedisClient } from '@devvit/web/server';
import { deductBalance } from './transaction-corrected.mts';

async function observe(operation: () => Promise<unknown>) {
  try {
    const value = await operation();
    return { kind: 'return', type: typeof value, value: value ?? null };
  } catch (error) {
    return {
      kind: 'throw',
      name: error instanceof Error ? error.name : 'unknown',
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function compareHostedRedis(store: RedisClient) {
  const prefix = 'phase4:' + randomUUID();
  const claim = prefix + ':claim';
  const rank = prefix + ':rank';
  const balance = prefix + ':balance';
  const missing = prefix + ':missing';
  try {
    await store.set(balance, '5');
    const debit = await observe(() => deductBalance(store, balance, 2));
    const balanceAfter = await store.get(balance);
    const tx = await store.watch(claim);
    await store.set(claim, 'winner');
    await tx.multi();
    await tx.set(claim, 'stale');
    await tx.zAdd(rank, { member: 'fixture', score: 1 });
    const exec = await observe(() => tx.exec());
    const claimAfter = await store.get(claim);
    const rankAfter = await store.zScore(rank, 'fixture');
    // A new attempt may inspect the existing winner. Never replay an ambiguous write.
    let retryRead: string | undefined;
    if (claimAfter === 'winner' && rankAfter == null) {
      const retry = await store.watch(claim);
      try {
        retryRead = await store.get(claim);
      } finally {
        await retry.unwatch();
      }
    }
    return {
      debit, balanceAfter, exec, claimAfter, rankAfter: rankAfter ?? null,
      retryRead: retryRead ?? null,
      emptyFields: await observe(() => store.hMGet(missing, [])),
      namedField: await observe(() => store.hMGet(missing, ['field'])),
    };
  } finally {
    await store.del(claim, rank, balance);
  }
}
