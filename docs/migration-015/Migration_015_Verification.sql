-- Migration 015 — Verification (read-only). Expect:
--  1) column_count = 53 new columns listed below present.
--  2) sheet_sync_status default 'pending' and check constraint present.
--  3) Existing row count unchanged (compare with your own records).
select count(*) as new_columns_present
from information_schema.columns
where table_schema = 'public' and table_name = 'student_profiles'
  and column_name in (
    'preferred_level_of_study','first_name','middle_name','last_name','mother_name','father_name',
    'gender','citizenship','passport_issue_date','passport_expiry_date','passport_issued_by',
    'country_of_birth','place_of_birth','address_as_per_passport','email_id','emergency_contact',
    'edu1_level','edu1_program_name','edu1_institution','edu1_qualification','edu1_issue_date',
    'edu1_expected','edu1_programme_length','edu1_status','edu1_medium','edu1_gpa','edu1_gpa_max',
    'edu2_level','edu2_program_name','edu2_institution','edu2_qualification','edu2_issue_date',
    'edu2_expected','edu2_programme_length','edu2_status','edu2_medium','edu2_gpa','edu2_gpa_max',
    'native_language','foreign_language','english_proficiency_status','language_proficiency_level',
    'total_period_studies','applied_abroad_before','consent_data_privacy','consent_accuracy',
    'consent_parent_guardian','consent_given_at','form_submitted_at',
    'sheet_sync_status','sheet_synced_at','sheet_sync_error','sheet_row_number');

select column_name, column_default, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'student_profiles'
  and column_name = 'sheet_sync_status';

select conname from pg_constraint
where conrelid = 'public.student_profiles'::regclass
  and conname = 'student_profiles_sheet_sync_status_check';

select count(*) as existing_student_rows from public.student_profiles;
