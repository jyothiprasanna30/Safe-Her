import { query } from '../database/pool.js';
import { AppError, parse } from '../utils/errors.js';
import { createEventSchema, idParam } from '../utils/schemas.js';
import { dispatchEvent, refreshStatuses } from '../services/notifier.js';
import { mapsLink } from '../services/messages.js';

const COOLDOWN_SECONDS = 20;

async function loadEvent(id, userId) {
  const { rows } = await query('SELECT * FROM emergency_events WHERE id=$1 AND user_id=$2', [id, userId]);
  if (!rows[0]) throw new AppError(404, 'Event not found.');
  return rows[0];
}

async function withLogs(events) {
  if (!events.length) return [];
  const { rows } = await query(
    `SELECT id,event_id,contact_id,contact_name,channel,recipient,provider,provider_message_id,delivery_status,error_message,created_at,updated_at
     FROM notification_logs WHERE event_id = ANY($1::uuid[]) ORDER BY contact_name, channel`,
    [events.map((e) => e.id)]
  );
  return events.map((e) => ({ ...e, maps_link: mapsLink(e), notifications: rows.filter((l) => l.event_id === e.id) }));
}

export async function createEvent(req, res) {
  const d = parse(createEventSchema, req.body);
  if (!req.user.activation_phrase) throw new AppError(400, 'Set an activation phrase before using monitoring.');

  const existing = await query('SELECT * FROM emergency_events WHERE user_id=$1 AND idempotency_key=$2', [req.user.id, d.idempotency_key]);
  if (existing.rows[0]) return res.json({ event: (await withLogs(existing.rows))[0], duplicate: true });

  const recent = await query(
    `SELECT 1 FROM emergency_events WHERE user_id=$1 AND created_at > now() - ($2 || ' seconds')::interval LIMIT 1`,
    [req.user.id, String(COOLDOWN_SECONDS)]
  );
  if (recent.rows[0]) throw new AppError(429, 'An activation was just recorded. Please wait a few seconds before triggering again.');

  const hasLoc = d.latitude != null && d.longitude != null;
  const { rows } = await query(
    `INSERT INTO emergency_events (user_id,activation_phrase,latitude,longitude,location_available,idempotency_key)
     VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (user_id,idempotency_key) DO NOTHING RETURNING *`,
    [req.user.id, req.user.activation_phrase, hasLoc ? d.latitude : null, hasLoc ? d.longitude : null, hasLoc, d.idempotency_key]
  );
  if (!rows[0]) {
    const again = await query('SELECT * FROM emergency_events WHERE user_id=$1 AND idempotency_key=$2', [req.user.id, d.idempotency_key]);
    return res.json({ event: (await withLogs(again.rows))[0], duplicate: true });
  }
  res.status(201).json({ event: (await withLogs(rows))[0], duplicate: false });
}

export const makeNotify = (providers) => async (req, res) => {
  const id = parse(idParam, req.params.id);
  const event = await loadEvent(id, req.user.id);
  // Atomic claim: only one request can move created -> dispatching, so messages are never sent twice.
  const claim = await query(
    `UPDATE emergency_events SET event_status='dispatching' WHERE id=$1 AND user_id=$2 AND event_status='created' RETURNING *`,
    [id, req.user.id]
  );
  if (!claim.rows[0]) {
    return res.status(409).json({ error: 'Alerts for this event were already dispatched.', event: (await withLogs([event]))[0] });
  }
  await dispatchEvent({ user: req.user, event: claim.rows[0], providers });
  res.json({ event: (await withLogs([await loadEvent(id, req.user.id)]))[0] });
};

export const makeRefresh = (providers) => async (req, res) => {
  const id = parse(idParam, req.params.id);
  await loadEvent(id, req.user.id);
  await refreshStatuses({ eventId: id, userId: req.user.id, providers });
  res.json({ event: (await withLogs([await loadEvent(id, req.user.id)]))[0] });
};

export async function listEvents(req, res) {
  const limit = Math.min(Number(req.query.limit) || 25, 100);
  const { rows } = await query('SELECT * FROM emergency_events WHERE user_id=$1 ORDER BY created_at DESC LIMIT $2', [req.user.id, limit]);
  res.json({ events: await withLogs(rows) });
}

export async function getEvent(req, res) {
  const id = parse(idParam, req.params.id);
  res.json({ event: (await withLogs([await loadEvent(id, req.user.id)]))[0] });
}
