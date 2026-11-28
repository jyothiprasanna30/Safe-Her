import { z } from 'zod';

const trimmed = (min, max, label) =>
  z.string({ required_error: `${label} is required.` }).trim().min(min, `${label} is required.`).max(max, `${label} is too long.`);

export const email = z.string({ required_error: 'Email is required.' }).trim().toLowerCase().email('Enter a valid email address.').max(254);

// E.164: +, country code, digits. Spaces, dashes and brackets are stripped first.
export const phone = z.preprocess(
  (v) => (typeof v === 'string' ? v.replace(/[\s\-().]/g, '') : v),
  z.string().regex(/^\+[1-9]\d{7,14}$/, 'Enter the phone number with country code, e.g. +919876543210.')
);
const optionalPhone = z.preprocess((v) => (v === '' || v == null ? null : v), phone.nullable());
const optionalEmail = z.preprocess((v) => (v === '' || v == null ? null : v), email.nullable());

export const password = z
  .string({ required_error: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be at most 72 characters.')
  .regex(/[A-Za-z]/, 'Password needs at least one letter.')
  .regex(/\d/, 'Password needs at least one number.');

export const registerSchema = z.object({
  full_name: trimmed(2, 100, 'Full name'),
  email,
  phone: optionalPhone.optional().default(null),
  password
});
export const loginSchema = z.object({ email, password: z.string().min(1, 'Password is required.').max(200) });

const profileImage = z
  .string()
  .max(300_000, 'Profile image is too large.')
  .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, 'Profile image must be a PNG, JPEG or WebP image.')
  .nullable();

export const profileSchema = z.object({
  full_name: trimmed(2, 100, 'Full name'),
  email,
  phone: optionalPhone,
  profile_image: profileImage.optional()
});

export const contactSchema = z
  .object({
    contact_name: trimmed(2, 100, 'Contact name'),
    phone: optionalPhone,
    email: optionalEmail,
    sms_enabled: z.boolean(),
    email_enabled: z.boolean(),
    consent_confirmed: z.literal(true, {
      errorMap: () => ({ message: 'Confirm that this person has agreed to receive demonstration alerts.' })
    })
  })
  .superRefine((c, ctx) => {
    if (!c.phone && !c.email) ctx.addIssue({ code: 'custom', path: ['phone'], message: 'Add a phone number or an email address.' });
    if (c.sms_enabled && !c.phone) ctx.addIssue({ code: 'custom', path: ['phone'], message: 'A phone number is needed to enable SMS.' });
    if (c.email_enabled && !c.email) ctx.addIssue({ code: 'custom', path: ['email'], message: 'An email address is needed to enable email.' });
  });

export const normalizePhrase = (s) =>
  String(s).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

export const voiceSchema = z.object({
  activation_phrase: z
    .string()
    .trim()
    .max(80, 'Phrase must be at most 80 characters.')
    .refine((p) => normalizePhrase(p).split(' ').filter(Boolean).length >= 2, 'Use at least two words so the phrase is not triggered by accident.')
    .refine((p) => normalizePhrase(p).length >= 6, 'Phrase is too short.')
});

export const createEventSchema = z.object({
  idempotency_key: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/, 'Invalid idempotency key.'),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional()
});

export const idParam = z.string().uuid('Invalid id.');
