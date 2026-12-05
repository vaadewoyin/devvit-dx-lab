import { Hono } from 'hono';
import { isSelection, patternFor, score } from '../core/rules.ts';

import { acceptScore, standings, type ScoreStore } from '../core/scores.ts';

type Session = { store?: ScoreStore; player?: string };
const today = () => new Date().toISOString().slice(0, 10);
export function createApi(session: () => Session) {
  const api = new Hono();

  api.get('/round', async (c) => {
    const day = today();
    const { store, player } = session();
    const board = store ? await standings(store, day, player) : undefined;
    return c.json({
      day,
      targets: patternFor(day),
      board,
      ranked: Boolean(store && player),
    });
  });

  api.post('/score', async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body.day !== 'string' || !isSelection(body.cells)) {
      return c.json({ message: 'Choose five different cells.' }, 400);
    }
    const day = today();
    if (body.day !== day) {
      return c.json(
        { message: 'A new UTC puzzle is ready. Reload to play.' },
        409
      );
    }
    const points = score(day, body.cells);
    const { store, player } = session();
    if (!store || !player) return c.json({ score: points });
    return c.json(await acceptScore(store, day, player, points));
  });

  return api;
}

// The standalone preview serves anonymous practice rounds.
export const api = createApi(() => ({}));
