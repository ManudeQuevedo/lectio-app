# Web ↔ iOS parity

Checked against the code of `lectio-app` and `melior-ios` on 2026-12-24. Tick a line only when the iOS build passes and both apps read each other's data.

## Missing on iOS

- [x] 1. Library: edit and delete books, categories, category/rating filters, sorting, editing reflections
- [x] 2. Journal and daily life: private venting space (`vents`), rituals
- [x] 3. Knowledge: idea connections, actions, recall and learning sources
- [x] 4. Wellbeing: medications, meals, exercise catalogue, life context
- [x] 5. Account: sign-up, create vault, password recovery, MFA enrolment, change email/password, delete account
- [x] 6. Data and support: export/import backup, feedback
- [x] 7. Progress and look: year recap, dashboard layout, XP and badges, palettes, ambient audio, onboarding plan

Not ported: the life context card and the wake-time/coffee card, which the web defines but never renders.

If sign-up is added to iOS, account deletion must ship with it (App Store guideline 5.1.1(v)).

## Missing on the web

- [x] 8. Per-book daily reading goal with countdown timer
- [x] 9. Profile photo

## Added after the gap list

- [x] 10. "How are you feeling?" check-in with consented mood history (`lib/checkin.js`, `Core/CheckIn.swift`)

iOS adds an optional daily reminder (off by default). On the web the same can be done with a reminder of your own.

- [ ] 11. Feedback widget as on noctra.studio: floating button, drag-to-select screenshot (`components/feedback-widget.jsx`, `Views/DataViews.swift`). Tick once the iOS build passes and a report with a screenshot arrives from both apps.

- [x] 12. 3D muscle atlas with male/female body and calisthenics/gym suggestions (web: `components/anatomy-atlas.jsx`, `lib/anatomy.js`, models in `public/models`). iOS bundles the same scene and data with `scripts/build-atlas.sh`; run it again after changing the atlas. Saved data is unchanged: atlas parts map to the same eight muscle groups.

- [ ] 13. FitnessOS inside the exercise section (tabs Today, Progress, Goals): quick daily log with target bars, days logged, week vs targets, weight direction, goals editor, body mass index with friendly states, commitment linked to a habit, weekly review (`lib/fitness.js`, `components/fitness.jsx`; iOS `Core/Fitness.swift`, `Views/FitnessViews.swift`). Saved in `life.fitness`; training and steps also read from `activity`. Tick once the iOS build passes and both apps read each other's data.

## Platform features, no mirror planned

Apple Calendar and Reminders (EventKit), Face ID, automatic step count from Motion & Fitness. The web keeps external calendars deferred and has its own step tracker.

## Stays on the web

Admin console, beta administration and marketing pages.
