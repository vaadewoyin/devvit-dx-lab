import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { api } from '../src/server/routes/api.ts';

const local = new Hono();
local.route('/api', api);
local.get('/', (c) => c.redirect('/game.html'));
local.use('*', serveStatic({ root: './dist/client' }));
serve({ fetch: local.fetch, hostname: '127.0.0.1', port: 4173 }, () => {
  console.log('Daily Memory Grid is ready at http://127.0.0.1:4173/');
});
