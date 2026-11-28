import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { AppError } from '../utils/errors.js';

// CSRF defence for cookie auth: SameSite=Lax cookie + required custom header
// (cross-site pages cannot add it without a CORS preflight) + Origin check.
export function csrfProtection(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('x-safeher-csrf') !== '1') return next(new AppError(403, 'Request blocked: missing CSRF header.'));
  const origin = req.get('origin');
  if (origin) {
    let host;
    try { host = new URL(origin).host; } catch { return next(new AppError(403, 'Request blocked: invalid origin.')); }
    if (host !== req.get('host') && origin !== config.clientOrigin) return next(new AppError(403, 'Request blocked: untrusted origin.'));
  }
  next();
}

const limiter = (windowMs, max, message) =>
  rateLimit({
    windowMs, max: process.env.NODE_ENV === 'test' ? 10_000 : max,
    standardHeaders: true, legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ error: message })
  });

export const apiLimiter = limiter(15 * 60 * 1000, 600, 'Too many requests. Please slow down.');
export const authLimiter = limiter(15 * 60 * 1000, 20, 'Too many sign-in attempts. Try again in 15 minutes.');
export const emergencyLimiter = limiter(60 * 1000, 20, 'Too many emergency requests. Please wait a minute.');
