// Run in the disposable copy prepared by run-redis-controls.sh.
import test from 'node:test';
import assert from 'node:assert/strict';
import Redis from 'ioredis-mock';
import { RedisMock } from './RedisMock.mjs';

function fixture(t) {
  const conn = new Redis();
  const mock = new RedisMock(conn, t.name);
  t.after(async () => { await mock.clear(); conn.disconnect(); });
  return { api: mock.plugin, conn };
}
async function queueScore(api, id) {
  await api.Multi(id);
  await api.Set({ key: 'attempt', value: 'stale', transactionId: id });
  await api.ZAdd({ key: 'rank', members: [{ member: 'p', score: 5 }], transactionId: id });
}
test('conflict rejects, preserves winner, skips rank, and permits a fresh transaction', async t => {
  const { api, conn } = fixture(t);
  const watch = () => api.Watch({keys: ['attempt']});
  const id = await watch();
  await api.Set({key: 'attempt', value: 'winner'});
  await queueScore(api, id);
  await assert.rejects(api.Exec(id), { message: '2 UNKNOWN: redis: transaction failed' });
  assert.equal((await api.Get({key:'attempt'})).value, 'winner');
  assert.equal(await conn.zcard(t.name + ':rank'), 0);
  await assert.rejects(api.Exec(id), /closed transaction/);
  const fresh = await watch();
  assert.equal((await api.Get({key: 'attempt'})).value,'winner');
  await api.Multi(fresh);
  await api.Set({key:'receipt', value:'seen', transactionId:fresh});
  assert.deepEqual((await api.Exec(fresh)).response,[{str:'OK'}]);
});
test('unrelated write permits both queued effects', async t => {
  const { api, conn } = fixture(t);
  const id = await api.Watch({keys:['attempt']});
  await api.Set({key:'other',value:'1'});
  await queueScore(api,id);
  assert.deepEqual((await api.Exec(id)).response,[{str:'OK'},{num:1}]);
  assert.equal((await api.Get({key:'attempt'})).value,'stale');
  assert.equal(await conn.zscore(t.name + ':rank','p'),'5');
});
test('changing then restoring a value still invalidates WATCH', async t => {
  const { api } = fixture(t);
  const put = value => api.Set({key:'attempt',value});
  await put('old');
  const id = await api.Watch({keys:['attempt']});
  await put('new');
  await put('old');
  await queueScore(api,id);
  await assert.rejects(api.Exec(id), /transaction failed/);
});
test('discard closes the handle without applying the queue',async t => {
  const { api,conn }=fixture(t);
  const id=await api.Watch({keys:['attempt']});
  await queueScore(api,id);
  await api.Discard(id);
  assert.equal(await conn.exists(t.name+':attempt'),0);
  await assert.rejects(api.Exec(id), /closed transaction/);
});
test('empty HMGET rejects with the observed hosted message',async t => {
  const { api }=fixture(t);
  await assert.rejects(api.HMGet({key:'hash',fields:[]}),
    {message:'3 INVALID_ARGUMENT: HMGET requires at least one field'});
});
test('HMGET preserves field order and the wire sentinel for missing fields',async t => {
  const { api }=fixture(t);
  await api.HSet({key:'hash',fv:[{field:'present',value:'value'}]});
  assert.deepEqual((await api.HMGet({key:'hash',fields:['absent','present']})).values,['','value']);
});
