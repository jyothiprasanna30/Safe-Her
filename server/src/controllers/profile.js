import { query } from '../database/pool.js';
import { AppError, parse } from '../utils/errors.js';
import { profileSchema, voiceSchema } from '../utils/schemas.js';
import { publicUser } from '../middleware/auth.js';

export const getProfile = (req, res) => res.json({ user: publicUser(req.user) });

export async function updateProfile(req, res) {
  const d = parse(profileSchema, req.body);
  const image = d.profile_image === undefined ? req.user.profile_image : d.profile_image;
  try {
    const { rows } = await query(
      `UPDATE users SET full_name=$2,email=$3,phone=$4,profile_image=$5,updated_at=now() WHERE id=$1 RETURNING *`,
      [req.user.id, d.full_name, d.email, d.phone, image]
    );
    res.json({ user: publicUser(rows[0]) });
  } catch (e) {
    if (e.code === '23505') throw new AppError(409, 'That email is already used by another account.', { email: 'Email already in use.' });
    throw e;
  }
}

const voiceView = (u) => ({
  activation_phrase: u.activation_phrase,
  speaker_verification_enabled: false,
  speaker_verification_supported: false,
  mode: 'phrase-only'
});

export const getVoice = (req, res) => res.json(voiceView(req.user));

export async function updateVoice(req, res) {
  const d = parse(voiceSchema, req.body);
  const { rows } = await query('UPDATE users SET activation_phrase=$2, speaker_verification_enabled=FALSE, updated_at=now() WHERE id=$1 RETURNING *', [req.user.id, d.activation_phrase]);
  res.json(voiceView(rows[0]));
}
