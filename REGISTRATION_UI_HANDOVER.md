# Registration UI handover

## Scope and integration boundary

The public registration screen supports all five roles independently of account authentication. It collects a **proposed frontend draft**, not an authorized role assignment or production API payload. Role selection does not grant account permissions.

The two stages are role selection and role-specific details. Review is a substate of stage 2. The left assistant remains mounted while the right panel changes. English/Hindi use the existing translation lookup. New labels were added without changing existing dictionary values.

## Roles and proposed fields

The following identifiers belong only to this UI. Backend developers must map them to server-verified role identifiers.

| UI identifier | Display name | Additional fields |
| --- | --- | --- |
| `citizen` | Citizen | `locality` |
| `inspectionInspector` | Inspection Inspector | `organizationType`, `organization`, `department`, `employeeId`, `specialization` |
| `worker` | Worker | `organizationType`, `organization`, `workerId`, `workCategory` |
| `supervisor` | Supervisor | `organizationType`, `organization`, `department`, `supervisorId` |
| `municipalOfficer` | Municipal Corporation Officer | `municipalCorporation`, `designation`, `department`, `officerId` |

Common fields: `name`, `mobile`, `email`, `state`, `district`, `city`.

Organization type options are `government` and `private`, with localized labels. Locations are editable text; no municipal directory or geographic verification is fabricated. Worker is not automatically mapped to the older local `contractor` profile.

## Frontend validation

- All fields are required except employee, worker, supervisor, and officer IDs, which are explicitly marked optional pending backend policy.
- Required values are checked after trimming whitespace. Form values remain editable.
- Text values have a 120-character limit; email has a 254-character limit and a basic address-shape check. Email ownership is not verified.
- Mobile accepts an Indian ten-digit number beginning with 6–9, optionally prefixed with country code 91; spaces, parentheses, periods and hyphens are accepted. Devanagari digits are normalized for validation. No OTP or ownership verification is performed.
- Organization type must match one of the two options.
- Errors are associated with inputs using `aria-invalid` and `aria-describedby`; review focuses the first invalid input.
- Voice-filled styling indicates provenance, never verification. Proposed corrections must be accepted or dismissed before review.

These are frontend rules, not a server validation contract. The backend must independently validate all data.

## UI states and draft lifetime

`roles` → `form` → `review`, with back/edit transitions. All role cards are enabled. Only one role/form view is shown at a time. Transitions respect reduced-motion preferences.

Common values are shared between role drafts; professional details are kept separately per role. Values survive back/forward navigation, role changes, and application rerenders such as language switching. Drafts exist in module memory only: refreshing or leaving the document can discard them. No new local/session storage or token storage was introduced.

Auth errors do not block role selection, editing, frontend validation, or review. The existing genuine auth error/loading/retry UI appears only when the Citizen secure-signup handoff is relevant. Professional review explains that submission is not connected; it never claims account creation succeeded.

## Existing authentication integration

`frontend/js/pages/login.js` still renders the original `#account-registration-form` with its four existing `data-signup-field` controls. `app.js` continues to bind its existing validation and account registration handler. The component fills those controls only at Citizen review and leaves their names unchanged: `name`, `mobile`, `district`, `city`.

The existing handler still validates as `citizen`, uses its existing signup draft/session behavior, and calls the existing auth-service registration method. Login remains connected to `auth-login`; retry remains connected to `auth-retry`. No new endpoint or network submission was added.

**Additional Citizen fields are not submitted by this legacy handoff.** Review explicitly warns users that these remain only in the current page draft. Professional drafts cannot use the legacy Citizen submission: the UI hides that handoff and a capturing submit guard rejects it for other roles or outside valid review. This guard is a UI safeguard, not authorization.

The existing authentication service and server must enforce authentication and permissions. No dashboard navigation or privilege assignment occurs in the new component.

## Proposed data structure — not an API contract

```json
{
  "schemaVersion": "proposed-ui-v1",
  "uiRole": "inspectionInspector",
  "fields": {
    "name": "",
    "mobile": "",
    "email": "",
    "state": "",
    "district": "",
    "city": "",
    "organizationType": "government",
    "organization": "",
    "department": "",
    "employeeId": "",
    "specialization": ""
  }
}
```

`document.querySelector('registration-flow').getDraft()` returns a copy of the selected role's proposed draft. It does not send or persist anything. `registration-ui-review` bubbles from the component after valid review with this proposed object in `event.detail`. Consumers must not log personal data or treat this event as consent to create an account.

## Voice adapter integration

The existing voice engine is unchanged. A trusted adapter can call the component on the active registration page:

```js
const registration = document.querySelector('registration-flow');
registration?.applyVoiceUpdate({
  role: 'inspectionInspector', // UI role identifier, not a role grant
  fields: { organizationType: 'government' },
  awaitingFields: ['name', 'organization']
});
```

- Valid role updates open the matching form automatically.
- Only the selected role's known public field keys and string values within the length limits are accepted. Unknown roles/fields, arbitrary top-level keys, and raw `transcript`/credential properties are rejected. Updates are rejected while the startup dialog is open.
- New values fill empty fields. Changing an existing nonempty value produces an explicit accept/keep suggestion, including when a user corrected it manually. Manual typing cancels that field's outstanding suggestion and removes voice provenance styling.
- `awaitingFields` accepts known field keys and displays localized prompts. It does not invoke speech synthesis.
- `[data-registration-voice-activity]` is an `aria-live` surface displaying recognized field labels and requested fields only. **Raw live speech is not connected.** A future transcript adapter must redact secrets before any display; the current component deliberately has no raw transcript API and does not register `#voice-transcript`.
- The adapter must never pass passwords, OTPs, tokens, or secrets even disguised as public field values. This UI cannot infer that arbitrary text in a legitimate field is a secret. Credential handling must remain on secure authentication screens; do not log or speak these values.
- Existing `.status-indicator`, `[data-voice-state]`, and pause/stop controls remain connected to the app's real state updater. No fake recognition, listening, AI extraction, or speech was implemented.

## Backend dependencies and approval

Backend/auth owners must define canonical role IDs, role request persistence, server validation, identity/phone/email verification, approved organization/location sources, professional evidence requirements, approval/rejection states, and authorized session restoration. Municipal Officer and Supervisor selections must never self-grant administrative permissions.

The bundled server currently exposes identity but not a multi-role registration contract. Deployment-specific roles were not queried. New fields need an agreed secure persistence/submission contract before they can be saved. Public voice extraction/navigation must be connected by the voice teammate to the structured adapter above.

## Verification

An isolated local fixture loads the real registration modules and styles while supplying an unavailable authentication state. Tests cover all five role selections, exact field sets, form/review transitions, manual editing, back navigation, draft retention, frontend errors, English/Hindi, 375/768/1440px layouts, and persistent assistant DOM. Structured voice updates, manual correction confirmation, rejection of credential/raw transcript keys, language rerender retention, and the four-field Citizen handoff boundary are also checked.

The fixture intercepts legacy submit to inspect form data. Real microphone recognition, real AI extraction, account creation, external authentication, and server authorization were not tested. Protected source hashes and original translation entries are compared with the pre-edit backup. Existing files remain untracked in Git, so backups/hashes provide the change baseline.

Run from the repository root: `node design/verification/test-registration-flow.cjs`. This verification uses installed Chrome, no added package, and a separate browser profile. Results and screenshots are under `design/verification/registration-flow/`.
