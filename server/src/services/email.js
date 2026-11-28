import { Resend } from 'resend';
import { config } from '../config.js';

export function mapResendEvent(e) {
  if (['queued', 'sent', 'scheduled', 'delivery_delayed'].includes(e)) return 'accepted';
  if (e === 'delivered' || e === 'opened' || e === 'clicked') return 'delivered';
  if (['bounced', 'failed', 'complained', 'canceled'].includes(e)) return 'failed';
  return 'unknown';
}

let client;
const getClient = () => (client ||= new Resend(config.resend.apiKey));

export const emailProvider = {
  name: 'resend',
  isConfigured: () => Boolean(config.resend.apiKey && config.resend.fromEmail),
  async send({ to, subject, html, text }) {
    try {
      const { data, error } = await getClient().emails.send({ from: config.resend.fromEmail, to: [to], subject, html, text });
      if (error) return { ok: false, error: `Resend error: ${error.message || error.name}` };
      return { ok: true, id: data.id, status: 'accepted' };
    } catch (e) {
      return { ok: false, error: `Resend error: ${e.message}` };
    }
  },
  async fetchStatus(id) {
    try {
      const { data, error } = await getClient().emails.get(id);
      if (error) return { ok: false, error: `Resend error: ${error.message || error.name}` };
      const status = mapResendEvent(data.last_event);
      return { ok: true, status, error: status === 'failed' ? `Resend reported: ${data.last_event}` : null };
    } catch (e) {
      return { ok: false, error: `Resend error: ${e.message}` };
    }
  }
};
