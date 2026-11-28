# SafeHer — Personalized Voice-Activated Safety Web App

**Academic demonstration project.** SafeHer lets a user register a personal activation phrase, keep the page open while it listens, and — when the phrase is heard — capture browser GPS and send SMS and email *demonstration alerts* to trusted contacts who agreed to receive them.

> It does **not** contact police, ambulance or any emergency service, uses no emergency numbers and makes no phone calls. Messages are labelled as demonstration alerts. In a real emergency, call your local emergency number.

## Features
- Register / log in / log out (bcrypt, JWT in HTTP-only cookie, CSRF + origin checks, rate limits)
- Profile (name, email, phone, optional photo) and up to 5 trusted contacts with per-channel toggles and explicit consent
- Custom activation phrase, microphone test, rehearsal (3 matches), language selection (English, Telugu, Hindi, Tamil…)
- Voice monitoring on the active page, auto-restart, duplicate-trigger protection, 5-second cancel window
- Real GPS → Google Maps link (alerts still go out if location is denied)
- Real SMS (Twilio) and email (Resend) sent independently per contact; per-message status: pending / accepted / delivered / failed / unknown
- “Check delivery status” asks Twilio/Resend for the latest status — **accepted is never shown as delivered**
- Event history with per-contact results; installable PWA

## Architecture
```
client/  React + Vite + Tailwind  ──build──▶ client/dist
server/  Express  ── /api/*  (JSON API)
                  ── /health
                  ── serves client/dist + SPA fallback      ← ONE Render web service
Neon PostgreSQL (pg pool) · Twilio SMS · Resend email
```
Same-origin in production (no hard-coded API URL). In development Vite proxies `/api` to Express.

## Tech stack
React, Vite, JavaScript, Tailwind CSS, React Router, Lucide · Node.js, Express, Zod, helmet, express-rate-limit · Neon PostgreSQL (`pg`) · bcrypt, JWT · Twilio · Resend · Web Speech API · Geolocation API · Render.

## Prerequisites
Node.js 20+, a Neon account, (for real delivery) Twilio and Resend accounts, and Chrome or Edge for speech recognition.

## Installation and environment
```bash
npm run install:all          # installs server and client dependencies
cp .env.example .env         # then fill in the values
```
Generate `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## Neon database setup
1. Sign in at https://neon.tech → **Create project** (region near you).
2. Use the default database (`neondb`) or create another.
3. Open **Connect** and copy the connection string. Choose the **pooled** connection (host contains `-pooler`) for normal traffic; it ends with `?sslmode=require`.
4. Put it in `.env` as `DATABASE_URL=...` (and later in Render).
5. Run migrations (safe to repeat; applied files are tracked in `schema_migrations`; nothing is dropped or reset):
   ```bash
   npm run migrate
   ```
6. Verify: start the server and open `http://localhost:10000/health` → `{"status":"ok","database":"up"}`.

## Local development
```bash
# terminal 1 (API on :10000)         # terminal 2 (UI on :5173, proxies /api)
npm run dev:server                   npm run dev:client
```
Open http://localhost:5173. Microphone and GPS work on `localhost` without HTTPS.
Production-style run locally: `npm run build && npm start` → http://localhost:10000.

## Twilio (SMS)
1. Create an account at https://www.twilio.com; copy **Account SID** and **Auth Token**.
2. Get an SMS-capable number → `TWILIO_PHONE_NUMBER` (E.164).
3. Trial accounts can only message **verified** recipient numbers (Console → Verified Caller IDs).
4. Enable the destination country under Messaging → Geo permissions (e.g. India).
5. **India:** SMS to Indian numbers must follow TRAI/DLT rules (registered sender ID/entity and approved templates). Unregistered traffic may be filtered or rejected. SafeHer records any provider rejection as `failed` with the error text. Read Twilio’s India SMS guidelines before testing.

## Resend (email)
1. Create an account at https://resend.com and an API key → `RESEND_API_KEY`.
2. For real recipients, verify your sending domain (Domains) and set `RESEND_FROM_EMAIL="SafeHer <alerts@yourdomain.com>"`. `onboarding@resend.dev` only delivers to your own account email.

If a provider is not configured, SafeHer records `failed — provider not configured`. It never reports success it did not receive.

## Deploy on Render (one Web Service)
1. Push this repository to GitHub (`.env` is git-ignored).
2. Create a Render account → **New → Web Service** → connect the repository.
3. **Runtime** Node · **Build command** `npm run build` · **Start command** `npm run migrate && npm start` · **Health check path** `/health`. (`render.yaml` has the same settings.)
4. Environment variables: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `CLIENT_ORIGIN` (your `https://….onrender.com` URL), `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`.
5. Deploy, then open `https://<your-service>.onrender.com/health`.

Free-plan note: the service sleeps after ~15 minutes idle, so the first request can take 30–60 s (cold start); Neon may also wake from idle. Open the app before a demo.

## Browser compatibility and voice limitations
- Speech recognition (Web Speech API) works in Chrome and Edge (desktop and Android). Firefox lacks it; Safari is partial. Chrome uses an online speech service, so internet is required.
- Monitoring works **only while the SafeHer page is open and the screen is on** (a screen wake-lock is requested where supported). It stops when the browser is closed, the tab is backgrounded, or the phone is locked. The service worker only caches the app shell; there is no background monitoring.
- **Speaker verification is not implemented.** The browser transcribes words; it cannot identify who spoke. SafeHer is phrase-only and the UI says so. Anyone saying the phrase can trigger it.
- No raw audio is recorded or stored.

## Testing
```bash
# needs PostgreSQL; tests use mocked Twilio/Resend and never send real messages
DATABASE_URL=postgres://user:pass@localhost:5432/safeher_test npm test
```
Covers registration, bcrypt hashing, login/logout, protected routes, CSRF, profile, contact CRUD/limits/consent, user data isolation, phrase validation, event creation, GPS-denied path, SMS/email dispatch, partial failure, missing credentials, duplicate-trigger prevention and history. Microphone, recognition and GPS are browser features and must be checked manually in Chrome. Test real delivery only with recipients you control who agreed.

## Disclaimer
SafeHer is an academic project for demonstration and submission. It is not a certified safety product and does not replace emergency services.
