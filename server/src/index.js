import { config } from './config.js';
import { createApp } from './app.js';
import { closePool, query } from './database/pool.js';

const app = createApp();
const server = app.listen(config.port, '0.0.0.0', () => {
  console.log(`SafeHer listening on 0.0.0.0:${config.port} (${config.isProd ? 'production' : 'development'})`);
  if (!config.databaseUrl) console.warn('[config] DATABASE_URL is not set - API routes will fail until it is configured.');
  else query('SELECT 1').then(() => console.log('[db] connected')).catch((e) => console.warn('[db] not reachable yet:', e.message));
});

const shutdown = () => server.close(() => closePool().finally(() => process.exit(0)));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
