import { query } from '../database/pool.js';
import { buildSms, buildEmail } from './messages.js';

export const NOT_CONFIGURED = {
  SMS: 'SMS provider (Twilio) is not configured on the server.',
  EMAIL: 'Email provider (Resend) is not configured on the server.'
};

async function updateLog(id, fields) {
  await query(
    `UPDATE notification_logs SET delivery_status=$2, provider_message_id=COALESCE($3, provider_message_id), error_message=$4, updated_at=now() WHERE id=$1`,
    [id, fields.status, fields.id ?? null, fields.error ?? null]
  );
}

/** Dispatch SMS + email for an event. Each channel/contact is independent. */
export async function dispatchEvent({ user, event, providers }) {
  const { rows: contacts } = await query(
    `SELECT * FROM trusted_contacts WHERE user_id=$1 AND consent_confirmed=TRUE AND
     ((sms_enabled AND phone IS NOT NULL) OR (email_enabled AND email IS NOT NULL)) ORDER BY created_at`,
    [user.id]
  );
  const email = buildEmail(user, event);
  const smsBody = buildSms(user, event);
  const tasks = [];

  for (const c of contacts) {
    if (c.sms_enabled && c.phone) tasks.push({ c, channel: 'SMS', recipient: c.phone, provider: providers.sms });
    if (c.email_enabled && c.email) tasks.push({ c, channel: 'EMAIL', recipient: c.email, provider: providers.email });
  }

  // Create pending rows first (unique constraint prevents duplicate rows per event/contact/channel).
  for (const t of tasks) {
    const { rows } = await query(
      `INSERT INTO notification_logs (event_id,user_id,contact_id,contact_name,channel,recipient,provider)
       VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (event_id,contact_id,channel) DO NOTHING RETURNING id`,
      [event.id, user.id, t.c.id, t.c.contact_name, t.channel, t.recipient, t.provider.name]
    );
    t.logId = rows[0]?.id; // undefined => already exists, never re-send
  }

  await Promise.all(
    tasks.filter((t) => t.logId).map(async (t) => {
      try {
        if (!t.provider.isConfigured()) return updateLog(t.logId, { status: 'failed', error: NOT_CONFIGURED[t.channel] });
        const r = t.channel === 'SMS'
          ? await t.provider.send({ to: t.recipient, body: smsBody })
          : await t.provider.send({ to: t.recipient, ...email });
        return updateLog(t.logId, r.ok ? { status: r.status, id: r.id } : { status: 'failed', error: r.error });
      } catch (e) {
        return updateLog(t.logId, { status: 'failed', error: `Unexpected error: ${e.message}` });
      }
    })
  );

  const { rows: logs } = await query('SELECT delivery_status FROM notification_logs WHERE event_id=$1', [event.id]);
  let status = 'no_recipients';
  if (logs.length) {
    const failed = logs.filter((l) => l.delivery_status === 'failed').length;
    status = failed === 0 ? 'completed' : failed === logs.length ? 'failed' : 'partial_failure';
  }
  await query('UPDATE emergency_events SET event_status=$2 WHERE id=$1', [event.id, status]);
  return status;
}

/** Ask the providers for the latest status of messages that are not final yet. */
export async function refreshStatuses({ eventId, userId, providers }) {
  const { rows } = await query(
    `SELECT * FROM notification_logs WHERE event_id=$1 AND user_id=$2 AND provider_message_id IS NOT NULL
     AND delivery_status IN ('accepted','unknown','pending')`,
    [eventId, userId]
  );
  await Promise.all(
    rows.map(async (l) => {
      const provider = l.channel === 'SMS' ? providers.sms : providers.email;
      if (!provider.isConfigured()) return;
      const r = await provider.fetchStatus(l.provider_message_id);
      if (r.ok) await updateLog(l.id, { status: r.status, error: r.error });
    })
  );
}

