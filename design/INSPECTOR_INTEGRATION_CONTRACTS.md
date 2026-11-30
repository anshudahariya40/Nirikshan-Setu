# Authenticated frontend integration contracts

This document inventories the authenticated frontend surface and the data or
service contracts required to make each view live. This UI work does not add
APIs, authentication, authorization, persistence, speech recognition, synthesis
or AI extraction. Do not pass development preview fixtures into production
renderers.

## Existing role routes

These route identifiers are already used by `frontend/js/components/navigation.js`
and `frontend/js/app.js`; retain them as-is.

| Role | Existing routes |
| --- | --- |
| Citizen | `home/citizen`, `report/new`, `history`, `history/drafts`, `directory`, `workspace/citizen/service-status`, `settings`, `report/view/:id` |
| Inspection Inspector | `home/inspector`, `report/new`, `work-orders`, `history/drafts`, `history`, `asset-map`, `directory`, `settings`, `report/view/:id` |
| Worker | `home/worker`, `work-orders`, `workspace/worker/navigation`, `history/drafts`, `history`, `settings`, `report/view/:id` |
| Contractor | `home/contractor`, `work-orders`, `projects`, `team`, `history`, `settings`, `report/view/:id` |
| Supervisor | `home/supervisor`, `history`, `workspace/supervisor/assign-work`, `workspace/supervisor/team-management`, `work-orders`, `supervisor/review`, `workspace/supervisor/analytics`, `settings`, `report/view/:id` |
| Municipal Corporation Officer | `home/municipal_officer`, `workspace/municipal_officer/citizen-complaints`, `workspace/municipal_officer/departments`, `workspace/municipal_officer/inspection-reports`, `workspace/municipal_officer/task-allocation`, `workspace/municipal_officer/resolution-tracking`, `workspace/municipal_officer/analytics`, `settings` |

Shared report routes include `report/review` and `report/view/:id`. The router's
existing authenticated guard and role restrictions remain authoritative.

## Reusable presentation modules

- `workspaceShell`, desktop/mobile navigation, shared voice assistant and the
  existing app header provide the common authenticated frame.
- `homePage` provides the existing Citizen, Inspector, Contractor and
  Supervisor dashboards. `roleHomePage` provides Worker and Municipal Officer
  home states using role-specific navigation and honest service-unavailable
  content.
- `reportEditorPage`, `reportReviewPage`, `reportViewPage` and `historyPage`
  provide shared reports, drafts, review and detail presentation.
- `supervisorReviewPage` and `workOrdersPage` provide existing review/work
  presentation. `workspaceModulePage` covers existing role-specific module
  routes with an explicit empty/unavailable state until its service exists.
- `settingsPage`, `directoryPage`, `contractorFeaturePage`, shared feedback,
  report schema, locale dictionaries and design tokens remain in use.

## Data and service requirements

| UI area | Required authorized input | Required states and constraints |
| --- | --- | --- |
| Identity and shell | Verified identity plus server-authorized role, organization and jurisdiction | Unauthenticated, role unavailable, organization unavailable; profile values must come from the authenticated source |
| Citizen services | Scoped complaints, status history, category and municipality data | Loading, empty, unavailable, error; citizen-visible language and status must be understandable |
| Inspector dashboard/assignments | Inspector-scoped assigned inspections, counts, due dates, priorities, asset/location and supervisor | Loading, empty, unavailable, error; server-scoped counts; no self-assignment |
| Worker/contractor work | Role-scoped instructions, assignment, location, status, evidence and verifier | Loading, empty, unavailable, error; completion submitted for verification is not represented as resolved |
| Supervisor/municipal operations | Authorized reports, assignments, teams, departments, status history, analytics and action permissions | No invented statistics, contacts or personnel; explicit confirmation for consequential operations |
| Voice observation | Existing `VoiceController` callbacks/state, transcript/final result and supported speech response | Permission, ready, listening, processing, speaking, paused and error states; no second recognition engine or fabricated audio activity |
| Voice navigation | Existing speech final-result event mapped to an allowlisted role route | Use the same router/navigation actions as manual navigation; reject unavailable or unauthorized destinations; do not infer a data mutation from speech |
| Structured extraction | Existing interpretation service fields with per-field source and review state | Preserve missing values; extracted suggestions remain editable and unconfirmed until the user reviews them |
| Report/draft lifecycle | Authorized list/detail, draft create/update and submit endpoints with server IDs and statuses | No success message before server confirmation; consequential submission requires explicit review/confirmation |
| PDF/evidence/dispatch | PDF output, upload references, verified recipients and dispatch result | Distinguish local preparation from actual download/upload/send; do not claim dispatch without service confirmation |
| Map and directory | Approved map/location provider, GPS permission result, verified contacts and municipal hierarchy | Permission denied, service unavailable and no results; never invent a live map or official contact |
| Preferences/notifications | User-scoped preference and notification APIs | Unavailable until supported; microphone toggle reflects existing voice controller and consent |

The current `/api/auth/me` response contains subject, email, verified-email
flag, name and username. It does not provide a verified role, organization or
jurisdiction. The repository does not currently expose authenticated
assignment, dashboard, complaint, directory, map, notification, preference,
dispatch or evidence services. Existing local report state and PDF generation
must not be described as municipal acknowledgement or server submission.

## Voice integration points

- `frontend/js/voice/controller.js` remains the sole speech controller. The
  authenticated shell reads its existing state and transcript surfaces and
  sends explicit user actions through existing app handlers.
- `frontend/js/app.js` handles recognition results for registration and the
  existing report editor. Simple English/Hindi workspace navigation requests
  use the existing role navigation allowlist and `navigate()`; other internal
  result types still need structured events from the voice integration.
- Add structured result hooks for requested operation, target route, extracted
  fields, confidence/source and confirmation requirement when the voice/AI
  teammate supplies that contract. Do not add recognition logic here.
- Repeat replays the current displayed transcript/response. Automatic
  conversational turn continuation depends on support in the existing voice
  service and its consent/permission state.

## Preview boundary

`tools/ui-preview` renders the same presentation modules with isolated,
in-memory sample arguments. Its exact allowlist omits the production app,
router, authentication implementation, state store, speech controller and
authenticated API. The local preview server is opt-in, read-only and excluded
from the normal server and Docker image. Never move preview fixtures into
production state or treat them as authenticated records.
