import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import {
  context,
  redis,
  createServer,
  getServerPort,
} from '@devvit/web/server';
import { createApi } from './routes/api';
import { menu } from './routes/menu';
import { triggers } from './routes/triggers';

const app = new Hono();
const internal = new Hono();

internal.route('/menu', menu);
internal.route('/triggers', triggers);

app.route(
  '/api',
  createApi(() => ({ store: redis, player: context.userId }))
);
app.route('/internal', internal);

serve({
  fetch: app.fetch,
  createServer,
  port: getServerPort(),
});
