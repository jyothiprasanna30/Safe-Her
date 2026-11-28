import pg from 'pg';
import { config } from '../config.js';

let pool;

export function getPool() {
  if (!pool) {
    if (!config.databaseUrl) throw new Error('DATABASE_URL is not configured.');
    const isLocal = /@(localhost|127\.0\.0\.1)(:|\/)/.test(config.databaseUrl);
    pool = new pg.Pool({
      connectionString: config.databaseUrl,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: isLocal ? false : { rejectUnauthorized: true }
    });
    pool.on('error', (err) => console.error('[db] idle client error:', err.message));
  }
  return pool;
}

export const query = (text, params) => getPool().query(text, params);

export async function closePool() {
  if (pool) { await pool.end(); pool = undefined; }
}
