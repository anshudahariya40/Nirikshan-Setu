# Nirikshan AI — P0 voice-first prototype

**Speak. Inspect. Act.**

This prototype implements mobile-number and password accounts, MongoDB-backed account records, local role profiles, browser voice interaction, role-specific workspaces, citizen complaints and site-inspection reports, local drafts, report review, and user-generated PDF export. Express serves the frontend and API on port 3000. Passwords are hashed with Argon2id and verified by the backend; plaintext passwords are never stored. Role profiles and reports remain in browser storage.

## Run the full stack with Docker

Copy the example environment file and set `AUTH_TOKEN_SECRET` to a cryptographically random value of at least 32 bytes:

```powershell
Copy-Item .env.example .env
```

Then build and start the app and MongoDB:

```powershell
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). MongoDB is available to the app only on the private Compose network; account data persists in the `account-data` volume. Do not remove that volume if you need to keep accounts.

The app and API share port 3000. The API health check is at [http://localhost:3000/api/health](http://localhost:3000/api/health). Microphone access requires a secure browser context (localhost qualifies) and is requested only after the user chooses Allow microphone.

The standalone How it works page is rendered by Express at [http://localhost:3000/how-it-works](http://localhost:3000/how-it-works). Add `?lang=hi` to open its Hindi version.

The standalone Our services page is rendered by Express at [http://localhost:3000/services](http://localhost:3000/services). Add `?lang=hi` to open its Hindi version.

The standalone Who can use it page is rendered by Express at [http://localhost:3000/who-can-use-it](http://localhost:3000/who-can-use-it). Add `?lang=hi` to open its Hindi version.

For app-only development, Node.js 18 or newer can run `npm install` and `npm run dev`; nodemon watches backend `.cjs`, `.js`, and `.json` files and restarts the server when they change. Set `MONGODB_URI` to a MongoDB instance the app is authorized to use. Use `npm start` to run the server without file watching.

Run the backend tests with:

```powershell
npm test
```

## Docker services

`docker-compose.yml` runs the Node app and MongoDB 8. The app creates a unique mobile-number index and stores account details plus an Argon2id password hash. Registration and login are rate limited. Successful login creates an eight-hour, HttpOnly, SameSite session cookie signed with `AUTH_TOKEN_SECRET`.

The login ID is the normalized 10-digit Indian mobile number. Registration does not send an OTP, so the mobile number is not independently verified. Existing passwordless Keycloak accounts are not migrated; users must create accounts in the MongoDB-backed system. Legacy files under `backend/keycloak/` are not used by the app or Compose stack.

Use HTTPS in production, protect `AUTH_TOKEN_SECRET`, configure MongoDB authentication and network controls, and implement account recovery before deploying for real users. The local Compose database is for development only.

## Implemented behavior

- Personal workspace sequence: choose language and allow microphone access → welcome → secure sign-in or self-registration → role → profile registration → review/confirmation → role home.
- The isolated demo remains available from the welcome page without an account; personal workspaces require sign-in.
- Self-registration collects name, mobile number, district, city, and a password. The mobile number is the login ID. Passwords must be 12–128 characters; registration has no phone OTP or email verification.
- English and Hindi selection persists in browser storage scoped to the signed-in account. Microphone permission is required before entering the website; users who deny it see an exit screen.
- Browser-native speech recognition and synthesis are available when supported. Recognition requires a user gesture and microphone permission; the app does not simulate listening. Browser speech services may need network access.
- The default observation interpreter is a limited local keyword parser, not an AI service. Review and correct extracted report fields before confirming.
- Citizen complaints and inspector/contractor inspections can be drafted, reviewed, confirmed, stored locally, and exported as a user-generated PDF.
- Judge demo records and work orders are stored separately from profile records.
- Supervisor review, severity verification, sequential report status changes, and local work-order creation operate only on reports in the current local profile or demo scope.
- Profile settings, language and voice preferences, local JSON export, and confirmed local-data deletion are available.

## Explicit prototype limits

- MongoDB stores account credentials and registration details; the backend does not persist role profiles or reports and does not provide government authorization, municipal submission, or official acknowledgement.
- The mobile number is not verified during password-only registration. Account recovery and password reset are not implemented.
- Keep `.env` out of source control. The local development database and app are not production identity infrastructure.
- Browser-local storage is not a secure shared database. Per-account storage separation is a convenience, not server-side access control; do not store sensitive or regulated information in this prototype.
- No authority directory contacts are seeded because official addresses have not been verified. An optional relative backend email-service adapter is prepared but not connected.
- Contractor projects, organization-level access controls, worker directories, and cross-profile report sharing are unavailable.
- Supervisor and government inspector roles are demonstrations only; permissions and identity are not verified.
- PDF pages are rendered locally as images so Hindi glyphs can use installed browser fonts. Reports are not official certificates.

## Project structure

- `frontend/js/app.js` orchestrates routing, authentication guards, profile/report state, forms and voice actions.
- `frontend/js/services/auth-service.js` calls the same-origin account API and uses its HttpOnly session cookie.
- `backend/registration-store.cjs` validates registration details and stores Argon2id password hashes in MongoDB.
- `backend/keycloak/` contains legacy OTP-provider assets; they are not part of the active password authentication flow.
- `frontend/js/pages/` contains the welcome, onboarding, role-home, reporting, settings, directory and operations views.
- `frontend/js/services/` contains local persistence, validation, limited interpretation, PDF and email adapters.
- `frontend/js/voice/controller.js` wraps browser microphone permission, speech recognition and synthesis.
- `backend/server.cjs` serves the frontend and Express API on the same port, including `GET /api/health`, registration, login, logout, and the session-protected `GET /api/auth/me`.
- `backend/views/how-it-works.ejs` renders the standalone, bilingual How it works page.
- `backend/views/services.ejs` renders the standalone, bilingual Our services page.
- `backend/views/who-can-use-it.ejs` renders the standalone, bilingual role overview.
- `docker-compose.yml` starts the app and MongoDB for local account testing.
- `package.json` defines dependency installation and app start scripts.
- `design/` documents the visual system and user flows.
