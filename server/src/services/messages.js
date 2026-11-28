const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const mapsLink = (e) =>
  e.location_available && e.latitude != null ? `https://www.google.com/maps?q=${e.latitude},${e.longitude}` : null;

const when = (d) => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'medium' }) + ' IST';

export function buildSms(user, event) {
  return [
    'SAFEHER DEMONSTRATION ALERT', '',
    'An activation was detected by SafeHer.', '',
    `User: ${user.full_name}`,
    `Activation phrase: ${event.activation_phrase}`,
    `Time: ${when(event.created_at)}`,
    `Location: ${mapsLink(event) || 'Location Unavailable'}`, '',
    'This is an academic project demonstration alert, not a verified emergency dispatch.'
  ].join('\n');
}

export function buildEmail(user, event) {
  const link = mapsLink(event);
  const subject = `SafeHer Demonstration Alert — ${user.full_name}`;
  const text = buildSms(user, event);
  const row = (k, v) => `<tr><td style="padding:8px 0;color:#6b6480;width:140px;vertical-align:top">${k}</td><td style="padding:8px 0;color:#1f1535;font-weight:600">${v}</td></tr>`;
  const html = `<!doctype html><html><body style="margin:0;background:#f4f0fb;font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:16px;overflow:hidden">
<tr><td style="background:#4c1d95;padding:22px 28px;color:#fff;font-size:22px;font-weight:700">SafeHer <span style="font-weight:400;font-size:14px;opacity:.85">Demonstration Alert</span></td></tr>
<tr><td style="padding:28px">
<p style="margin:0 0 16px;color:#1f1535;font-size:16px">An activation was detected by SafeHer for <strong>${esc(user.full_name)}</strong>.</p>
<table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #ece6f7;border-bottom:1px solid #ece6f7">
${row('User', esc(user.full_name))}${row('Activation phrase', esc(event.activation_phrase))}${row('Time', esc(when(event.created_at)))}
${row('Location', link ? `<a href="${link}" style="color:#6d28d9">Open in Google Maps</a>` : 'Location unavailable')}
</table>
<p style="margin:20px 0 0;padding:12px 14px;background:#f4f0fb;border-radius:10px;color:#4c1d95;font-size:13px;line-height:1.5">This is an academic project demonstration alert from SafeHer, not a verified emergency dispatch. No emergency services have been contacted.</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject, html, text };
}
