import { createDevvitTest } from '@devvit/test/server/vitest';
import { redis, scheduler } from '@devvit/web/server';
import { expect, vi } from 'vitest';

const test = createDevvitTest();
async function openPuzzle({ day }) {
  await redis.set('active-puzzle', day);
}
test('records midnight rollover, exercises the handler, and cancels the one-shot', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  try {
    vi.setSystemTime(new Date('2026-12-04T23:59:59Z'));
    const due = new Date('2026-12-05T00:00:00Z');
    const data = { day: due.toISOString().slice(0, 10) };
    const id = await scheduler.runJob({ name: 'open-puzzle', runAt: due, data });
    const [job] = await scheduler.listJobs();
    expect(job).toMatchObject({ id, name: 'open-puzzle', runAt: due, data });
    await redis.set('active-puzzle', '2026-12-04');
    vi.setSystemTime(due);
    expect(await redis.get('active-puzzle')).toBe('2026-12-04');
    await openPuzzle(job.data);
    expect(await redis.get('active-puzzle')).toBe('2026-12-05');
    await scheduler.cancelJob(id);
    expect(await scheduler.listJobs()).toEqual([]);
  } finally {
    vi.useRealTimers();
  }
});
