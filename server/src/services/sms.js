import twilio from 'twilio';
import { config } from '../config.js';

// Map provider statuses to SafeHer statuses. Only "delivered" confirms delivery.
export function mapTwilioStatus(s) {
  if (['queued', 'accepted', 'scheduled', 'sending', 'sent'].includes(s)) return 'accepted';
  if (s === 'delivered') return 'delivered';
  if (['failed', 'undelivered', 'canceled'].includes(s)) return 'failed';
  return 'unknown';
}

let client;
const getClient = () => (client ||= twilio(config.twilio.accountSid, config.twilio.authToken));
const describe = (e) => `Twilio${e.code ? ` error ${e.code}` : ''}: ${e.message}`;

export const smsProvider = {
  name: 'twilio',
  isConfigured: () => Boolean(config.twilio.accountSid && config.twilio.authToken && config.twilio.phoneNumber),
  async send({ to, body }) {
    try {
      const m = await getClient().messages.create({ to, from: config.twilio.phoneNumber, body });
      return { ok: true, id: m.sid, status: mapTwilioStatus(m.status) };
    } catch (e) {
      return { ok: false, error: describe(e) };
    }
  },
  async fetchStatus(id) {
    try {
      const m = await getClient().messages(id).fetch();
      return { ok: true, status: mapTwilioStatus(m.status), error: m.errorCode ? `Twilio error ${m.errorCode}: ${m.errorMessage || m.status}` : null };
    } catch (e) {
      return { ok: false, error: describe(e) };
    }
  }
};
