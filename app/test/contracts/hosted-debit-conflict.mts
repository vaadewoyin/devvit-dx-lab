// Drive the actual corrected documentation example through a single known conflict.
import { randomUUID } from 'node:crypto';
import type { RedisClient } from '@devvit/web/server';
import { deductBalance } from './transaction-corrected.mts';

export async function compareDebitConflict(store: RedisClient) {
  const key = 'phase4:debit:' + randomUUID();
  await store.set(key, '5');
  try {
    // Inject only between the real hosted read and MULTI. All operations use the SDK.
    const reader = new Proxy(store, {
      get(target, property) {
        if (property === 'get') {
          return async (readKey: string) => {
            const observed = await target.get(readKey);
            await target.set(readKey, '9');
            return observed;
          };
        }
        const value = Reflect.get(target, property);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
    let outcome: string;
    try {
      outcome = await deductBalance(reader, key, 2);
    } catch (error) {
      outcome = String(error);
    }
    return { outcome, balanceAfter: await store.get(key) };
  } finally {
    await store.del(key);
  }
}
