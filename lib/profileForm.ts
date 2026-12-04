/* ------------------------------------------------------------------ */
/*  Student Profile enrolment form — single source of truth            */
/*                                                                     */
/*  Mirrors the N92 Google Form "Information For University            */
/*  Enrollment" question-for-question, in the original serial order    */
/*  (Q1–Q49). Document-upload questions from that form are             */
/*  deliberately ABSENT — documents are collected separately by        */
/*  email / the Google Form process, never through this page.          */
/*                                                                     */
/*  DROPDOWN OPTIONS — ACTION NEEDED FROM THE OWNER:                   */
/*  The form PDF (print view) shows every dropdown collapsed, and      */
/*  the form link printed in the PDF returns 404, so the original      */
/*  option lists could not be read. The lists below are sensible       */
/*  defaults marked `optionsVerified: false`. When the owner           */
/*  supplies the real options (or a working form link), replace the    */
/*  lists here — this file is the ONLY place they are defined.         */
/* ------------------------------------------------------------------ */

import type { StudentProfile } from "./student";

export type FormSectionId = "A" | "B" | "C" | "D" | "E";
export type FormFieldType = "text" | "date" | "select" | "textarea" | "account-email" | "consent";

export interface ProfileFormField {
  /** Serial number in the original Google Form. */
  q: number;
  /** student_profiles column (or "account_email" for Q1, "consent" for Q49). */
  key: string;
  /** Exact question wording from the Google Form. */
  label: string;
  type: FormFieldType;
  required: boolean;
  section: FormSectionId;
  options?: string[];
  /** True once the owner confirms the option list against the live form. */
  optionsVerified?: boolean;
  hint?: string;
  span?: boolean;
}

export const FORM_SECTIONS: { id: FormSectionId; title: string; sub: string }[] = [
  { id: "A", title: "Personal, Passport & Contact Details", sub: "Questions 1–20 · Exactly as in your enrolment form, in the same order." },
  { id: "B", title: "Education — Qualification 01", sub: "Questions 21–31 · Your most recent qualification, as in the form." },
  { id: "C", title: "Education — Qualification 02", sub: "Questions 32–42 · Your previous qualification, in the same order as the form." },
  { id: "D", title: "Languages & Background", sub: "Questions 43–48." },
  { id: "E", title: "Declaration & Consent", sub: "Question 49 · Required before final submission." },
];

const LEVEL_OF_STUDY = ["Bachelor's Degree", "Master's Degree", "PhD / Doctorate", "Diploma / Certificate", "Foundation / Pathway", "Other"];
const GENDER = ["Male", "Female", "Other", "Prefer not to say"];
const EDUCATION_LEVEL = ["10th / Secondary School", "12th / Higher Secondary (Intermediate)", "Diploma", "Bachelor's Degree", "Master's Degree", "PhD / Doctorate", "Other"];
const PROGRAMME_LENGTH = ["1 Year", "2 Years", "3 Years", "4 Years", "5 Years", "More than 5 Years"];
const STUDIES_STATUS = ["Completed", "Appearing (Final Year)", "In Progress", "Discontinued"];
const FOREIGN_LANGUAGE = ["English", "Italian", "German", "French", "Spanish", "Other"];
const ENGLISH_STATUS = ["IELTS Completed", "TOEFL Completed", "PTE Completed", "Duolingo English Test Completed", "MOI Certificate (Medium of Instruction)", "Preparing / Not Yet Taken", "Not Required"];
const CEFR_LEVEL = ["A1", "A2", "B1", "B2", "C1", "C2", "Not Applicable"];
const TOTAL_PERIOD = ["Less than 1 Year", "1–2 Years", "2–3 Years", "3–4 Years", "4–5 Years", "More than 5 Years"];
const YES_NO = ["Yes", "No"];

export const PROFILE_FORM_FIELDS: ProfileFormField[] = [
  /* ---------------- Section A — Q1–Q20 ---------------- */
  { q: 1, key: "account_email", label: "Email", type: "account-email", required: true, section: "A", hint: "Your signed-in account email — recorded automatically, cannot be changed here." },
  { q: 2, key: "preferred_level_of_study", label: "Preferred Level of Study", type: "select", required: true, section: "A", options: LEVEL_OF_STUDY, optionsVerified: false },
  { q: 3, key: "first_name", label: "First Name (As per Passport)", type: "text", required: true, section: "A" },
  { q: 4, key: "middle_name", label: "Meddle Name (As per Passport)", type: "text", required: false, section: "A" },
  { q: 5, key: "last_name", label: "Last Name (As per Passport)", type: "text", required: true, section: "A" },
  { q: 6, key: "mother_name", label: "Mother Name (As per Passport)", type: "text", required: true, section: "A" },
  { q: 7, key: "father_name", label: "Father Name (As per Passport)", type: "text", required: true, section: "A" },
  { q: 8, key: "gender", label: "Gender", type: "select", required: true, section: "A", options: GENDER, optionsVerified: false },
  { q: 9, key: "citizenship", label: "Citizenship", type: "text", required: true, section: "A" },
  { q: 10, key: "passport_number", label: "Passport Number", type: "text", required: true, section: "A", hint: "Sensitive — visible only to you and the N92 team." },
  { q: 11, key: "passport_issue_date", label: "Passport Date of ISSUE", type: "date", required: true, section: "A" },
  { q: 12, key: "passport_expiry_date", label: "Passport Date of Expiry", type: "date", required: true, section: "A" },
  { q: 13, key: "passport_issued_by", label: "ISSUE By", type: "text", required: true, section: "A" },
  { q: 14, key: "date_of_birth", label: "Date Of Birth (As per Passport)", type: "date", required: true, section: "A" },
  { q: 15, key: "country_of_birth", label: "Country of Birth", type: "text", required: true, section: "A" },
  { q: 16, key: "place_of_birth", label: "Place of Birth", type: "text", required: true, section: "A" },
  { q: 17, key: "address_as_per_passport", label: "Address (As per Passport)", type: "textarea", required: true, section: "A", span: true },
  { q: 18, key: "phone", label: "Mobile Number", type: "text", required: true, section: "A" },
  { q: 19, key: "email_id", label: "Email Id", type: "text", required: true, section: "A" },
  { q: 20, key: "emergency_contact", label: "Emergency Contact With Mobile & Email Id", type: "text", required: false, section: "A", span: true },

  /* ---------------- Section B — Q21–Q31 (Education 01) ---------------- */
  { q: 21, key: "edu1_level", label: "Level Of Education 01", type: "select", required: true, section: "B", options: EDUCATION_LEVEL, optionsVerified: false },
  { q: 22, key: "edu1_program_name", label: "Program Name with Subject", type: "text", required: true, section: "B" },
  { q: 23, key: "edu1_institution", label: "Name of School / Institution with Address", type: "text", required: true, section: "B", span: true },
  { q: 24, key: "edu1_qualification", label: "Awarded Qualification", type: "text", required: true, section: "B" },
  { q: 25, key: "edu1_issue_date", label: "Issue Date (Diploma/Certificate/Marksheet)", type: "date", required: true, section: "B" },
  { q: 26, key: "edu1_expected", label: "(Expected) Diploma/Intermediate/12th", type: "text", required: true, section: "B" },
  { q: 27, key: "edu1_programme_length", label: "Nominal Length of Programme", type: "select", required: true, section: "B", options: PROGRAMME_LENGTH, optionsVerified: false },
  { q: 28, key: "edu1_status", label: "Status of Studies", type: "select", required: true, section: "B", options: STUDIES_STATUS, optionsVerified: false },
  { q: 29, key: "edu1_medium", label: "Study Language (Medium)", type: "text", required: true, section: "B" },
  { q: 30, key: "edu1_gpa", label: "GPA / Average Grade", type: "text", required: true, section: "B" },
  { q: 31, key: "edu1_gpa_max", label: "Maximum GPA / Average Grade Possible", type: "text", required: true, section: "B" },

  /* ---------------- Section C — Q32–Q42 (Education 02) ---------------- */
  { q: 32, key: "edu2_level", label: "Level Of Education 02", type: "select", required: true, section: "C", options: EDUCATION_LEVEL, optionsVerified: false },
  { q: 33, key: "edu2_program_name", label: "Program Name with Subject", type: "text", required: true, section: "C" },
  { q: 34, key: "edu2_institution", label: "Name of School / College / University with Address", type: "text", required: true, section: "C", span: true },
  { q: 35, key: "edu2_qualification", label: "Awarded Qualification", type: "text", required: true, section: "C" },
  { q: 36, key: "edu2_issue_date", label: "Issue Date (Diploma/Certificate/Marksheet/Transcript)", type: "date", required: true, section: "C" },
  { q: 37, key: "edu2_expected", label: "(Expected) Graduation", type: "text", required: true, section: "C" },
  { q: 38, key: "edu2_programme_length", label: "Nominal Length of Programme", type: "select", required: true, section: "C", options: PROGRAMME_LENGTH, optionsVerified: false },
  { q: 39, key: "edu2_status", label: "Status of Studies", type: "select", required: true, section: "C", options: STUDIES_STATUS, optionsVerified: false },
  { q: 40, key: "edu2_medium", label: "Study Language ( Medium )", type: "text", required: true, section: "C" },
  { q: 41, key: "edu2_gpa", label: "GPA / Average Grade", type: "text", required: true, section: "C" },
  { q: 42, key: "edu2_gpa_max", label: "Maximum GPA / Average Grade Possible", type: "text", required: true, section: "C" },

  /* ---------------- Section D — Q43–Q48 ---------------- */
  { q: 43, key: "native_language", label: "Native Language", type: "text", required: true, section: "D" },
  { q: 44, key: "foreign_language", label: "Foreign Language", type: "select", required: true, section: "D", options: FOREIGN_LANGUAGE, optionsVerified: false },
  { q: 45, key: "english_proficiency_status", label: "English Proficiency Status", type: "select", required: true, section: "D", options: ENGLISH_STATUS, optionsVerified: false },
  { q: 46, key: "language_proficiency_level", label: "Language Proficiency Level", type: "select", required: false, section: "D", options: CEFR_LEVEL, optionsVerified: false },
  { q: 47, key: "total_period_studies", label: "Total Period of Studies/ Experience", type: "select", required: true, section: "D", options: TOTAL_PERIOD, optionsVerified: false },
  { q: 48, key: "applied_abroad_before", label: "Have you previously applied to study abroad?", type: "select", required: true, section: "D", options: YES_NO, optionsVerified: false },

  /* ---------------- Section E — Q49 ---------------- */
  { q: 49, key: "consent", label: "DATA PRIVACY AND CONSENT DECLARATION", type: "consent", required: true, section: "E" },
];

/** The declaration text, condensed faithfully from the Google Form. */
export const CONSENT_DECLARATION_TEXT =
  "I understand and consent to N92_eduItalia / the concerned service provider collecting, storing, processing and using the personal information that I provide for the purpose of providing educational guidance and related services. The information may include identity and contact details, passport/identity documents, photographs, academic records, financial documents and other information reasonably required for admission, pre-enrolment, scholarship, visa, documentation and related services. Where necessary for these services, I authorize the service provider to share relevant information with universities, educational institutions, government/visa authorities, embassies/consulates, scholarship authorities and authorized third-party service providers such as translators, legalization agents and courier/service partners. I understand that some information may need to be transferred outside India, including to Italy, where required for my educational application or related services. Where account or portal-management assistance is specifically authorized, I understand that the service provider may access or manage relevant application portals and accounts for the agreed purpose. I will not submit passwords, OTPs, PINs or other highly sensitive security credentials through this form. I confirm that the information and documents I provide are genuine, accurate and complete. I understand that the service provider acts as an educational facilitator/consultant and that admission, scholarship and visa decisions are ultimately made by the relevant universities, authorities or government bodies. I understand that my information may be retained for the duration of the relevant process and subsequently for reasonable internal, legal or compliance purposes. By submitting this form, I provide my consent to the above collection, processing and sharing of my information for the stated purposes.";

export const CONSENT_CHECKBOXES: { key: "consent_data_privacy" | "consent_accuracy" | "consent_parent_guardian"; label: string; required: boolean }[] = [
  { key: "consent_data_privacy", required: true, label: "I have read and understood the above Data Privacy and Consent Declaration and voluntarily consent to the collection, processing, storage and necessary sharing/transfer of my personal information for the stated educational and related service purposes." },
  { key: "consent_accuracy", required: true, label: "I confirm that the information provided in this form is true, accurate and complete to the best of my knowledge." },
  { key: "consent_parent_guardian", required: false, label: "I am the parent/guardian of the above-named student and consent to the collection, processing and necessary sharing of the student's information for the stated purposes." },
];

/** Stable, human-readable Student ID shown in the Sheet and Admin. */
export function studentCode(userId: string): string {
  return "N92-" + userId.replace(/-/g, "").slice(0, 8).toUpperCase();
}

/** Compose the display name from the passport name parts (Q3–Q5). */
export function composeFullName(p: Partial<Record<string, unknown>>): string {
  return [p.first_name, p.middle_name, p.last_name]
    .map((v) => (v == null ? "" : String(v).trim()))
    .filter(Boolean)
    .join(" ");
}

/* ------------------------------------------------------------------ */
/*  Form completion — counts the 49 questions. Q1 counts from the      */
/*  account email; Q49 counts when the two required consent boxes      */
/*  are ticked (the parent/guardian box is situational).               */
/* ------------------------------------------------------------------ */
export interface FormCompletion { percent: number; filled: number; total: number; missing: string[]; complete: boolean }

export function formCompletion(
  profile: StudentProfile | null | undefined,
  accountEmail?: string | null
): FormCompletion {
  const missing: string[] = [];
  let filled = 0;
  let requiredTotal = 0;
  let requiredFilled = 0;
  for (const f of PROFILE_FORM_FIELDS) {
    let has = false;
    if (f.type === "account-email") {
      has = !!(accountEmail && accountEmail.trim());
    } else if (f.type === "consent") {
      has = !!(profile?.consent_data_privacy && profile?.consent_accuracy);
    } else {
      const v = profile ? (profile as unknown as Record<string, unknown>)[f.key] : null;
      has = v !== null && v !== undefined && String(v).trim() !== "";
    }
    if (has) filled += 1;
    // The PERCENT and the "complete" flag are based on the REQUIRED
    // questions only: the three optional questions (Q4 middle name,
    // Q20 emergency contact, Q46 proficiency level) still count in
    // the raw "X of 49" filled total when answered, but an empty
    // optional answer never holds a student below 100% or lists as
    // missing — a student may simply have no middle name.
    if (f.required) {
      requiredTotal += 1;
      if (has) requiredFilled += 1;
      else missing.push(`Q${f.q} ${f.label}`);
    }
  }
  const total = PROFILE_FORM_FIELDS.length;
  return {
    percent: requiredTotal ? Math.round((requiredFilled / requiredTotal) * 100) : 0,
    filled,
    total,
    missing,
    complete: requiredFilled === requiredTotal,
  };
}

/* ------------------------------------------------------------------ */
/*  Google Sheets layout — the workbook "N92 Edu-Italia – Student      */
/*  Database". `key` is a student_profiles column, or one of the       */
/*  special keys resolved by the sync: student_code, account_email,    */
/*  full_name, completion_percent, submitted_date, updated_date.       */
/*  The sheet-sync Edge Function mirrors this layout exactly.          */
/* ------------------------------------------------------------------ */
export interface SheetColumn { header: string; key: string }

const ID_COLS: SheetColumn[] = [
  { header: "Student ID", key: "student_code" },
  { header: "Supabase User ID", key: "user_id" },
  { header: "Full Name", key: "full_name" },
];

export const SHEET_TABS: { name: string; columns: SheetColumn[] }[] = [
  {
    name: "All Students",
    columns: [
      ...ID_COLS,
      { header: "Account Email", key: "account_email" },
      { header: "Preferred Level of Study", key: "preferred_level_of_study" },
      { header: "First Name (As per Passport)", key: "first_name" },
      { header: "Middle Name (As per Passport)", key: "middle_name" },
      { header: "Last Name (As per Passport)", key: "last_name" },
      { header: "Gender", key: "gender" },
      { header: "Citizenship", key: "citizenship" },
      { header: "Passport Number", key: "passport_number" },
      { header: "Date Of Birth (As per Passport)", key: "date_of_birth" },
      { header: "Mobile Number", key: "phone" },
      { header: "Email Id", key: "email_id" },
      { header: "Profile Completion %", key: "completion_percent" },
      { header: "Submitted On", key: "submitted_date" },
      { header: "Last Updated", key: "updated_date" },
      { header: "Sheet Sync Status", key: "sheet_sync_status" },
    ],
  },
  {
    name: "Personal Information",
    columns: [
      ...ID_COLS,
      { header: "Preferred Level of Study", key: "preferred_level_of_study" },
      { header: "First Name (As per Passport)", key: "first_name" },
      { header: "Middle Name (As per Passport)", key: "middle_name" },
      { header: "Last Name (As per Passport)", key: "last_name" },
      { header: "Mother Name (As per Passport)", key: "mother_name" },
      { header: "Father Name (As per Passport)", key: "father_name" },
      { header: "Gender", key: "gender" },
      { header: "Citizenship", key: "citizenship" },
      { header: "Passport Number", key: "passport_number" },
      { header: "Passport Date of ISSUE", key: "passport_issue_date" },
      { header: "Passport Date of Expiry", key: "passport_expiry_date" },
      { header: "ISSUE By", key: "passport_issued_by" },
      { header: "Date Of Birth (As per Passport)", key: "date_of_birth" },
      { header: "Country of Birth", key: "country_of_birth" },
      { header: "Place of Birth", key: "place_of_birth" },
      { header: "Address (As per Passport)", key: "address_as_per_passport" },
    ],
  },
  {
    name: "Academic Information",
    columns: [
      ...ID_COLS,
      { header: "Level Of Education 01", key: "edu1_level" },
      { header: "Program Name with Subject (01)", key: "edu1_program_name" },
      { header: "Name of School / Institution with Address (01)", key: "edu1_institution" },
      { header: "Awarded Qualification (01)", key: "edu1_qualification" },
      { header: "Issue Date (01)", key: "edu1_issue_date" },
      { header: "(Expected) Diploma/Intermediate/12th", key: "edu1_expected" },
      { header: "Nominal Length of Programme (01)", key: "edu1_programme_length" },
      { header: "Status of Studies (01)", key: "edu1_status" },
      { header: "Study Language (Medium) (01)", key: "edu1_medium" },
      { header: "GPA / Average Grade (01)", key: "edu1_gpa" },
      { header: "Maximum GPA / Average Grade Possible (01)", key: "edu1_gpa_max" },
      { header: "Level Of Education 02", key: "edu2_level" },
      { header: "Program Name with Subject (02)", key: "edu2_program_name" },
      { header: "Name of School / College / University with Address (02)", key: "edu2_institution" },
      { header: "Awarded Qualification (02)", key: "edu2_qualification" },
      { header: "Issue Date (02)", key: "edu2_issue_date" },
      { header: "(Expected) Graduation", key: "edu2_expected" },
      { header: "Nominal Length of Programme (02)", key: "edu2_programme_length" },
      { header: "Status of Studies (02)", key: "edu2_status" },
      { header: "Study Language (Medium) (02)", key: "edu2_medium" },
      { header: "GPA / Average Grade (02)", key: "edu2_gpa" },
      { header: "Maximum GPA / Average Grade Possible (02)", key: "edu2_gpa_max" },
    ],
  },
  {
    name: "Family Information",
    columns: [
      ...ID_COLS,
      { header: "Mother Name (As per Passport)", key: "mother_name" },
      { header: "Father Name (As per Passport)", key: "father_name" },
      { header: "Emergency Contact With Mobile & Email Id", key: "emergency_contact" },
      { header: "Parent/Guardian Consent Given", key: "consent_parent_guardian" },
    ],
  },
  {
    name: "Contact Information",
    columns: [
      ...ID_COLS,
      { header: "Account Email", key: "account_email" },
      { header: "Email Id", key: "email_id" },
      { header: "Mobile Number", key: "phone" },
      { header: "Address (As per Passport)", key: "address_as_per_passport" },
      { header: "Current Country", key: "current_country" },
      { header: "Current City", key: "current_city" },
      { header: "Current Address", key: "current_address" },
      { header: "Emergency Contact With Mobile & Email Id", key: "emergency_contact" },
    ],
  },
  {
    name: "Other Profile Information",
    columns: [
      ...ID_COLS,
      { header: "Native Language", key: "native_language" },
      { header: "Foreign Language", key: "foreign_language" },
      { header: "English Proficiency Status", key: "english_proficiency_status" },
      { header: "Language Proficiency Level", key: "language_proficiency_level" },
      { header: "Total Period of Studies/ Experience", key: "total_period_studies" },
      { header: "Have you previously applied to study abroad?", key: "applied_abroad_before" },
      { header: "Consent — Data Privacy Declaration", key: "consent_data_privacy" },
      { header: "Consent — Information True & Accurate", key: "consent_accuracy" },
      { header: "Consent — Parent/Guardian", key: "consent_parent_guardian" },
      { header: "Consent Given At", key: "consent_given_at" },
      { header: "Preferred Intake", key: "preferred_intake" },
      { header: "Preferred Destination in Italy", key: "preferred_destination" },
      { header: "Notes for Counsellor", key: "notes_from_student" },
    ],
  },
];

/** Build one Sheet row (string cells) for a tab, in column order. */
export function sheetRowFor(
  tab: { name: string; columns: SheetColumn[] },
  profile: StudentProfile,
  accountEmail: string | null
): string[] {
  const rec = profile as unknown as Record<string, unknown>;
  return tab.columns.map((c) => {
    switch (c.key) {
      case "student_code": return studentCode(profile.user_id);
      case "account_email": return accountEmail ?? "";
      case "completion_percent": return String(formCompletion(profile, accountEmail).percent);
      case "submitted_date": return profile.form_submitted_at ?? "";
      case "updated_date": return profile.updated_at ?? "";
      default: {
        const v = rec[c.key];
        if (v === null || v === undefined) return "";
        if (typeof v === "boolean") return v ? "Yes" : "No";
        return String(v);
      }
    }
  });
}
