import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import crypto from 'node:crypto';

// Always load the .env in the repository root, whichever folder the command runs from.
dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../.env') });

const env = process.env;
const isProd = env.NODE_ENV === 'production';

let jwtSecret = env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) {
  if (isProd) throw new Error('JWT_SECRET must be set to a random string of at least 32 characters.');
  jwtSecret = crypto.randomBytes(32).toString('hex');
  if (env.NODE_ENV !== 'test') console.warn('[config] JWT_SECRET not set - using a temporary secret (sessions reset on restart).');
}

export const config = {
  isProd,
  port: Number(env.PORT) || 10000,
  databaseUrl: env.DATABASE_URL,
  jwtSecret,
  clientOrigin: env.CLIENT_ORIGIN || 'http://localhost:5173',
  twilio: {
    accountSid: env.TWILIO_ACCOUNT_SID,
    authToken: env.TWILIO_AUTH_TOKEN,
    phoneNumber: env.TWILIO_PHONE_NUMBER
  },
  resend: { apiKey: env.RESEND_API_KEY, fromEmail: env.RESEND_FROM_EMAIL }
};
