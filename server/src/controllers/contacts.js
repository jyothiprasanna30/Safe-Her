import { query } from '../database/pool.js';
import { AppError, parse } from '../utils/errors.js';
import { contactSchema, idParam } from '../utils/schemas.js';

export const MAX_CONTACTS = 5;

export async function listContacts(req, res) {
  const { rows } = await query('SELECT * FROM trusted_contacts WHERE user_id=$1 ORDER BY created_at', [req.user.id]);
  res.json({ contacts: rows, max: MAX_CONTACTS });
}

export async function createContact(req, res) {
  const d = parse(contactSchema, req.body);
  // Lock the user row so concurrent requests cannot exceed the limit.
  const { getPool } = await import('../database/pool.js');
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT id FROM users WHERE id=$1 FOR UPDATE', [req.user.id]);
    const { rows: [{ n }] } = await client.query('SELECT count(*)::int AS n FROM trusted_contacts WHERE user_id=$1', [req.user.id]);
    if (n >= MAX_CONTACTS) throw new AppError(400, `You can save up to ${MAX_CONTACTS} trusted contacts.`);
    const { rows } = await client.query(
      `INSERT INTO trusted_contacts (user_id,contact_name,phone,email,sms_enabled,email_enabled,consent_confirmed)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [req.user.id, d.contact_name, d.phone, d.email, d.sms_enabled, d.email_enabled, d.consent_confirmed]
    );
    await client.query('COMMIT');
    res.status(201).json({ contact: rows[0] });
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

export async function updateContact(req, res) {
  const id = parse(idParam, req.params.id);
  const d = parse(contactSchema, req.body);
  const { rows } = await query(
    `UPDATE trusted_contacts SET contact_name=$3,phone=$4,email=$5,sms_enabled=$6,email_enabled=$7,consent_confirmed=$8,updated_at=now()
     WHERE id=$1 AND user_id=$2 RETURNING *`,
    [id, req.user.id, d.contact_name, d.phone, d.email, d.sms_enabled, d.email_enabled, d.consent_confirmed]
  );
  if (!rows[0]) throw new AppError(404, 'Contact not found.');
  res.json({ contact: rows[0] });
}

export async function deleteContact(req, res) {
  const id = parse(idParam, req.params.id);
  const { rowCount } = await query('DELETE FROM trusted_contacts WHERE id=$1 AND user_id=$2', [id, req.user.id]);
  if (!rowCount) throw new AppError(404, 'Contact not found.');
  res.json({ ok: true });
}
