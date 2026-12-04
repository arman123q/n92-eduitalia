"use client";

import { useEffect, useMemo, useState } from "react";
import StudentGate, { useStudent } from "@/components/student/StudentGate";
import ProfilePhoto from "@/components/student/ProfilePhoto";
import { studentUpdate, triggerSheetSync, type StudentProfile } from "@/lib/student";
import {
  PROFILE_FORM_FIELDS,
  FORM_SECTIONS,
  CONSENT_DECLARATION_TEXT,
  CONSENT_CHECKBOXES,
  formCompletion,
  composeFullName,
  type ProfileFormField,
} from "@/lib/profileForm";

/**
 * The student's enrolment profile — the N92 Google Form
 * ("Information For University Enrollment") rebuilt into the portal,
 * question-for-question in the original serial order (Q1–Q49).
 * Document-upload questions are intentionally NOT part of this form;
 * documents are collected separately by email / the Google Form.
 *
 * Saving writes to student_profiles FIRST (Supabase is the source of
 * truth). After a confirmed save, the sheet-sync Edge Function is
 * asked to mirror the row into the owner's Google Sheets workbook;
 * a sync failure never loses the saved data — the profile keeps its
 * sheet_sync_status and the owner can retry from the Admin Dashboard.
 */
type FormState = Record<string, string>;
type ConsentState = Record<string, boolean>;

const DATA_FIELDS = PROFILE_FORM_FIELDS.filter((f) => f.type !== "account-email" && f.type !== "consent");

function toForm(p: StudentProfile): FormState {
  const out: FormState = {};
  const rec = p as unknown as Record<string, unknown>;
  for (const f of DATA_FIELDS) {
    const v = rec[f.key];
    out[f.key] = v == null ? "" : String(v);
  }
  out.notes_from_student = p.notes_from_student ?? "";
  return out;
}

function toConsent(p: StudentProfile): ConsentState {
  return {
    consent_data_privacy: !!p.consent_data_privacy,
    consent_accuracy: !!p.consent_accuracy,
    consent_parent_guardian: !!p.consent_parent_guardian,
  };
}

function FieldControl({
  f,
  value,
  onChange,
  accountEmail,
}: {
  f: ProfileFormField;
  value: string;
  onChange: (v: string) => void;
  accountEmail: string;
}) {
  const id = `pf-${f.key}`;
  if (f.type === "account-email") {
    return (
      <input id={id} className="field-input bg-[#f7f4ec] text-[#202824]/75" value={accountEmail} readOnly
        aria-readonly="true" />
    );
  }
  if (f.type === "select") {
    return (
      <select id={id} className="field-input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select…</option>
        {(f.options ?? []).map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    );
  }
  if (f.type === "textarea") {
    return (
      <textarea id={id} className="field-input" rows={2} value={value}
        onChange={(e) => onChange(e.target.value)} placeholder="Your answer" />
    );
  }
  return (
    <input id={id} className="field-input" type={f.type === "date" ? "date" : "text"}
      autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)}
      placeholder={f.type === "date" ? undefined : "Your answer"} />
  );
}

function Inner() {
  const { userId, account, profile, refreshProfile } = useStudent();
  const accountEmail = account?.email ?? "";
  const [form, setForm] = useState<FormState>(() => toForm(profile));
  const [consent, setConsent] = useState<ConsentState>(() => toConsent(profile));
  const [busy, setBusy] = useState<"" | "draft" | "update" | "submit">("");
  const [error, setError] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [syncMsg, setSyncMsg] = useState("");

  useEffect(() => { setForm(toForm(profile)); setConsent(toConsent(profile)); }, [profile]);

  const completion = useMemo(() => {
    // Live completion from the form being edited (not just the saved row).
    const merged = { ...profile, ...form, ...consent } as unknown as StudentProfile;
    return formCompletion(merged, accountEmail);
  }, [profile, form, consent, accountEmail]);

  function buildPatch(submit: boolean): { patch?: Record<string, unknown>; missing?: string[] } {
    const patch: Record<string, unknown> = {};
    const missing: string[] = [];
    for (const f of DATA_FIELDS) {
      const v = (form[f.key] ?? "").trim();
      if (submit && f.required && v === "") missing.push(`Q${f.q} ${f.label}`);
      patch[f.key] = v === "" ? null : v;
    }
    // Legacy mirrors so the rest of the portal (Admin lists, headers)
    // keeps showing the student's name / phone / nationality.
    const fullName = composeFullName(form);
    if (fullName) { patch.full_name = fullName; patch.passport_name = fullName; }
    if ((form.citizenship ?? "").trim()) patch.nationality = form.citizenship.trim();
    patch.notes_from_student = (form.notes_from_student ?? "").trim() || null;
    for (const c of CONSENT_CHECKBOXES) patch[c.key] = !!consent[c.key];
    if (submit) {
      for (const c of CONSENT_CHECKBOXES) {
        if (c.required && !consent[c.key]) missing.push(`Q49 ${c.label.slice(0, 60)}…`);
      }
      if (missing.length) return { missing };
      patch.form_submitted_at = new Date().toISOString();
      if (!profile.consent_given_at) patch.consent_given_at = new Date().toISOString();
    }
    return { patch };
  }

  async function save(kind: "draft" | "update" | "submit") {
    setBusy(kind);
    setError("");
    setSavedMsg("");
    setSyncMsg("");
    const { patch, missing } = buildPatch(kind === "submit");
    if (!patch) {
      setError(`Please complete the required questions before submitting: ${missing!.slice(0, 6).join("; ")}${missing!.length > 6 ? ` — and ${missing!.length - 6} more` : ""}`);
      setBusy("");
      return;
    }
    const r = await studentUpdate<StudentProfile>(
      "student_profiles",
      `user_id=eq.${encodeURIComponent(userId)}`,
      patch
    );
    if (!r.ok) { setError(r.error); setBusy(""); return; }
    const refreshed = await refreshProfile();
    setBusy("");
    if (!refreshed.ok && !refreshed.sessionExpired) {
      setError(`Your changes were saved, but the page could not reload your latest profile details: ${refreshed.error || "unknown error"}`);
      return;
    }
    setSavedMsg(
      kind === "submit" ? "Profile submitted — thank you." :
      kind === "update" ? "Profile updated." : "Draft saved."
    );
    // Supabase save is confirmed; now mirror to Google Sheets.
    const sync = await triggerSheetSync();
    setSyncMsg(
      sync.ok
        ? "Google Sheets copy updated ✓"
        : "Your information is saved safely here. The Google Sheets copy could not be updated just now — it will be retried by the N92 team."
    );
    await refreshProfile();
  }

  return (
    <div className="max-w-3xl">
      <h2 className="font-display text-2xl font-bold text-[#103f35]">My Profile</h2>
      <p className="mt-1 text-[0.93rem] text-[#202824]/70">
        Keep these details current — your counsellor uses them for your applications and visa file.
        Only you and the N92 team can see them.
      </p>

      <div className="panel mt-5 flex items-center gap-4 px-5 py-4">
        <span className="whitespace-nowrap text-[0.85rem] font-semibold text-[#0b2e27]">Profile completion</span>
        <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#efe9da]">
          <span className="block h-full rounded-full bg-gradient-to-r from-[#1a5747] to-[#c7a05a]"
            style={{ width: `${completion.percent}%` }} />
        </span>
        <span className="font-display text-lg font-bold text-[#103f35]">{completion.percent}%</span>
        <span className="hidden text-[0.8rem] text-[#202824]/55 sm:inline">
          {completion.filled} of {completion.total} questions answered
        </span>
        {profile.sheet_sync_status === "synced" && (
          <span className="rounded-full bg-[#103f35]/10 px-2.5 py-1 text-[0.72rem] font-semibold text-[#103f35]">Sheets: Synced</span>
        )}
        {profile.sheet_sync_status === "failed" && (
          <span className="rounded-full bg-[#b3392e]/10 px-2.5 py-1 text-[0.72rem] font-semibold text-[#b3392e]">Sheets: Retry pending</span>
        )}
      </div>

      <ProfilePhoto userId={userId} displayName={profile.full_name} />

      <form noValidate onSubmit={(e) => e.preventDefault()}>
        {FORM_SECTIONS.map((sec) => (
          <section key={sec.id} className="panel mt-6 p-6" aria-label={sec.title}>
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#103f35] text-[0.85rem] font-bold text-white">{sec.id}</span>
              <h3 className="font-display text-xl font-bold text-[#103f35]">{sec.title}</h3>
            </div>
            <p className="mb-4 ml-11 mt-1 text-[0.82rem] text-[#202824]/60">{sec.sub}</p>

            {sec.id !== "E" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {PROFILE_FORM_FIELDS.filter((f) => f.section === sec.id).map((f) => (
                  <div key={f.key} className={f.span ? "sm:col-span-2" : ""}>
                    <label className="field-label" htmlFor={`pf-${f.key}`}>
                      <span className="mr-2 inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-[#c7a05a]/60 bg-[#f3efe4] px-1 text-[0.68rem] font-bold text-[#1a5747]">{f.q}</span>
                      {f.label}
                      {f.required && <span className="text-[#b3392e]"> *</span>}
                    </label>
                    <FieldControl f={f} value={f.type === "account-email" ? accountEmail : (form[f.key] ?? "")}
                      accountEmail={accountEmail}
                      onChange={(v) => setForm((s) => ({ ...s, [f.key]: v }))} />
                    {f.hint && <p className="mt-1 text-[0.78rem] text-[#202824]/55">{f.hint}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <p className="field-label">
                  <span className="mr-2 inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-[#c7a05a]/60 bg-[#f3efe4] px-1 text-[0.68rem] font-bold text-[#1a5747]">49</span>
                  DATA PRIVACY AND CONSENT DECLARATION <span className="text-[#b3392e]">*</span>
                </p>
                <div className="max-h-48 overflow-y-auto rounded-xl border border-[#103f35]/15 bg-[#fbf9f3] p-4 text-[0.86rem] leading-relaxed text-[#333a36]">
                  {CONSENT_DECLARATION_TEXT}
                </div>
                {CONSENT_CHECKBOXES.map((c) => (
                  <label key={c.key} className="mt-3.5 flex cursor-pointer items-start gap-3 text-[0.9rem] leading-relaxed">
                    <input type="checkbox" className="mt-0.5 h-5 w-5 flex-none accent-[#103f35]"
                      checked={!!consent[c.key]}
                      onChange={(e) => setConsent((s) => ({ ...s, [c.key]: e.target.checked }))} />
                    <span>{c.label}{c.required && <span className="text-[#b3392e]"> *</span>}</span>
                  </label>
                ))}
              </div>
            )}
          </section>
        ))}

        <div className="panel mt-6 p-6">
          <label className="field-label" htmlFor="pf-notes_from_student">Notes for your counsellor</label>
          <textarea id="pf-notes_from_student" className="field-input" rows={3}
            value={form.notes_from_student ?? ""}
            onChange={(e) => setForm((s) => ({ ...s, notes_from_student: e.target.value }))} />
        </div>

        <div className="mt-6 rounded-2xl border border-[#c7a05a]/60 bg-[#f3efe4] px-5 py-4 text-[0.88rem] leading-relaxed text-[#3d443f]">
          <strong className="text-[#0b2e27]">Documents are not uploaded here.</strong>{" "}
          As before, please send your documents separately by email or through the existing
          Google Form process — this profile form collects information only.
        </div>

        {error && <p className="field-error mt-4" role="alert">{error}</p>}
        {savedMsg && <p className="mt-4 text-[0.9rem] font-semibold text-[#103f35]" role="status">{savedMsg}</p>}
        {syncMsg && <p className="mt-1 text-[0.85rem] text-[#202824]/70" role="status">{syncMsg}</p>}

        <div className="mt-5 flex flex-wrap items-center gap-3 pb-4">
          <button type="button" className="btn-ghost" disabled={!!busy} onClick={() => save("draft")}>
            {busy === "draft" ? "Saving…" : "Save draft"}
          </button>
          <button type="button" className="btn-gold" disabled={!!busy} onClick={() => save("update")}>
            {busy === "update" ? "Updating…" : "Update profile"}
          </button>
          <button type="button" className="btn-primary" disabled={!!busy} onClick={() => save("submit")}>
            {busy === "submit" ? "Submitting…" : "Submit profile"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function StudentProfilePage() {
  return (
    <StudentGate>
      <Inner />
    </StudentGate>
  );
}
