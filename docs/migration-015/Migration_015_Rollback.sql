-- Migration 015 — Rollback (drops ONLY the columns 015 added).
-- WARNING: this permanently deletes any data students entered in the
-- new form fields. Use only if the feature is being withdrawn.
begin;
alter table public.student_profiles
  drop constraint if exists student_profiles_sheet_sync_status_check;
alter table public.student_profiles
  drop column if exists preferred_level_of_study,
  drop column if exists first_name, drop column if exists middle_name,
  drop column if exists last_name, drop column if exists mother_name,
  drop column if exists father_name, drop column if exists gender,
  drop column if exists citizenship, drop column if exists passport_issue_date,
  drop column if exists passport_expiry_date, drop column if exists passport_issued_by,
  drop column if exists country_of_birth, drop column if exists place_of_birth,
  drop column if exists address_as_per_passport, drop column if exists email_id,
  drop column if exists emergency_contact,
  drop column if exists edu1_level, drop column if exists edu1_program_name,
  drop column if exists edu1_institution, drop column if exists edu1_qualification,
  drop column if exists edu1_issue_date, drop column if exists edu1_expected,
  drop column if exists edu1_programme_length, drop column if exists edu1_status,
  drop column if exists edu1_medium, drop column if exists edu1_gpa,
  drop column if exists edu1_gpa_max,
  drop column if exists edu2_level, drop column if exists edu2_program_name,
  drop column if exists edu2_institution, drop column if exists edu2_qualification,
  drop column if exists edu2_issue_date, drop column if exists edu2_expected,
  drop column if exists edu2_programme_length, drop column if exists edu2_status,
  drop column if exists edu2_medium, drop column if exists edu2_gpa,
  drop column if exists edu2_gpa_max,
  drop column if exists native_language, drop column if exists foreign_language,
  drop column if exists english_proficiency_status, drop column if exists language_proficiency_level,
  drop column if exists total_period_studies, drop column if exists applied_abroad_before,
  drop column if exists consent_data_privacy, drop column if exists consent_accuracy,
  drop column if exists consent_parent_guardian, drop column if exists consent_given_at,
  drop column if exists form_submitted_at,
  drop column if exists sheet_sync_status, drop column if exists sheet_synced_at,
  drop column if exists sheet_sync_error, drop column if exists sheet_row_number;
commit;
