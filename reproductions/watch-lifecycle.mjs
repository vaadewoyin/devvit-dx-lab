import test from 'node:test';
import assert from 'node:assert/strict';
import Redis from 'ioredis-mock';
import { RedisMock } from './RedisMock.mjs';

test('second watched key invalidates the queue and consumes the handle', async () => {
  const conn = new Redis();
  const mock = new RedisMock(conn, 'lifecycle');
  const api = mock.plugin;
  try {
    const id = await api.Watch({keys: ['first', 'second']});
    await api.Multi(id);
    await api.Set({key:'first',value:'queued',transactionId:id});
    assert.equal(await conn.get('lifecycle:first'), null);
    await api.Set({key:'second',value:'winner'});
    await assert.rejects(api.Exec(id), /transaction failed/);
    assert.equal(await conn.get('lifecycle:first'), null);
    assert.equal(await conn.get('lifecycle:second'), 'winner');
    await assert.rejects(api.Exec(id), /closed transaction/);
  } finally {
    await mock.clear();
    conn.disconnect();
  }
});
