# لوحة تحكم الكوتش — Adham Coaching Admin

Coach Adham's panel for following Ahmed's program:

- **نظرة عامة** — days done, days left in the month, streak, next session, latest weights.
- **متابعة الأيام** — the 30-day grid per training month (done / partial / rest) with a note on any day.
- **تعديل الجدول** — edit the whole plan: days, exercises, sets, photos, cues and site texts. Edits stay a local draft until **نشر** (publish), which writes `program/plan` and keeps the replaced version in `program/plan_prev`. Uploaded photos are stored as `program/img_*`.
- **ملاحظات الجدول** — notes on each weekly day and on each exercise.
- **ملاحظات عامة** — general notes for Ahmed (pin, edit, delete).

Everything is read from / written to the same Firestore as the training site, and shows up there live.

## Access

Sign in with Google. Only emails listed in the Firestore `admins` collection (document ID = email, lowercase)
can open the panel; the rules in `firestore.rules` enforce the same check on the server.

## Run locally

```
npm install
npm run dev        # http://localhost:3001  (add ?demo to preview the dashboard with sample data)
```

## Deploy

Every push to `main` publishes `dist/` to the `gh-pages` branch. In the repo: **Settings → Pages → Branch: `gh-pages` / root**.
Add `ahmeddeveloper2226-del.github.io` to Firebase **Authentication → Settings → Authorized domains**.
