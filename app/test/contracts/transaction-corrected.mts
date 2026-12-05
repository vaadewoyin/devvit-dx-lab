// Isolated documentation example. Do not automatically replay a debit after an ambiguous EXEC.
import type { RedisClient } from '@devvit/web/server';

export async function deductBalance(
  store: RedisClient,
  key: string,
  cost: number
) {
  if (!Number.isSafeInteger(cost) || cost <= 0) throw Error('Invalid cost');
  const tx = await store.watch(key);
  let balance: number;
  try {
    const raw = await store.get(key);
    balance = Number(raw ?? 0);
    if (!Number.isSafeInteger(balance) || balance < 0)
      throw Error('Invalid balance');
  } catch (error) {
    await tx.unwatch();
    throw error;
  }
  if (balance < cost) {
    await tx.unwatch();
    return 'insufficient';
  }
  await tx.multi();
  try {
    await tx.set(key, String(balance - cost));
  } catch (error) {
    await tx.discard();
    throw error;
  }
  const reply = await tx.exec();
  if (Array.isArray(reply) && reply.length === 1 && reply[0] === 'OK')
    return 'committed';
  throw Error('Unconfirmed EXEC outcome; reconcile before retrying');
}
