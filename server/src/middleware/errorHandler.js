import { config } from '../config.js';

const DB_DOWN = new Set(['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ECONNRESET', '57P01', '08006', '08001', '08004', '53300']);

export const notFound = (_req, res) => res.status(404).json({ error: 'Not found.' });

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large.' });
  if (DB_DOWN.has(err.code) || /DATABASE_URL|Connection terminated|timeout exceeded when trying to connect/i.test(err.message || '')) {
    console.error('[db]', err.message);
    return res.status(503).json({ error: 'The database is temporarily unavailable. Please try again.' });
  }
  const status = err.status || 500;
  if (status >= 500) console.error(`[error] ${req.method} ${req.originalUrl}:`, config.isProd ? err.message : err);
  const body = { error: status >= 500 && config.isProd ? 'Something went wrong on our side.' : err.message };
  if (err.details) body.fields = err.details;
  res.status(status).json(body);
}
