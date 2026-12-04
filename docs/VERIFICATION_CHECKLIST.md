# Verification Checklist — Student Profile Form + Google Sheets Sync

Package: complete N92 Edu-Italia project with the 49-question Student
Profile form, Migration 015 and the `sheet-sync` Edge Function.
Workbook: **N92 Edu-Italia – Student Database**
(`1USjfPRBvD0PA-zoTm0CESw59Wl8itArT263mhtP2HhU`), 6 tabs.

## A. Already done by the owner (reported 2026-12-05 — do NOT repeat)

- [x] Migration 015 run in Supabase (53 new columns on
      `student_profiles`).
- [x] Edge Function secrets saved: `GOOGLE_SHEET_ID`,
      `GOOGLE_SERVICE_ACCOUNT_JSON`.
- [x] Edge Function `sheet-sync` deployed.
- [x] Workbook exists with the 6 tabs and is the one named above.

Independently verified by Muse on 2026-12-05:

- [x] The deployed `sheet-sync` endpoint answers and rejects an
      unauthenticated call with HTTP 401 (function is live and
      auth-protected; a missing function would return 404).
- [x] The website code calls exactly `functions/v1/sheet-sync` and the
      function reads exactly the two secret names above — the
      contract matches the deployed setup.
- [x] No service-account JSON, private key, password or secret is
      present anywhere in this package (scanned).

## B. Verified in this package (offline, 2026-12-05)

- [ ] Unit tests: full suite passes (`npm test`).
- [ ] Production build passes (`npm run build`, static export).
- [ ] Clean-room check: this ZIP was unpacked fresh, installed with
      `npm ci` on Node 22.22.2, and tests + build re-run from the
      ZIP itself.
- [ ] All required files present: `lib/profileForm.ts`,
      `lib/student.ts`, `app/student/profile/page.tsx`,
      `components/admin/StudentsManager.tsx`,
      `lib/students-export.ts`,
      `supabase/functions/sheet-sync/index.ts`,
      `docs/migration-015/` (apply + verification + rollback),
      `docs/GOOGLE_SHEETS_SETUP.md`, this checklist.

(The delivery message that came with this ZIP records the actual
results and numbers for section B.)

## C. Live checks — after deploying THIS website package

Deploy first (GitHub Desktop → Push → Cloudflare Pages builds;
see README, "Deploy (Cloudflare Pages)"). Then, using the test
student:

1. [ ] Log in as the test student → **My Profile** — the 49-question
       form loads in sections A–E, no upload field anywhere.
2. [ ] Fill a few answers → **Submit profile** — save succeeds with
       no database error.
3. [ ] Open the Google Sheet — the student appears in all 6 tabs,
       one row each.
4. [ ] Change one answer → **Update profile** — the SAME rows update;
       no duplicate row appears in any tab.
5. [ ] Admin → Students — the student shows the correct completion %
       and a **Sheets: Synced** chip.
6. [ ] Open the student's overview — sync status/time shown; the
       **Retry Google Sheets sync** button re-syncs the same row.
7. [ ] Admin Excel export still downloads and contains the Sheets
       sync columns (passport is never exported).
8. [ ] Existing students and all other pages work exactly as before
       (nothing else in the site changed).

If any live check fails, note the exact on-screen message and the
student used, and report it — do not re-run Migration 015 and do not
change the secrets; the fix will be in the website/function code.
