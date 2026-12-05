import type { RedisClient } from '@devvit/web/server';

export type ScoreStore = Pick<RedisClient, 'hSetNX' | 'hGet' | 'hGetAll'>;
const key = (day: string) => `grid:v1:day:${day}`;

export async function acceptScore(
  store: ScoreStore,
  day: string,
  player: string,
  score: number
) {
  if (await store.hSetNX(key(day), player, String(score)))
    return { score, accepted: true };
  const saved = await store.hGet(key(day), player);
  if (saved == null)
    throw Error('Accepted daily score unavailable. Retry the request.');
  return { score: Number(saved), accepted: false };
}

export async function standings(
  store: ScoreStore,
  day: string,
  player?: string,
  offset = 0
) {
  const records = await store.hGetAll(key(day));
  const ranked = Object.entries(records).map(([id, value]) => ({
    id,
    score: Number(value),
  }));
  ranked.sort(
    (a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
  const history = [];
  if (player) {
    const midnight = Date.parse(day + 'T00:00:00Z');
    const dates = Array.from({ length: 7 }, (_, i) =>
      new Date(midnight - i * 86400000).toISOString().slice(0, 10)
    );
    const values = await Promise.all(
      dates.map((date, index) =>
        index === 0 ? records[player] : store.hGet(key(date), player)
      )
    );
    for (const [i, date] of dates.entries()) {
      const value = values[i];
      if (value != null) history.push({ day: date, score: Number(value) });
    }
  }
  return { leaders: ranked.slice(offset, offset + 5), history };
}
