-- =====================================================================
-- Migration 015 — Student Profile Google-Form fields + Sheets sync state
-- N92 Edu-Italia · Student Portal
--
-- WHAT THIS DOES (additive only — nothing is renamed, dropped or
-- rewritten):
--   1. Adds the Google Form ("Information For University Enrollment")
--      question columns to public.student_profiles, in the form's
--      original serial order (Q2–Q49; Q1 Email is the account email).
--      Document-upload questions are intentionally NOT represented —
--      no upload columns are created.
--   2. Adds Google Sheets sync bookkeeping columns used by the
--      `sheet-sync` Edge Function.
--
-- SAFETY:
--   * Every statement uses IF NOT EXISTS — re-running is a no-op.
--   * No existing column, row, policy or table is touched. RLS on
--     student_profiles is unchanged: the new columns are covered by
--     the table's existing owner/student policies automatically.
--   * Passport number handling is unchanged (never exported to Excel;
--     it IS included in the owner's private Google Sheet workbook,
--     which only the owner and the service account can open).
--
-- Run in: Supabase Dashboard → SQL Editor → paste → Run.
-- Then run Migration_015_Verification.sql and share the output.
-- =====================================================================

begin;

-- ---------- Q2 · Preferred Level of Study ----------
alter table public.student_profiles
  add column if not exists preferred_level_of_study text;

-- ---------- Q3–Q7 · Names (as per passport) ----------
alter table public.student_profiles
  add column if not exists first_name text,
  add column if not exists middle_name text,
  add column if not exists last_name text,
  add column if not exists mother_name text,
  add column if not exists father_name text;

-- ---------- Q8–Q9 · Gender / Citizenship ----------
alter table public.student_profiles
  add column if not exists gender text,
  add column if not exists citizenship text;

-- ---------- Q10–Q13 · Passport (number + DOB already exist) ----------
alter table public.student_profiles
  add column if not exists passport_issue_date date,
  add column if not exists passport_expiry_date date,
  add column if not exists passport_issued_by text;

-- ---------- Q15–Q17 · Birth place / address ----------
alter table public.student_profiles
  add column if not exists country_of_birth text,
  add column if not exists place_of_birth text,
  add column if not exists address_as_per_passport text;

-- ---------- Q19–Q20 · Email Id / Emergency contact ----------
-- (Q18 Mobile Number is stored in the existing `phone` column.)
alter table public.student_profiles
  add column if not exists email_id text,
  add column if not exists emergency_contact text;

-- ---------- Q21–Q31 · Education 01 ----------
alter table public.student_profiles
  add column if not exists edu1_level text,
  add column if not exists edu1_program_name text,
  add column if not exists edu1_institution text,
  add column if not exists edu1_qualification text,
  add column if not exists edu1_issue_date date,
  add column if not exists edu1_expected text,
  add column if not exists edu1_programme_length text,
  add column if not exists edu1_status text,
  add column if not exists edu1_medium text,
  add column if not exists edu1_gpa text,
  add column if not exists edu1_gpa_max text;

-- ---------- Q32–Q42 · Education 02 ----------
alter table public.student_profiles
  add column if not exists edu2_level text,
  add column if not exists edu2_program_name text,
  add column if not exists edu2_institution text,
  add column if not exists edu2_qualification text,
  add column if not exists edu2_issue_date date,
  add column if not exists edu2_expected text,
  add column if not exists edu2_programme_length text,
  add column if not exists edu2_status text,
  add column if not exists edu2_medium text,
  add column if not exists edu2_gpa text,
  add column if not exists edu2_gpa_max text;

-- ---------- Q43–Q48 · Languages & background ----------
alter table public.student_profiles
  add column if not exists native_language text,
  add column if not exists foreign_language text,
  add column if not exists english_proficiency_status text,
  add column if not exists language_proficiency_level text,
  add column if not exists total_period_studies text,
  add column if not exists applied_abroad_before text;

-- ---------- Q49 · Data Privacy and Consent Declaration ----------
alter table public.student_profiles
  add column if not exists consent_data_privacy boolean not null default false,
  add column if not exists consent_accuracy boolean not null default false,
  add column if not exists consent_parent_guardian boolean not null default false,
  add column if not exists consent_given_at timestamptz,
  add column if not exists form_submitted_at timestamptz;

-- ---------- Google Sheets sync bookkeeping ----------
alter table public.student_profiles
  add column if not exists sheet_sync_status text not null default 'pending',
  add column if not exists sheet_synced_at timestamptz,
  add column if not exists sheet_sync_error text,
  add column if not exists sheet_row_number integer;

alter table public.student_profiles
  drop constraint if exists student_profiles_sheet_sync_status_check;
alter table public.student_profiles
  add constraint student_profiles_sheet_sync_status_check
  check (sheet_sync_status in ('pending', 'synced', 'failed'));

comment on column public.student_profiles.sheet_sync_status is
  'Google Sheets sync state for this profile: pending | synced | failed. Written only by the sheet-sync Edge Function (service role).';
comment on column public.student_profiles.form_submitted_at is
  'When the student last pressed "Submit profile" on the enrolment form (draft saves do not set this).';

commit;
