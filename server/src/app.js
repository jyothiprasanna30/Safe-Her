import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { query } from './database/pool.js';
import { apiRoutes } from './routes/index.js';
import { csrfProtection, apiLimiter } from './middleware/security.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { smsProvider } from './services/sms.js';
import { emailProvider } from './services/email.js';

const clientDist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

export function createApp(providers = { sms: smsProvider, email: emailProvider }) {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'https://fonts.gstatic.com'],
          'img-src': ["'self'", 'data:', 'https://*.googleapis.com', 'https://*.gstatic.com'],
          'upgrade-insecure-requests': null
        }
      }
    })
  );
  app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'microphone=(self), geolocation=(self), camera=()');
    next();
  });
  app.use(express.json({ limit: '400kb' }));
  app.use(cookieParser());

  app.get('/health', async (_req, res) => {
    try {
      await query('SELECT 1');
      res.json({ status: 'ok', database: 'up', time: new Date().toISOString() });
    } catch {
      res.status(503).json({ status: 'degraded', database: 'down', time: new Date().toISOString() });
    }
  });

  app.use('/api', apiLimiter, csrfProtection, apiRoutes(providers));
  app.use('/api', notFound);

  if (fs.existsSync(path.join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist, { index: false, maxAge: '1h', setHeaders: (res, p) => { if (/(sw\.js|index\.html)$/.test(p)) res.setHeader('Cache-Control', 'no-cache'); } }));
    app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  } else {
    app.get('/', (_req, res) => res.json({ name: 'SafeHer API', note: 'Client build not found. Run "npm run build" for production.' }));
  }

  app.use(errorHandler);
  return app;
}
