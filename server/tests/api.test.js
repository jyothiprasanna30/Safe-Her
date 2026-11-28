import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ||= 'postgres://safeher:safeher@localhost:5433/safeher_test';
process.env.JWT_SECRET = 'x'.repeat(40);

const { createApp } = await import('../src/app.js');
const { runMigrations } = await import('../src/database/migrate.js');
const { query, closePool } = await import('../src/database/pool.js');

// Mock providers: never contact Twilio or Resend.
const calls = { sms: [], email: [] };
const behavior = { sms: 'ok', email: 'ok', configured: true };
const mkProvider = (kind) => ({
  name: kind === 'sms' ? 'twilio' : 'resend',
  isConfigured: () => behavior.configured,
  async send(payload) {
    calls[kind].push(payload);
    if (behavior[kind] === 'fail') return { ok: false, error: `${kind} rejected` };
    return { ok: true, id: `${kind}-id-${calls[kind].length}`, status: 'accepted' };
  },
  async fetchStatus() { return { ok: true, status: 'delivered', error: null }; }
});
const app = createApp({ sms: mkProvider('sms'), email: mkProvider('email') });
const H = { 'x-safeher-csrf': '1' };

const agent = () => request.agent(app);
async function signup(name = 'Asha Rao', email = `a${Math.random().toString(36).slice(2)}@example.com`) {
  const a = agent();
  const res = await a.post('/api/auth/register').set(H).send({ full_name: name, email, phone: '+919876543210', password: 'Passw0rdX' });
  assert.equal(res.status, 201);
  return { a, email, user: res.body.user };
}
const contact = (o = {}) => ({ contact_name: 'Mom', phone: '+919811111111', email: 'mom@example.com', sms_enabled: true, email_enabled: true, consent_confirmed: true, ...o });
const key = () => 'key_' + Math.random().toString(36).slice(2, 12);

before(async () => { await runMigrations(() => {}); });
after(async () => { await closePool(); });
beforeEach(() => { calls.sms = []; calls.email = []; behavior.sms = behavior.email = 'ok'; behavior.configured = true; });

test('health endpoint reports database up', async () => {
  const r = await request(app).get('/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.database, 'up');
});

test('registration hashes password, sets httpOnly cookie, hides hash', async () => {
  const { a, email, user } = await signup();
  assert.equal(user.password_hash, undefined);
  const { rows } = await query('SELECT password_hash FROM users WHERE lower(email)=$1', [email]);
  assert.match(rows[0].password_hash, /^\$2[aby]\$/);
  assert.notEqual(rows[0].password_hash, 'Passw0rdX');
  const raw = await request(app).post('/api/auth/login').set(H).send({ email, password: 'Passw0rdX' });
  assert.match(raw.headers['set-cookie'][0], /HttpOnly/i);
  assert.match(raw.headers['set-cookie'][0], /SameSite=Lax/i);
  assert.equal((await a.get('/api/auth/me')).status, 200);
});

test('duplicate email and weak passwords are rejected', async () => {
  const { email } = await signup();
  const dup = await request(app).post('/api/auth/register').set(H).send({ full_name: 'X Y', email: email.toUpperCase(), password: 'Passw0rdX' });
  assert.equal(dup.status, 409);
  const weak = await request(app).post('/api/auth/register').set(H).send({ full_name: 'X Y', email: 'w@example.com', password: 'short' });
  assert.equal(weak.status, 400);
});

test('login, wrong password, logout', async () => {
  const { email } = await signup();
  const bad = await request(app).post('/api/auth/login').set(H).send({ email, password: 'WrongPass1' });
  assert.equal(bad.status, 401);
  const a = agent();
  assert.equal((await a.post('/api/auth/login').set(H).send({ email, password: 'Passw0rdX' })).status, 200);
  assert.equal((await a.get('/api/auth/me')).status, 200);
  await a.post('/api/auth/logout').set(H);
  assert.equal((await a.get('/api/auth/me')).status, 401);
});

test('protected routes require authentication', async () => {
  for (const p of ['/api/profile', '/api/contacts', '/api/voice/settings', '/api/emergency-events']) {
    assert.equal((await request(app).get(p)).status, 401, p);
  }
});

test('CSRF: state-changing requests need header and trusted origin', async () => {
  const { a } = await signup();
  assert.equal((await a.put('/api/profile').send({})).status, 403);
  const evil = await a.put('/api/voice/settings').set(H).set('Origin', 'https://evil.example').send({ activation_phrase: 'help me now' });
  assert.equal(evil.status, 403);
});

test('profile update and email conflict', async () => {
  const { a } = await signup();
  const other = await signup();
  const ok = await a.put('/api/profile').set(H).send({ full_name: 'Asha K Rao', email: `asha.new${Date.now()}@example.com`, phone: '+91 98765 43211' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.phone, '+919876543211');
  const dup = await a.put('/api/profile').set(H).send({ full_name: 'Asha', email: other.email, phone: null });
  assert.equal(dup.status, 409);
});

test('contact CRUD, validation, consent, max five', async () => {
  const { a } = await signup();
  assert.equal((await a.post('/api/contacts').set(H).send(contact({ consent_confirmed: false }))).status, 400);
  assert.equal((await a.post('/api/contacts').set(H).send(contact({ phone: '98111' }))).status, 400);
  assert.equal((await a.post('/api/contacts').set(H).send(contact({ email: 'nope' }))).status, 400);
  assert.equal((await a.post('/api/contacts').set(H).send(contact({ phone: null, sms_enabled: true }))).status, 400);
  const c = await a.post('/api/contacts').set(H).send(contact());
  assert.equal(c.status, 201);
  const up = await a.put(`/api/contacts/${c.body.contact.id}`).set(H).send(contact({ contact_name: 'Mother', sms_enabled: false }));
  assert.equal(up.body.contact.contact_name, 'Mother');
  for (let i = 0; i < 4; i++) assert.equal((await a.post('/api/contacts').set(H).send(contact({ contact_name: `C${i}x` }))).status, 201);
  assert.equal((await a.post('/api/contacts').set(H).send(contact())).status, 400);
  assert.equal((await a.delete(`/api/contacts/${c.body.contact.id}`).set(H)).status, 200);
  assert.equal((await a.get('/api/contacts')).body.contacts.length, 4);
});

test('users cannot access each other\'s contacts or events', async () => {
  const u1 = await signup(); const u2 = await signup();
  const c = await u1.a.post('/api/contacts').set(H).send(contact());
  assert.equal((await u2.a.put(`/api/contacts/${c.body.contact.id}`).set(H).send(contact())).status, 404);
  assert.equal((await u2.a.delete(`/api/contacts/${c.body.contact.id}`).set(H)).status, 404);
  assert.equal((await u2.a.get('/api/contacts')).body.contacts.length, 0);
  await u1.a.put('/api/voice/settings').set(H).send({ activation_phrase: 'blue sky tonight' });
  const ev = await u1.a.post('/api/emergency-events').set(H).send({ idempotency_key: key() });
  const id = ev.body.event.id;
  assert.equal((await u2.a.get(`/api/emergency-events/${id}`)).status, 404);
  assert.equal((await u2.a.post(`/api/emergency-events/${id}/notify`).set(H)).status, 404);
  assert.equal((await u2.a.get('/api/emergency-events')).body.events.length, 0);
  assert.equal(calls.sms.length, 0);
});

test('activation phrase validation; speaker verification stays off', async () => {
  const { a } = await signup();
  assert.equal((await a.put('/api/voice/settings').set(H).send({ activation_phrase: 'help' })).status, 400);
  const ok = await a.put('/api/voice/settings').set(H).send({ activation_phrase: '  Red Lotus, now! ', speaker_verification_enabled: true });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.speaker_verification_enabled, false);
  assert.equal(ok.body.mode, 'phrase-only');
});

test('event requires a phrase; full dispatch records per-channel results without claiming delivery', async () => {
  const { a } = await signup();
  assert.equal((await a.post('/api/emergency-events').set(H).send({ idempotency_key: key() })).status, 400);
  await a.put('/api/voice/settings').set(H).send({ activation_phrase: 'red lotus now' });
  await a.post('/api/contacts').set(H).send(contact());
  await a.post('/api/contacts').set(H).send(contact({ contact_name: 'Sister', phone: null, sms_enabled: false, email: 's@example.com' }));
  const ev = await a.post('/api/emergency-events').set(H).send({ idempotency_key: key(), latitude: 16.3067, longitude: 80.4365 });
  assert.equal(ev.status, 201);
  assert.equal(ev.body.event.location_available, true);
  assert.match(ev.body.event.maps_link, /google\.com\/maps\?q=16\.3067,80\.4365/);
  const n = await a.post(`/api/emergency-events/${ev.body.event.id}/notify`).set(H);
  assert.equal(n.status, 200);
  assert.equal(n.body.event.event_status, 'completed');
  assert.equal(n.body.event.notifications.length, 3);
  assert.ok(n.body.event.notifications.every((l) => l.delivery_status === 'accepted' && l.provider_message_id));
  assert.equal(calls.sms.length, 1);
  assert.match(calls.sms[0].body, /SAFEHER DEMONSTRATION ALERT/);
  assert.match(calls.sms[0].body, /google\.com\/maps/);
  assert.equal(calls.email.length, 2);
  assert.match(calls.email[0].subject, /^SafeHer Demonstration Alert — Asha Rao$/);
  const rf = await a.post(`/api/emergency-events/${ev.body.event.id}/refresh`).set(H);
  assert.ok(rf.body.event.notifications.every((l) => l.delivery_status === 'delivered'));
});

test('GPS denied still dispatches with "Location Unavailable"', async () => {
  const { a } = await signup();
  await a.put('/api/voice/settings').set(H).send({ activation_phrase: 'red lotus now' });
  await a.post('/api/contacts').set(H).send(contact());
  const ev = await a.post('/api/emergency-events').set(H).send({ idempotency_key: key() });
  assert.equal(ev.body.event.location_available, false);
  await a.post(`/api/emergency-events/${ev.body.event.id}/notify`).set(H);
  assert.match(calls.sms[0].body, /Location Unavailable/);
});

test('partial failure: SMS fails, email still attempted and recorded', async () => {
  behavior.sms = 'fail';
  const { a } = await signup();
  await a.put('/api/voice/settings').set(H).send({ activation_phrase: 'red lotus now' });
  await a.post('/api/contacts').set(H).send(contact());
  const ev = await a.post('/api/emergency-events').set(H).send({ idempotency_key: key() });
  const n = await a.post(`/api/emergency-events/${ev.body.event.id}/notify`).set(H);
  assert.equal(n.body.event.event_status, 'partial_failure');
  const sms = n.body.event.notifications.find((l) => l.channel === 'SMS');
  const mail = n.body.event.notifications.find((l) => l.channel === 'EMAIL');
  assert.equal(sms.delivery_status, 'failed'); assert.match(sms.error_message, /rejected/);
  assert.equal(mail.delivery_status, 'accepted');
});

test('missing provider credentials are recorded as failed, never as success', async () => {
  behavior.configured = false;
  const { a } = await signup();
  await a.put('/api/voice/settings').set(H).send({ activation_phrase: 'red lotus now' });
  await a.post('/api/contacts').set(H).send(contact());
  const ev = await a.post('/api/emergency-events').set(H).send({ idempotency_key: key() });
  const n = await a.post(`/api/emergency-events/${ev.body.event.id}/notify`).set(H);
  assert.equal(n.body.event.event_status, 'failed');
  assert.ok(n.body.event.notifications.every((l) => l.delivery_status === 'failed' && /not configured/.test(l.error_message)));
  assert.equal(calls.sms.length + calls.email.length, 0);
});

test('duplicate triggers: same key is idempotent, concurrent notify sends once, cooldown blocks new key', async () => {
  const { a } = await signup();
  await a.put('/api/voice/settings').set(H).send({ activation_phrase: 'red lotus now' });
  await a.post('/api/contacts').set(H).send(contact());
  const k = key();
  const e1 = await a.post('/api/emergency-events').set(H).send({ idempotency_key: k });
  const e2 = await a.post('/api/emergency-events').set(H).send({ idempotency_key: k });
  assert.equal(e2.body.event.id, e1.body.event.id);
  assert.equal(e2.body.duplicate, true);
  const id = e1.body.event.id;
  const results = await Promise.all([1, 2, 3].map(() => a.post(`/api/emergency-events/${id}/notify`).set(H)));
  assert.equal(results.filter((r) => r.status === 200).length, 1);
  assert.equal(results.filter((r) => r.status === 409).length, 2);
  assert.equal(calls.sms.length, 1);
  assert.equal(calls.email.length, 1);
  assert.equal((await a.post('/api/emergency-events').set(H).send({ idempotency_key: key() })).status, 429);
});

test('event history lists events with notification results', async () => {
  const { a } = await signup();
  await a.put('/api/voice/settings').set(H).send({ activation_phrase: 'red lotus now' });
  await a.post('/api/contacts').set(H).send(contact());
  const ev = await a.post('/api/emergency-events').set(H).send({ idempotency_key: key() });
  await a.post(`/api/emergency-events/${ev.body.event.id}/notify`).set(H);
  const list = await a.get('/api/emergency-events');
  assert.equal(list.body.events.length, 1);
  assert.equal(list.body.events[0].notifications.length, 2);
  const one = await a.get(`/api/emergency-events/${ev.body.event.id}`);
  assert.equal(one.body.event.activation_phrase, 'red lotus now');
});

test('SQL injection attempt in login is treated as data', async () => {
  const r = await request(app).post('/api/auth/login').set(H).send({ email: "x@example.com' OR '1'='1", password: 'abc' });
  assert.equal(r.status, 400);
});
