# Nirikshan AI — P0 voice-first prototype

**Speak. Inspect. Act.**

This prototype implements SQLite-backed customer accounts and complaints, SMS OTP sign-in in English and Hindi, local role profiles, browser voice interaction, role-specific workspaces, site-inspection reports, local drafts, report review, and user-generated PDF export. Express serves the frontend and API on port 3000. Registration passwords are hashed with Argon2id; login codes are HMAC-protected and stored in SQLite only as short-lived hashes. Role profiles, drafts, and inspection reports remain in browser storage.

## Run the full stack with Docker

Copy the example environment file, set `AUTH_TOKEN_SECRET` to a cryptographically random value of at least 32 bytes, and set `ADMIN_MOBILE` to the website administrator's 10-digit Indian mobile number:

```powershell
Copy-Item .env.example .env
```

Then build and start the app:

```powershell
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). The SQLite database persists in the `sqlite-data` volume. Do not remove that volume if you need to keep customer accounts and complaints.

The app and API share port 3000. The API health check is at [http://localhost:3000/api/health](http://localhost:3000/api/health). Microphone access requires a secure browser context (localhost qualifies) and is requested only after the user chooses Allow microphone.

The standalone How it works page is rendered by Express at [http://localhost:3000/how-it-works](http://localhost:3000/how-it-works). Add `?lang=hi` to open its Hindi version.

The standalone Our services page is rendered by Express at [http://localhost:3000/services](http://localhost:3000/services). Add `?lang=hi` to open its Hindi version.

For app-only development, Node.js 22.5 or newer can run `npm install` and `npm run dev`; nodemon watches backend `.cjs`, `.js`, and `.json` files and restarts the server when they change. SQLite is created automatically at `SQLITE_DATABASE_PATH` (default: `./data/nirikshan.sqlite`). Use `npm start` to run the server without file watching.

Run the backend tests with:

```powershell
npm test
```

## Docker services

`docker-compose.yml` runs the Node app with a persistent SQLite database volume. The app creates a unique mobile-number constraint and stores account details plus an Argon2id password hash. Authenticated citizen complaints are stored with their customer ID and report details. Registration, login, and complaint submissions are rate limited. Successful login creates an eight-hour, HttpOnly, SameSite session cookie signed with `AUTH_TOKEN_SECRET`.

The login ID is the normalized 10-digit Indian mobile number. English and Hindi login use SMS OTP through SMS Gateway for Android Cloud Server mode. Set `SMSGATE_USERNAME` and `SMSGATE_PASSWORD` to the credentials shown in the Android app's Cloud Server section; the API base defaults to `https://api.sms-gate.app/3rdparty/v1` and can be overridden with `SMSGATE_API_URL`. Store actual credentials in an ignored local `.env` file, not `.env.example`. The integration uses Basic authentication and `POST /messages`; delivery requires an active Android gateway device. OTPs are stored as keyed, salted hashes in SQLite, expire after five minutes, allow up to five verification attempts, and can be used once. OTP requests are sent for any valid mobile number. Verification is rejected when no valid OTP exists.

The account registered with `ADMIN_MOBILE` is the only account permitted to review staff-role applications. Create that account using the configured mobile number, then sign in with SMS OTP. New staff applicants submit their role details during signup; existing citizens can apply from the account menu. Until the administrator approves an application, the account remains a citizen and cannot sign in to a staff dashboard. Login requests are checked against the server-stored role, not the role selected in the browser.

Use HTTPS in production, protect `AUTH_TOKEN_SECRET`, secure and back up the SQLite database file, and implement account recovery before deploying for real users. The local Compose database is for development only.

## Implemented behavior

- Personal workspace sequence: choose language and allow microphone access → welcome → secure sign-in or self-registration → role → profile registration → review/confirmation → role home.
- In Hindi, visitors with microphone access are greeted with “लॉग इन करना चाहेंगे?”; an affirmative response opens OTP login, then voice-captures the name, mobile number, and OTP.
- The isolated demo remains available from the welcome page without an account; personal workspaces require sign-in.
- Self-registration collects name, mobile number, district, city, and a password. The mobile number is the login ID. Passwords must be 12–128 characters; registration has no phone OTP or email verification.
- English and Hindi selection persists in browser storage scoped to the signed-in account. Microphone permission is required before entering the website; users who deny it see an exit screen.
- Browser-native speech recognition and synthesis are available when supported. Recognition requires a user gesture and microphone permission; the app does not simulate listening. Browser speech services may need network access.
- The default observation interpreter is a limited local keyword parser, not an AI service. Review and correct extracted report fields before confirming.
- Citizen complaints and inspector/contractor inspections can be drafted, reviewed, confirmed, stored locally, and exported as a user-generated PDF.
- The authenticated citizen workspace provides complaint history and tracking, saved drafts, a municipal directory, report downloads, and account settings; it displays only profile-scoped records and verified directory data.
- Judge demo records and work orders are stored separately from profile records.
- Supervisor review, severity verification, sequential report status changes, and local work-order creation operate only on reports in the current local profile or demo scope.
- Profile settings, language and voice preferences, local JSON export, and confirmed local-data deletion are available.

## Explicit prototype limits

- SQLite stores account credentials, server-assigned account roles, pending role applications, and authenticated citizen complaints. Existing complaints saved in browser storage are not automatically migrated; new submissions are written to SQLite and remain available in the local workspace. The backend does not persist inspection reports and does not provide government authorization, municipal submission, or official acknowledgement.
- Registration does not independently verify mobile ownership; sign-in requires a one-time code sent to the registered mobile number. Account recovery and password reset are not implemented.
- Keep `.env` out of source control. The local development database and app are not production identity infrastructure.
- Browser-local storage is not a secure shared database. Per-account storage separation is a convenience, not server-side access control; do not store sensitive or regulated information in this prototype.
- No authority directory contacts are seeded because official addresses have not been verified. An optional relative backend email-service adapter is prepared but not connected.
- Contractor projects, organization-level access controls, worker directories, and cross-profile report sharing are unavailable.
- Existing accounts are migrated as citizens. Staff-role applications require approval by the `ADMIN_MOBILE` account; approval changes the role used by server-side login checks. A selected role on the login screen cannot grant that role. The website administrator's mobile number must be protected as an account-recovery credential.
- PDF pages are rendered locally as images so Hindi glyphs can use installed browser fonts. Reports are not official certificates.

## Project structure

- `frontend/js/app.js` orchestrates routing, authentication guards, profile/report state, forms and voice actions.
- `frontend/js/services/auth-service.js` calls the same-origin account API and uses its HttpOnly session cookie.
- `backend/registration-store.cjs` validates registration and complaint details and stores customer records and Argon2id password hashes in SQLite.
- `frontend/js/pages/` contains the welcome, onboarding, role-home, reporting, settings, directory and operations views.
- `frontend/js/services/` contains local persistence, validation, limited interpretation, PDF and email adapters.
- `frontend/js/voice/controller.js` wraps browser microphone permission, speech recognition and synthesis.
- `backend/server.cjs` serves the frontend and Express API on the same port, including health checks, registration, password and SMS OTP login, logout, and the session-protected `GET /api/auth/me`.
- `backend/views/how-it-works.ejs` renders the standalone, bilingual How it works page.
- `backend/views/services.ejs` renders the standalone, bilingual Our services page.
- `docker-compose.yml` starts the app with persistent SQLite storage for local account and complaint testing.
- `package.json` defines dependency installation and app start scripts.
- `design/` documents the visual system and user flows.
