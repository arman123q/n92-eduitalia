/**
 * Unit tests for lib/profileForm.ts — the Google Form enrolment
 * profile (Migration 015 feature):
 *  - exactly 49 questions, serial numbers 1–49 in order;
 *  - exact question wording for spot-checked questions (incl. the
 *    form's own "Meddle Name" spelling);
 *  - NO document-upload field of any kind (the 22 upload questions
 *    from the Google Form are excluded by design);
 *  - every dropdown carries a non-empty option list;
 *  - form completion counts Q1 (account email) and Q49 (consent);
 *  - Google Sheets layout: the six required tabs, in order, with
 *    row lengths matching their column counts.
 *
 * The TypeScript source is transpiled on the fly with the repo's own
 * typescript package (same pattern as student-lib.test.mjs). Its only
 * import is type-only, so it erases cleanly.
 */
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const require = createRequire(new URL("../package.json", import.meta.url));
const ts = require("typescript");
const { readFileSync } = require("node:fs");

let pf;
before(async () => {
  const src = readFileSync(new URL("../lib/profileForm.ts", import.meta.url), "utf8");
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const dir = mkdtempSync(join(tmpdir(), "n92-pf-"));
  const file = join(dir, "profileForm.mjs");
  writeFileSync(file, out);
  pf = await import(file);
});

const UPLOAD_TITLES = [
  "Passport-Sized Photographs (Recent)", "Passport (Front + Back Page)",
  "Language Proficiency Certificate", "10th Marksheet /Certificate",
  "12th Marksheet /Certificate", "Bachelor Transcript/Certificate",
  "Bachelor Degree", "Master Transcript/Certificate", "Master Degree",
  "Portfolio (If Requirement For Master Applicant)",
  "Other qualifications/ Certificate (If Requirement)", "CV or Resume",
  "Letter of Recommendation (LOR)", "Bonafide (For Appearing Applicant)",
  "Prevailing Grading/Credit System/Divisions Criteria (For Appearing Applicant)",
  "JOB Certificate (If Required for Gap)", "PREDICTED MARKSHEET (For Bachelor Applicant)",
  "Attendance (For Master Applicant)", "Experience Certificate.pdf (For Master Applicant)",
  "Internship Certificate.pdf (For Master Applicant)", "Syllabus.pdf (For Master Applicant)",
  "Provisional certificates (For Master Appearing Applicant)",
];

test("49 questions in exact serial order 1..49", () => {
  assert.equal(pf.PROFILE_FORM_FIELDS.length, 49);
  pf.PROFILE_FORM_FIELDS.forEach((f, i) => assert.equal(f.q, i + 1, `field ${i} serial`));
});

test("question wording matches the Google Form (spot checks)", () => {
  const byQ = new Map(pf.PROFILE_FORM_FIELDS.map((f) => [f.q, f.label]));
  assert.equal(byQ.get(1), "Email");
  assert.equal(byQ.get(2), "Preferred Level of Study");
  assert.equal(byQ.get(4), "Meddle Name (As per Passport)"); // spelling as in the form
  assert.equal(byQ.get(11), "Passport Date of ISSUE");
  assert.equal(byQ.get(14), "Date Of Birth (As per Passport)");
  assert.equal(byQ.get(26), "(Expected) Diploma/Intermediate/12th");
  assert.equal(byQ.get(40), "Study Language ( Medium )");
  assert.equal(byQ.get(47), "Total Period of Studies/ Experience");
  assert.equal(byQ.get(48), "Have you previously applied to study abroad?");
  assert.equal(byQ.get(49), "DATA PRIVACY AND CONSENT DECLARATION");
});

test("no document-upload field exists anywhere in the form config", () => {
  for (const f of pf.PROFILE_FORM_FIELDS) {
    assert.notEqual(f.type, "file");
    assert.ok(!/upload|attach/i.test(f.label), `upload-like label: ${f.label}`);
  }
  const labels = pf.PROFILE_FORM_FIELDS.map((f) => f.label);
  for (const t of UPLOAD_TITLES) {
    assert.ok(!labels.includes(t), `upload question leaked in: ${t}`);
  }
});

test("every dropdown has options; consent has the 3 original checkboxes", () => {
  for (const f of pf.PROFILE_FORM_FIELDS) {
    if (f.type === "select") {
      assert.ok(Array.isArray(f.options) && f.options.length >= 2, `Q${f.q} options`);
    }
  }
  assert.equal(pf.CONSENT_CHECKBOXES.length, 3);
  assert.match(pf.CONSENT_CHECKBOXES[0].label, /I have read and understood/);
  assert.match(pf.CONSENT_CHECKBOXES[1].label, /true, accurate and complete/);
  assert.match(pf.CONSENT_CHECKBOXES[2].label, /parent\/guardian/);
});

function blankProfile() {
  const p = { user_id: "11111111-2222-3333-4444-555555555555", updated_at: "2026-11-26T00:00:00Z", form_submitted_at: null, consent_data_privacy: false, consent_accuracy: false, consent_parent_guardian: false };
  for (const f of pf.PROFILE_FORM_FIELDS) if (f.type !== "account-email" && f.type !== "consent") p[f.key] = null;
  return p;
}

test("formCompletion: empty = 0%, email-only = 1/49, full = 100%", () => {
  assert.equal(pf.formCompletion(blankProfile(), null).percent, 0);
  const e = pf.formCompletion(blankProfile(), "a@b.com");
  assert.equal(e.filled, 1);
  assert.equal(e.total, 49);
  assert.equal(e.percent, 2); // percent is required-based: 1 of 46 required
  const full = blankProfile();
  for (const f of pf.PROFILE_FORM_FIELDS) if (f.type !== "account-email" && f.type !== "consent") full[f.key] = "x";
  full.consent_data_privacy = true; full.consent_accuracy = true;
  const c = pf.formCompletion(full, "a@b.com");
  assert.equal(c.percent, 100);
  assert.equal(c.complete, true);
  // An unanswered OPTIONAL question (Q4 middle name) stays at 100%:
  const noMiddle = { ...full, middle_name: null };
  const nm = pf.formCompletion(noMiddle, "a@b.com");
  assert.equal(nm.percent, 100);
  assert.equal(nm.complete, true);
  assert.equal(nm.filled, 48);
});

test("studentCode is stable and human-readable", () => {
  assert.equal(pf.studentCode("11111111-2222-3333-4444-555555555555"), "N92-11111111");
});

test("Sheets layout: six tabs in order, rows match column counts", () => {
  assert.deepEqual(pf.SHEET_TABS.map((t) => t.name), [
    "All Students", "Personal Information", "Academic Information",
    "Family Information", "Contact Information", "Other Profile Information",
  ]);
  const full = blankProfile();
  for (const k of Object.keys(full)) if (typeof full[k] === "string" || full[k] === null) full[k] = full[k] ?? "x";
  for (const f of pf.PROFILE_FORM_FIELDS) if (f.type !== "account-email" && f.type !== "consent") full[f.key] = "x";
  full.consent_data_privacy = true; full.consent_accuracy = true;
  for (const tab of pf.SHEET_TABS) {
    const row = pf.sheetRowFor(tab, full, "a@b.com");
    assert.equal(row.length, tab.columns.length, `${tab.name} row length`);
    assert.equal(row[0], "N92-11111111", `${tab.name} first cell is the Student ID`);
    assert.equal(row[1], full.user_id, `${tab.name} second cell is the Supabase User ID`);
  }
  const all = pf.sheetRowFor(pf.SHEET_TABS[0], full, "a@b.com");
  assert.ok(all.includes("a@b.com"), "All Students row carries the account email");
});
