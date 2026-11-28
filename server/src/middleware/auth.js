import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../database/pool.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const COOKIE = 'safeher_token';
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

export const cookieOptions = () => ({
  httpOnly: true,
  secure: config.isProd,
  sameSite: 'lax',
  path: '/',
  maxAge: SEVEN_DAYS
});

export const setAuthCookie = (res, userId) =>
  res.cookie(COOKIE, jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: '7d' }), cookieOptions());
export const clearAuthCookie = (res) => res.clearCookie(COOKIE, { ...cookieOptions(), maxAge: undefined });

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[COOKIE];
  if (!token) throw new AppError(401, 'Please sign in to continue.');
  let payload;
  try { payload = jwt.verify(token, config.jwtSecret); }
  catch { throw new AppError(401, 'Your session has expired. Please sign in again.'); }
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [payload.sub]);
  if (!rows[0]) throw new AppError(401, 'Account not found. Please sign in again.');
  req.user = rows[0];
  next();
});

export const publicUser = ({ password_hash, ...rest }) => ({ ...rest, speaker_verification_enabled: false });
