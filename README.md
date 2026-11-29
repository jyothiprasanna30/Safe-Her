<div align="center">

# SafeHer

### Your own words start the alert.

A personalized, voice-activated women's safety web app. Say your private phrase, and your trusted contacts receive your location by SMS and email.

**Team Alpha · Build for Bharat · Round 2**

![React](https://img.shields.io/badge/React-18-20232a?logo=react&logoColor=61dafb)
![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20+-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Neon-PostgreSQL-4169e1?logo=postgresql&logoColor=white)
![Tests](https://img.shields.io/badge/backend%20tests-17%20passing-2ea44f)

</div>

> **Academic demonstration project.** SafeHer does not contact police, ambulance or any emergency service, uses no emergency numbers and makes no phone calls. Every alert states that it is a demonstration alert. In a real emergency, contact your local emergency services directly.

## Submission links

| Item | Link |
|---|---|
| Pitch deck (PDF) | [`SafeHer_Pitch_Deck.pdf`](./SafeHer_Pitch_Deck.pdf) |
| Demo video (YouTube) | _add your YouTube link here_ |
| Live app (optional) | _add your Render URL here_ |

## The problem

NCRB's *Crime in India 2023* report records **4,48,211 crimes against women** in a single year, about 1,228 a day, and these are only police-recorded cases. In a dangerous moment, unlocking a phone, finding an app and typing a message is slow or impossible, and the people you contact often do not know where you are.

## The solution

SafeHer turns a phrase only you know into a safety alert:

1. You save **trusted contacts** who have agreed to receive alerts.
2. You choose a **personal activation phrase** and practise it.
3. You press **Start monitoring**. The page listens for the phrase while it is open.
4. When the phrase is heard, a **5-second cancel window** opens and your **GPS location** is requested.
5. SafeHer sends an **SMS and an email** to your contacts with a Google Maps link, and records the result of every message.

## Features

- **Secure accounts**: register, log in, log out. Passwords are hashed with bcrypt, and sign-in uses an HTTP-only cookie.
- **Trusted contacts**: up to 5 per user, with phone (country code), email, per-channel SMS and email toggles, and an explicit consent confirmation.
- **Voice setup**: custom phrase, microphone test with live level meter, a practice mode that needs 3 successful recognitions, and language choice (English, Telugu, Hindi, Tamil).
- **Voice monitoring** on the active page, with automatic restart, handling of microphone denial and network errors, and protection against duplicate triggers.
- **Emergency workflow**: cancel window, GPS capture (alerts still go out if location is denied), Google Maps link, independent SMS and email delivery, and an event history with per-contact results.
- **Honest results**: each SMS and email is tracked separately with the provider's own response or error. SafeHer never reports a delivery it cannot confirm, and one failing channel never blocks the other.
- **Installable PWA** with a responsive, mobile-first interface.

## How it works

```mermaid
flowchart LR
    A[User says phrase] --> B[Browser speech recognition]
    B --> C{Phrase matches?}
    C -- No --> B
    C -- Yes --> D[5-second cancel window + GPS request]
    D -- Cancelled --> B
    D -- Confirmed --> E[POST /api/emergency-events]
    E --> F[POST /api/emergency-events/:id/notify]
    F --> G[SMS via Twilio]
    F --> H[Email via Resend]
    G --> I[(notification_logs)]
    H --> I
    I --> J[Results shown + saved in history]
```

## Architecture

SafeHer deploys as **one Render web service**: Express serves the API and the built React app, so the site is same-origin and needs no separate frontend hosting.

```mermaid
flowchart TB
    subgraph Browser
      UI[React + Vite + Tailwind]
      WS[Web Speech API]
      GEO[Geolocation API]
    end
    subgraph Render["Render web service"]
      API[Express API]
      STATIC[Built React files]
    end
    DB[(Neon PostgreSQL)]
    TW[Twilio SMS]
    RS[Resend Email]
    UI --> API
    WS --> UI
    GEO --> UI
    API --> STATIC
    API --> DB
    API --> TW
    API --> RS
```

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, Tailwind CSS, React Router, Lucide icons |
| Backend | Node.js, Express, Zod, helmet, express-rate-limit |
| Database | Neon PostgreSQL via `pg`, versioned SQL migrations |
| Auth | bcrypt, JWT in an HTTP-only cookie, CSRF header and origin checks |
| Messaging | Twilio (SMS), Resend (email) |
| Browser APIs | Web Speech API, Geolocation API |
| Hosting | Render (single web service) |

## Third-party dependencies and risks

| Dependency | Used for | Cost and availability notes |
|---|---|---|
| Browser Web Speech API | Hearing the phrase | Free. Chrome and Edge use an online speech service, so internet is required. Not supported in Firefox. |
| Twilio | SMS | Pay per message. Trial accounts send only to verified numbers. Sending to India requires DLT-registered templates, so custom SMS to Indian numbers can be rejected. |
| Resend | Email | Free tier (check current limits). A verified sending domain is needed to email other people. |
| Neon | Database | Free tier suspends when idle, so the first request can be slow. |
| Render | Hosting | Free plan sleeps after about 15 minutes idle. |
| Google Maps link | Location link | No API key and no cost. |

## Project structure

```
.
├── client/                  React + Vite + Tailwind app
│   ├── public/              manifest, icons, service worker
│   └── src/
│       ├── components/      shared UI, alert overlay
│       ├── context/         auth and voice-monitoring state
│       ├── layouts/         app shell and navigation
│       ├── pages/           landing, auth, dashboard, contacts, voice, history
│       ├── services/        API client
│       └── utils/           phrase matching, formatting, location
├── server/
│   ├── migrations/          versioned SQL migrations
│   ├── tests/               backend integration tests
│   └── src/
│       ├── controllers/     auth, profile, contacts, emergency events
│       ├── database/        connection pool and migration runner
│       ├── middleware/      auth, CSRF, rate limits, error handling
│       ├── routes/          API routes
│       ├── services/        SMS, email, message builders, notifier
│       └── utils/           validation schemas, errors
├── render.yaml              optional Render blueprint
├── .env.example             environment variable template
└── package.json             root scripts
```

## Getting started

**Prerequisites:** Node.js 20 or newer, a [Neon](https://neon.tech) account, and Chrome or Edge for speech recognition. Twilio and Resend accounts are only needed for real message delivery.

```bash
# 1. Install dependencies for server and client
npm run install:all

# 2. Create your environment file
cp .env.example .env        # then fill in the values (see below)

# 3. Create the database tables (safe to run repeatedly)
npm run migrate

# 4. Start the API (port 10000) and the UI (port 5173) in two terminals
npm run dev:server
npm run dev:client
```

Open <http://localhost:5173>. Microphone and GPS work on `localhost` without HTTPS.

To run the production build locally: `npm run build && npm start`, then open <http://localhost:10000>.

### Environment variables

Place `.env` in the **project root**. Never commit it.

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Neon PostgreSQL connection string (pooled string recommended). |
| `JWT_SECRET` | Yes | Random string of 32+ characters. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `CLIENT_ORIGIN` | Yes | `http://localhost:5173` locally, your Render URL in production. |
| `NODE_ENV` | Yes | `development` locally, `production` on Render. |
| `PORT` | No | Defaults to `10000`. Render sets it automatically. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` | For SMS | From the Twilio console. If missing, SMS is recorded as failed with a clear reason. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | For email | From Resend. The sender address must be on a verified domain. |

### Setting up the providers

- **Neon**: create a project, click **Connect**, copy the pooled connection string into `DATABASE_URL`, run `npm run migrate`, then check <http://localhost:10000/health>.
- **Twilio**: copy the Account SID, Auth Token and a number with SMS capability. Trial accounts can only message verified numbers, and India must be enabled under Geo permissions.
- **Resend**: create an API key and verify your domain, then use a sender such as `SafeHer <alerts@yourdomain.com>`. The shared `onboarding@resend.dev` sender only delivers to your own account email.

## Deploy on Render

1. Push this repository to GitHub (the `.env` file is git-ignored).
2. On [Render](https://render.com) choose **New → Web Service** and connect the repository.
3. Use these settings:

| Setting | Value |
|---|---|
| Runtime | Node |
| Build command | `npm run build` |
| Start command | `npm run migrate && npm start` |
| Health check path | `/health` |

4. Add the environment variables above, with `NODE_ENV=production` and `NODE_VERSION=20`.
5. Deploy, then open `https://<your-service>.onrender.com/health`. It should report `"database":"up"`.

The free plan sleeps when idle, so the first request after a pause can take 30 to 60 seconds.

## API overview

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Account access |
| GET | `/api/auth/me` | Current user |
| GET, PUT | `/api/profile` | View and update profile |
| GET, POST | `/api/contacts` | List and add contacts (max 5) |
| PUT, DELETE | `/api/contacts/:id` | Edit and remove a contact |
| GET, PUT | `/api/voice/settings` | Activation phrase |
| POST, GET | `/api/emergency-events` | Create and list events |
| GET | `/api/emergency-events/:id` | Event detail |
| POST | `/api/emergency-events/:id/notify` | Send SMS and email for an event (once) |
| GET | `/health` | Service and database status |

## Security

- Passwords hashed with bcrypt, never stored in plain text.
- JWT kept in a Secure, HTTP-only, SameSite cookie, never in `localStorage`.
- CSRF protection: required custom header plus Origin check on every state-changing request.
- Rate limits on sign-in and emergency endpoints.
- Every input validated with Zod, and all SQL is parameterized.
- Every query is scoped to the signed-in user, so users cannot read each other's contacts or events.
- Alerts are sent only to the user's own saved, enabled, consent-confirmed contacts, and never to a recipient supplied by the browser.
- An atomic status change on each event guarantees that alerts for one event are never sent twice.
- Raw audio is never recorded or stored.

## Testing

```bash
DATABASE_URL=postgres://user:pass@localhost:5432/safeher_test npm test
```

The 17 backend integration tests run against a real PostgreSQL database with **mocked** SMS and email providers, so no real messages are ever sent. They cover registration and password hashing, login and logout, protected routes, CSRF, profile updates, contact CRUD and limits, consent, data isolation between users, phrase validation, event creation, the GPS-denied path, partial channel failure, missing provider credentials, duplicate-trigger prevention and history.

Microphone, speech recognition and GPS are browser features and are checked manually in Chrome.

## Known limitations

- **Phrase-only matching.** The browser converts speech to text but cannot identify who spoke, so anyone who says the phrase near the device could trigger an alert. Speaker verification is not implemented.
- **The page must stay open.** Monitoring works only while SafeHer is open with the screen on. It cannot listen when the browser is closed or the phone is locked.
- **Browser support.** Speech recognition needs Chrome or Edge and an internet connection.
- **SMS to India.** Twilio trial accounts only send to verified numbers, and Indian carriers require DLT-registered templates, so SMS to Indian numbers can fail. Failures are shown with the provider's error text.
- **Email.** Real recipients require a verified sending domain.

## Roadmap

- On-device wake phrase and speaker verification, so only the owner's voice triggers an alert.
- DLT-registered SMS for India, a backup email provider, and manual SMS and WhatsApp share links as a fallback.
- Android app with a foreground service so monitoring continues with the screen off.
- More Indian languages, live location updates after an alert, and an institutional dashboard for campuses.

## Team

**Team Alpha**, Build for Bharat, Round 2.

## Disclaimer

SafeHer is an academic project built for demonstration and evaluation. It is not a certified safety product and does not replace emergency services.
