# Student Profile — Google Form Integration + Google Sheets Sync
## Delivery note · 2026-11-26

## What was built

1. **The Student Profile page now IS your Google Form.** All **49
   questions** from "Information For University Enrollment…" are in
   the website's Student Profile, in the **same serial order and the
   same wording** (including the form's own spelling "Meddle Name"),
   grouped exactly as approved in the mockup:
   - A · Personal, Family & Passport (Q1–Q20)
   - B · Education 01 (Q21–Q31)
   - C · Education 02 (Q32–Q42)
   - D · Languages & Background (Q43–Q48)
   - E · Data Privacy & Consent (Q49 — the full declaration text and
     all 3 original checkboxes)
   Buttons: **Save draft · Update profile · Submit profile**.
   Submit checks every required question and the two required
   consent boxes before it saves.
2. **All 22 document-upload questions were excluded completely.**
   There is no upload option anywhere in the new form; the page
   carries a note that documents are shared separately. (The existing
   profile-photo feature is separate and unchanged.)
3. **Automatic Google Sheets copy.** On every save/submit, the
   profile is first saved to Supabase (the source of truth), then a
   secure Supabase Edge Function copies it into the workbook
   **"N92 Edu-Italia – Student Database"** — 6 tabs (All Students,
   Personal Information, Academic Information, Family Information,
   Contact Information, Other Profile Information), one row per
   student, matched by Supabase User ID so updates overwrite the same
   row and **never duplicate**. Headers are frozen, filtered, bold;
   columns have readable widths. Failures retry automatically and
   are recorded on the profile.
4. **Admin Dashboard.** Student list shows the 49-question
   completion % plus a **Sheets: Synced / Sync failed / Not synced**
   chip. The Student Profile Overview gained sections **I–L** with
   every form answer (Q-numbers shown), consent status, sync status,
   last-sync time, sheet row number, last sync error, and a
   **Retry Google Sheets sync** button. The Excel export gained the
   sync columns (21 columns total) — **passport numbers are still
   never exported**.
5. **Completion % rule (one deliberate choice):** the percentage is
   based on the 46 REQUIRED questions, so a student with no middle
   name (Q4), no emergency contact (Q20) or no proficiency level yet
   (Q46) can still reach 100%. The raw count still shows
   "X of 49 questions answered". The sheet's "Profile Completion %"
   uses the same rule.

## Files created / changed

Created:
- `lib/profileForm.ts` — the single source of truth: all 49
  questions, sections, consent text, completion logic, sheet layout.
- `supabase/functions/sheet-sync/index.ts` — the sync Edge Function
  (service-account auth, 6 tabs, upsert by User ID, status write-back).
- `docs/migration-015/Migration_015_Profile_Form.sql` (+ Verification
  + Rollback) — 53 new columns on `student_profiles`, additive only.
- `tests/profile-form.test.mjs` — 7 new tests.
- `docs/GOOGLE_SHEETS_SETUP.md` — your one-time setup steps.
- `docs/PROFILE_FORM_2026-11-26.md` — this note.

Changed:
- `app/student/profile/page.tsx` — rebuilt to the approved mockup.
- `lib/student.ts` — profile type extended; `triggerSheetSync()`.
- `components/admin/StudentsManager.tsx` — completion + sync chips,
  overview sections I–L, retry-sync button.
- `lib/students-export.ts` — form-based completion, 3 new columns.
- `tests/student-lib.test.mjs` — export harness/fixtures updated.
- `tsconfig.json` — `supabase/functions` excluded from the website's
  type-check (Edge Functions run on Deno, not Next.js).

## Testing — what was actually run

- **Unit tests: 125/125 PASSED** (118 previous + 7 new) on
  Node v22.22.2 — form order/wording, no-upload checks, completion,
  sheet-row mapping, export, session/write-path suites.
- **Migration 015 rig test: PASSED** on a local PostgreSQL —
  applies cleanly (53 columns), defaults correct, invalid sync
  status rejected, re-run is safe, rollback removes only the new
  columns and keeps existing rows, re-apply works.
- **Production build: PASSED** — 140 HTML pages, exit 0.

**NOT TESTED (needs your setup first):** live Supabase save with the
new columns (needs Migration 015 run by you), and the live Google
Sheets sync (needs the service account + shared workbook + function
secrets — see `docs/GOOGLE_SHEETS_SETUP.md`). Until Migration 015 is
applied, saving the new profile page will show the database's own
"column does not exist" error — that is expected and disappears the
moment the migration runs. The same applies to Migration 014
(profile photos), which is still pending separately.

## One thing I could NOT read — dropdown options

The Google Form link printed in your PDF
(`docs.google.com/forms/d/e/1FAIpQLSdM63…/viewform`) opens a
**404 — the file does not exist**, so I could not read the original
option lists of the 13 dropdowns (the PDF print shows them closed).
The form therefore ships with sensible default option lists, ALL in
one place — `lib/profileForm.ts` — clearly marked as not yet
verified. Send me the correct form link (or screenshots of the open
dropdowns) and the exact options will be swapped in with a small
update; nothing else changes.

## Your next steps (in order)

1. Run **Migration 015** in the Supabase SQL Editor + the
   verification query (expect 53) — Step 1 of the setup guide.
2. Follow `docs/GOOGLE_SHEETS_SETUP.md` Steps 2–4 (Google service
   account, create + share the workbook, add the 2 secrets, deploy
   the `sheet-sync` function).
3. Deploy this package the usual way (GitHub Desktop → Cloudflare).
4. Do the Step 6 test with your test student and confirm the sheet
   fills in.
