Nirikshan AI development-only UI preview

Start from the repository root:
  node tools/ui-preview/server.cjs --enable-ui-preview

Open:
  http://localhost:3001/#/ui-preview

Optional alternate port:
  node tools/ui-preview/server.cjs --enable-ui-preview --port=3002

Stop with Ctrl+C. No dependency installation or authentication service is
needed. The explicit flag is required, NODE_ENV=production is refused, and the
server binds only to 127.0.0.1. The normal application remains on its existing
port and production routes.

Use the launcher, Role and Page selectors, sidebar links, Language selector,
and the empty/sample data selector. The embedded viewport uses a nested browser
context so page CSS media queries are evaluated at the selected width. The
sample report is explicitly local presentation data and is never persisted.

Every existing preview role and page uses production presentation modules:
Citizen, Inspection Inspector, Worker, Contractor, Supervisor, and Municipal
Corporation Officer. The preview reuses home, report editor/history, review
queue, work orders, settings, directory, role workspace, shell, navigation,
voice panel, icons and styles.
Unavailable live service data is shown as an honest empty state. No role is
substituted for another.

Isolation:
- All preview entry files live under tools/ui-preview; the normal app and
  Docker image do not include a preview route or toolbar.
- The exact server allowlist contains render-only modules. On its isolated URL
  graph, app-state is a translation-only adapter and auth-service is an
  unauthenticated stub. The actual app, router, auth service, state store and
  speech controller are never imported.
- No token, authenticated session, storage write, API request, database write,
  email, complaint submission, microphone, camera or geolocation operation is
  possible in preview. Controls are disabled and action/event attributes are
  removed. Internal page links are rewritten to the preview namespace.
- Only GET and HEAD are served. The server has no API routes. CSP blocks
  connections and form submissions; Permissions-Policy denies device access.

Verification:
  node --test tools/ui-preview/server.test.cjs
  node tools/ui-preview/browser-check.cjs

The browser check uses installed Chrome, a temporary browser profile, and a
local ephemeral server. It checks all roles, all listed pages, English and
Hindi, 360px, 390px, 768px, 1024px, 1366px and 1440px, plus a 375px embedded
viewport. Results are saved under design/verification/ui-preview.

Verified 2026-11-29: server boundary tests passed 3/3. The Chrome check passed
504 role/page/language/viewport cases for all six roles with no horizontal
overflow at the six tested widths, no untranslated keys/placeholders, no
storage/API activity and no JavaScript exceptions.

This tool previews layouts only. Authentication and authorization still use
the production app's existing guards; no authenticated identity or role is
created by the preview server.
