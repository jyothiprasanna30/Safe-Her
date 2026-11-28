import bcrypt from 'bcrypt';
import { query } from '../database/pool.js';
import { AppError, parse } from '../utils/errors.js';
import { registerSchema, loginSchema } from '../utils/schemas.js';
import { setAuthCookie, clearAuthCookie, publicUser } from '../middleware/auth.js';

const ROUNDS = process.env.NODE_ENV === 'test' ? 4 : 12;
const DUMMY_HASH = bcrypt.hashSync('safeher-dummy-password', ROUNDS);

export async function register(req, res) {
  const d = parse(registerSchema, req.body);
  const hash = await bcrypt.hash(d.password, ROUNDS);
  try {
    const { rows } = await query(
      'INSERT INTO users (full_name,email,phone,password_hash) VALUES ($1,$2,$3,$4) RETURNING *',
      [d.full_name, d.email, d.phone, hash]
    );
    setAuthCookie(res, rows[0].id);
    res.status(201).json({ user: publicUser(rows[0]) });
  } catch (e) {
    if (e.code === '23505') throw new AppError(409, 'An account with this email already exists.', { email: 'Email already registered.' });
    throw e;
  }
}

export async function login(req, res) {
  const d = parse(loginSchema, req.body);
  const { rows } = await query('SELECT * FROM users WHERE lower(email)=$1', [d.email]);
  const ok = await bcrypt.compare(d.password, rows[0]?.password_hash || DUMMY_HASH);
  if (!rows[0] || !ok) throw new AppError(401, 'Incorrect email or password.');
  setAuthCookie(res, rows[0].id);
  res.json({ user: publicUser(rows[0]) });
}

export function logout(_req, res) {
  clearAuthCookie(res);
  res.json({ ok: true });
}

export const me = (req, res) => res.json({ user: publicUser(req.user) });
