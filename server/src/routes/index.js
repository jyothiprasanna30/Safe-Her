import { Router } from 'express';
import { asyncHandler as h } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter, emergencyLimiter } from '../middleware/security.js';
import * as auth from '../controllers/auth.js';
import * as profile from '../controllers/profile.js';
import * as contacts from '../controllers/contacts.js';
import * as emergency from '../controllers/emergency.js';

export function apiRoutes(providers) {
  const r = Router();

  r.post('/auth/register', authLimiter, h(auth.register));
  r.post('/auth/login', authLimiter, h(auth.login));
  r.post('/auth/logout', auth.logout);
  r.get('/auth/me', requireAuth, auth.me);

  r.use(requireAuth);

  r.get('/profile', profile.getProfile);
  r.put('/profile', h(profile.updateProfile));

  r.get('/contacts', h(contacts.listContacts));
  r.post('/contacts', h(contacts.createContact));
  r.put('/contacts/:id', h(contacts.updateContact));
  r.delete('/contacts/:id', h(contacts.deleteContact));

  r.get('/voice/settings', profile.getVoice);
  r.put('/voice/settings', h(profile.updateVoice));

  r.post('/emergency-events', emergencyLimiter, h(emergency.createEvent));
  r.get('/emergency-events', h(emergency.listEvents));
  r.get('/emergency-events/:id', h(emergency.getEvent));
  r.post('/emergency-events/:id/notify', emergencyLimiter, h(emergency.makeNotify(providers)));
  r.post('/emergency-events/:id/refresh', emergencyLimiter, h(emergency.makeRefresh(providers)));

  return r;
}
