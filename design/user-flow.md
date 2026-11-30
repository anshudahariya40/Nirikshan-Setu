# Nirikshan AI user flows — P0

## First-time profile

1. Welcome: choose English or Hindi. The preference persists locally.
2. Select a role: citizen, inspector, private contractor or supervisor demonstration.
3. Choose **Allow microphone** to request browser permission, or continue with the manual registration form. No microphone is activated on page load.
4. Complete required role-specific fields. The assistant asks one missing required question at a time when speech recognition is available; spoken answers update the visible fields. Manual edits remain available.
5. Review the profile, read it back, correct details if needed, and confirm before the local profile is saved.
6. Open the corresponding role home. Returning users can select a saved profile to restore its workspace.

## Reports and inspections

1. From a citizen home, create a complaint; from an inspector or contractor home, start an inspection.
2. Speak after microphone permission or complete the same labelled form manually. The default local parser is limited; extracted values must be reviewed.
3. Optionally add up to four small photos or request browser geolocation. Place names can be entered manually.
4. Save an incomplete draft, or review the completed report and correct any field.
5. Confirm to save locally. The report remains scoped to the current profile or isolated demo collection.
6. Open the saved record and download a user-generated PDF. Nothing is sent to an authority.

## First-use demonstration

The guided report flow creates a demo record in a separate collection. It demonstrates speech/manual input, review, correction, confirmation and export without adding that record to a user's personal report history.

## Supervisor and contractor roles

Supervisor review can advance reports sequentially through Reported → Under Review → Assigned → In Progress → Resolved → Verified, record a separate severity verification, and create local work orders linked to a report. It sees only records in its current local profile or demo scope. There is no cross-profile authorization or worker assignment service.

Contractors can create inspections using the shared report flow. Project and organization-level features are labelled unavailable until backed by authorization and shared storage.

## Limits

Browser-local data is not a secure shared service. Government roles are demonstrations, the municipal directory has no verified records, and there is no government submission, acknowledgement, email delivery or official certificate.
