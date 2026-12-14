-- =====================================================================
-- N92 Edu-Italia — Admission rounds data fix (2026-12-14)
-- FOR SHAD'S REVIEW — run ONCE in the Supabase SQL Editor after reading.
--
-- WHY: the live admission_rounds table has ONE published row (Padova)
-- whose message says "applications are open / First Call deadline
-- 15 November 2026" while its badge says RESULTS PUBLISHED. That date
-- has passed and contradicts the badge, so the public Admissions page
-- looks wrong and no current 2027-28 rounds are shown.
--
-- WHAT THIS DOES (data only — no table, policy, grant or permission
-- changes):
--   1. Updates the existing Padova row to Call Two (deadline
--      1 March 2027, verified) with a corrected message.
--   2. Inserts the current verified 2027-28 rounds (idempotent:
--      ON CONFLICT DO UPDATE, safe to re-run).
-- Dates below are Europe/Rome end-of-day converted to UTC
-- (23:59 CET = 22:59 UTC). Deadlines verified 11-14 Dec 2026 against
-- official university announcements (project research notes).
-- =====================================================================

-- 1) Fix the stale Padova row in place (keeps its existing id).
update public.admission_rounds
set university_name = 'University of Padova',
    round_name = 'Second Call',
    custom_round_label = null,
    opens_at = '2026-11-30T23:00:00Z',        -- 1 Dec 2026, 00:00 Rome
    deadline_at = '2027-03-01T22:59:00Z',     -- 1 Mar 2027, 23:59 Rome
    deadline_verified = true,
    manual_status = null,
    message = 'Call Two for 2027/28 is open until 1 March 2027 (unlimited-places programmes). IELTS 6.0 required — MOI is not accepted for applicants from India. Always confirm programme-specific requirements on the official page before applying.',
    pinned = false,
    status = 'published',
    last_verified = '2026-12-14'
where id = 'r-iuav-university-of-venice';

-- 2) Current verified 2027-28 rounds.
insert into public.admission_rounds
  (id, university_name, programme_name, intake_year, intake_semester,
   round_name, opens_at, deadline_at, deadline_verified, manual_status,
   official_url, source_url, last_verified, message, pinned, status)
values
  ('r-messina-early-bird-2027', 'University of Messina', null, 2027, 'Fall',
   'Custom Round', '2026-11-30T23:00:00Z', '2026-12-20T22:59:00Z', true, null,
   null, null, '2026-12-14',
   'Early Bird call closes 20 December 2026. Only for non-EU visa applicants who already hold final academic documents, a valid language certificate and DoV/CIMEA. IELTS 5.5 required — MOI is not accepted for India. Later calls follow in February and April 2027.',
   true, 'published'),
  ('r-bicocca-first-call-2027', 'University of Milano-Bicocca', null, 2027, 'Fall',
   'First Call', null, '2026-12-22T22:59:00Z', true, null,
   null, null, '2026-12-14',
   'First call closes 22 December 2026. MOI is accepted in eligible programmes. Always confirm programme-specific requirements on the official page before applying.',
   true, 'published'),
  ('r-cafoscari-round1-2027', 'Ca'' Foscari University of Venice', null, 2027, 'Fall',
   'First Call', '2026-12-16T23:00:00Z', '2027-01-14T22:59:00Z', true, null,
   null, null, '2026-12-14',
   'Round 1 for Master''s programmes opens 17 December 2026 and closes 14 January 2027. IELTS 5.5; MOI only where previous study was fully in English.',
   false, 'published'),
  ('r-bologna-intake1-2027', 'University of Bologna', null, 2027, 'Fall',
   'First Call', null, '2027-01-12T22:59:00Z', true, null,
   null, null, '2026-12-14',
   'Intake 1 closes 12 January 2027. IELTS 5.5+ depending on programme; MOI accepted in some programmes only.',
   false, 'published'),
  ('r-polimi-arch-design-2027', 'Politecnico di Milano', 'Architecture & Design MSc', 2027, 'Fall',
   'Custom Round', null, '2027-01-28T22:59:00Z', true, null,
   null, null, '2026-12-14',
   'Architecture & Design MSc applications close 28 January 2027. IELTS 6.0 required. Note: the merit-scholarship eligibility deadline (1 December 2026) has passed; admission applications continue.',
   false, 'published'),
  ('r-genova-2027', 'University of Genova', null, 2027, 'Fall',
   'First Call', '2026-12-13T23:00:00Z', '2027-03-31T21:59:00Z', true, null,
   null, null, '2026-12-14',
   'Applications opened 14 December 2026 and run until 31 March 2027. MOI is accepted. Note: the English-taught Computer Engineering Bachelor''s is at the Imperia campus.',
   false, 'published')
on conflict (id) do update set
  university_name = excluded.university_name,
  programme_name = excluded.programme_name,
  intake_year = excluded.intake_year,
  intake_semester = excluded.intake_semester,
  round_name = excluded.round_name,
  opens_at = excluded.opens_at,
  deadline_at = excluded.deadline_at,
  deadline_verified = excluded.deadline_verified,
  manual_status = excluded.manual_status,
  last_verified = excluded.last_verified,
  message = excluded.message,
  pinned = excluded.pinned,
  status = excluded.status;

-- Check afterwards (should show 7 published rows, Padova = Second Call):
-- select id, university_name, round_name, deadline_at, manual_status
-- from public.admission_rounds where status = 'published'
-- order by deadline_at;
