# Melior product roadmap

## Deferred: native iOS calendar integration

The web/PWA beta does not connect to external calendars. Personal plans, rituals,
reminders and dated activity remain available. Do not request Google Calendar,
Microsoft Calendar or iCloud calendar credentials from web users.

For the future native iOS app:
- Optional, user-initiated permission via Apple's EventKit; no permission request at sign-in.
- Read and display selected device calendars in one editorial Melior view.
- No event creation, write-back, or sharing from Melior.
- Read events locally; do not upload event titles, attendees, locations or availability to Melior servers.
- Do not expose calendar content in admin, logs or analytics.
- Clear event data from the UI on sign-out, permission revocation or disconnect.
- Verify isolation on shared devices and test denied/revoked permission.
- Keep personal plans and notification schedules independent.

Existing imported web events remain in legacy account snapshots to avoid silently
deleting user data, but are hidden from the web agenda. Users who previously granted
external access can revoke it at their provider; clearing the browser credential
store does not revoke a provider-side grant.
