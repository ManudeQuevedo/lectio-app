# Web ↔ iOS parity

Checked against the code of `lectio-app` and `melior-ios` on 2026-12-24. Tick a line only when the iOS build passes and both apps read each other's data.

## Missing on iOS

- [x] 1. Library: edit and delete books, categories, category/rating filters, sorting, editing reflections
- [ ] 2. Journal and daily life: private venting space (`vents`), rituals
- [ ] 3. Knowledge: idea connections, review of other learning sources, yearly goal editing
- [ ] 4. Wellbeing: medications, meals, exercise catalogue, life context
- [ ] 5. Account: sign-up, create vault, password recovery, MFA enrolment, change email/password, delete account
- [ ] 6. Data and support: export/import backup, feedback
- [ ] 7. Progress and look: year recap, dashboard layout, XP and badges, palettes, ambient audio, onboarding plan

If sign-up is added to iOS, account deletion must ship with it (App Store guideline 5.1.1(v)).

## Missing on the web

- [ ] 8. Per-book daily reading goal with countdown timer
- [ ] 9. Profile photo

## Platform features, no mirror planned

Apple Calendar and Reminders (EventKit), Face ID, automatic step count from Motion & Fitness. The web keeps external calendars deferred and has its own step tracker.

## Stays on the web

Admin console, beta administration and marketing pages.
