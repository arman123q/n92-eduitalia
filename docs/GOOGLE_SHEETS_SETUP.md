# Google Sheets Sync — Setup Guide (for Shad)

The website now keeps a live copy of every student profile in ONE
Google Sheet: **"N92 Edu-Italia – Student Database"** with 6 tabs —
All Students · Personal Information · Academic Information ·
Family Information · Contact Information · Other Profile Information.

Supabase stays the main database. The website saves there first, then
a secure server function (Supabase Edge Function `sheet-sync`) copies
the profile into the sheet. If the sheet copy ever fails, the student
data is still safe in Supabase and the Admin panel shows "Sync failed"
with a **Retry** button — pressing it updates the same row, it never
creates a duplicate.

You only need to do the steps below ONCE. Nothing here is shared in
chat — never send the JSON key file or any password to anyone.

> **Status update (2026-12-05, corrected):** the owner reports
> Migration 015 is applied and both secrets are saved. The
> `sheet-sync` function EXISTS in the Dashboard but was found to
> still contain Supabase's default demo code (`Hello ${name}!`) —
> a function created in the Dashboard starts with that demo, and
> deploying it does not sync anything. **The one remaining step is
> Step 4's code replacement: paste the real
> `supabase/functions/sheet-sync/index.ts` over the demo and deploy
> again.** Do NOT re-run Migration 015 and do NOT change the
> secrets. After the code replacement, run the live checks in
> `docs/VERIFICATION_CHECKLIST.md`.

---

## Step 1 — Run Migration 015 (Supabase)

1. Open your Supabase project → **SQL Editor** → New query.
2. Paste the full contents of `docs/migration-015/Migration_015_Profile_Form.sql` → **Run**.
3. Then paste `docs/migration-015/Migration_015_Verification.sql` → **Run**.
   The first result must show **new_columns_present = 53**.
4. Send me a screenshot of that result so I can confirm it with you.

(This adds the 49-question form fields to the student profile table.
It does not delete or change any existing data.)

## Step 2 — Create the Google service account

1. Go to **console.cloud.google.com** → create a new project
   (name it e.g. `N92 Sheets Sync`).
2. In that project: **APIs & Services → Library** → search
   **Google Sheets API** → **Enable**.
3. **IAM & Admin → Service Accounts → Create service account**
   (name it e.g. `n92-sheet-sync`). No extra roles are needed.
4. Open the service account → **Keys → Add key → Create new key →
   JSON** → the key file downloads. **Keep this file private** —
   it is a password. You will paste its contents once in Step 4.
5. Copy the service account's **email address** (looks like
   `n92-sheet-sync@your-project.iam.gserviceaccount.com`) —
   you need it in Step 3.

## Step 3 — Share the spreadsheet with the service account

**The workbook already exists** — Muse created it for you on
2026-11-26 in your connected Google account, with all 6 tabs,
headers, frozen first row and filters ready:

- **N92 Edu-Italia – Student Database**
- Spreadsheet ID: `1USjfPRBvD0PA-zoTm0CESw59Wl8itArT263mhtP2HhU`
- Link: https://docs.google.com/spreadsheets/d/1USjfPRBvD0PA-zoTm0CESw59Wl8itArT263mhtP2HhU/edit

You only need to share it with the sync function's service account:

1. Open the sheet → click **Share** → add the **service-account
   email** from Step 2 with the **Editor** role → Share.
   (Do NOT make the sheet public — only that one service account
   gets access. Students can never see this sheet.)
2. In Step 4 you will use the spreadsheet ID above as the
   `GOOGLE_SHEET_ID` secret.

## Step 4 — Add the two secrets and deploy the sync function (Supabase)

1. Supabase project → **Edge Functions** → **Secrets** → add:
   - Name: `GOOGLE_SHEET_ID` — Value: the spreadsheet ID from Step 3
   - Name: `GOOGLE_SERVICE_ACCOUNT_JSON` — Value: paste the ENTIRE
     contents of the JSON key file from Step 2 (the whole `{ ... }`)
2. Still in **Edge Functions** → open the **`sheet-sync`** function
   → click inside the code editor → **Select All → Delete** (the
   Dashboard's starter code is a demo, `Hello ${name}!` — it must
   be COMPLETELY removed) → paste the FULL contents of
   `supabase/functions/sheet-sync/index.ts` from this project
   package → **Deploy**. Re-open the function and confirm the code
   now starts with the `sheet-sync — Supabase Edge Function`
   comment, not the demo.

(`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to the
function automatically by Supabase — you do not add those.)

## Step 5 — Deploy the website as usual

Push this updated project through GitHub Desktop → Cloudflare Pages,
the same way as before. The student profile page and Admin panel in
this package already know how to call the sync function.

## Step 6 — Test it once

1. Log in on the site as your test student → **My Profile**.
2. Fill a few answers → **Submit profile**.
3. Open the Google Sheet: the student should appear in all 6 tabs.
4. Change one answer on the site → **Update profile** → the SAME row
   in the sheet updates (no second row appears).
5. In **Admin → Students**, the student shows a **Sheets: Synced**
   chip, and the profile overview shows the sync status.

If a sync fails (for example the sheet was not shared correctly),
Admin shows **Sync failed** with the reason and a
**Retry Google Sheets sync** button in the student's overview.

---

## Environment variable names (summary)

| Where | Name | What it is |
|---|---|---|
| Supabase Edge Function secret | `GOOGLE_SHEET_ID` | The spreadsheet ID from the sheet URL |
| Supabase Edge Function secret | `GOOGLE_SERVICE_ACCOUNT_JSON` | The full service-account JSON key (server-side only) |
| Supabase (automatic) | `SUPABASE_URL` | Provided by Supabase to every Edge Function |
| Supabase (automatic) | `SUPABASE_SERVICE_ROLE_KEY` | Provided by Supabase; server-side only, never in the website |
| Website (unchanged) | `NEXT_PUBLIC_SUPABASE_URL` | Already configured |
| Website (unchanged) | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Already configured |

Security: the service-account key and the service-role key exist
ONLY as Supabase server secrets. They are never in the website code,
never in this ZIP (`.env.local` is excluded), and the sheet is shared
with exactly one service account — it is not public.
