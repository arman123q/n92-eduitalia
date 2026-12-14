// =====================================================================
// sheet-sync — Supabase Edge Function (Deno)
//
// Mirrors ONE student's profile row from Supabase (the source of truth)
// into the owner's central Google Sheets workbook
// "N92 Edu-Italia – Student Database".
//
// Called by the website AFTER a profile save has succeeded:
//   POST /functions/v1/sheet-sync            → sync the caller's own row
//   POST /functions/v1/sheet-sync {user_id}  → owner only (Admin retry)
//
// Security:
//   * The caller's Supabase JWT is verified against the Auth API.
//   * A student can only sync their own row; only the owner account
//     may name another user_id.
//   * Google access uses a service-account key that lives ONLY in
//     this function's secrets (GOOGLE_SERVICE_ACCOUNT_JSON) — it is
//     never shipped to the browser.
//   * The workbook is shared only with the service account + owner.
//
// Reliability:
//   * Upsert keyed by the Supabase User ID column — re-running a sync
//     updates the same row, never creates a duplicate.
//   * Google calls retry up to 3 times on 429/5xx.
//   * The outcome is written back to student_profiles
//     (sheet_sync_status / sheet_synced_at / sheet_sync_error /
//     sheet_row_number), so the Admin Dashboard shows the true state
//     and a failed sync can be retried without any data loss.
//
// Required function secrets:
//   GOOGLE_SERVICE_ACCOUNT_JSON  — full service-account JSON key
//   GOOGLE_SHEET_ID              — the workbook's spreadsheet ID
// (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are provided automatically.)
// =====================================================================

// deno-lint-ignore-file no-explicit-any

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SHEET_ID = Deno.env.get("GOOGLE_SHEET_ID") ?? "";
const SA_JSON = Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON") ?? "";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

/* ---------------- Sheet layout (mirror of lib/profileForm.ts) ------- */
const ID_COLS = [
  { header: "Student ID", key: "student_code" },
  { header: "Supabase User ID", key: "user_id" },
  { header: "Full Name", key: "full_name" },
];
const TABS: { name: string; columns: { header: string; key: string }[] }[] = [
  { name: "All Students", columns: [...ID_COLS,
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
    { header: "Sheet Sync Status", key: "sheet_sync_status" } ] },
  { name: "Personal Information", columns: [...ID_COLS,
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
    { header: "Address (As per Passport)", key: "address_as_per_passport" } ] },
  { name: "Academic Information", columns: [...ID_COLS,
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
    { header: "Maximum GPA / Average Grade Possible (02)", key: "edu2_gpa_max" } ] },
  { name: "Family Information", columns: [...ID_COLS,
    { header: "Mother Name (As per Passport)", key: "mother_name" },
    { header: "Father Name (As per Passport)", key: "father_name" },
    { header: "Emergency Contact With Mobile & Email Id", key: "emergency_contact" },
    { header: "Parent/Guardian Consent Given", key: "consent_parent_guardian" } ] },
  { name: "Contact Information", columns: [...ID_COLS,
    { header: "Account Email", key: "account_email" },
    { header: "Email Id", key: "email_id" },
    { header: "Mobile Number", key: "phone" },
    { header: "Address (As per Passport)", key: "address_as_per_passport" },
    { header: "Current Country", key: "current_country" },
    { header: "Current City", key: "current_city" },
    { header: "Current Address", key: "current_address" },
    { header: "Emergency Contact With Mobile & Email Id", key: "emergency_contact" } ] },
  { name: "Other Profile Information", columns: [...ID_COLS,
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
    { header: "Notes for Counsellor", key: "notes_from_student" } ] },
];

const DATA_KEYS = [
  "preferred_level_of_study","first_name","middle_name","last_name","mother_name","father_name",
  "gender","citizenship","passport_number","passport_issue_date","passport_expiry_date",
  "passport_issued_by","date_of_birth","country_of_birth","place_of_birth","address_as_per_passport",
  "phone","email_id","emergency_contact",
  "edu1_level","edu1_program_name","edu1_institution","edu1_qualification","edu1_issue_date",
  "edu1_expected","edu1_programme_length","edu1_status","edu1_medium","edu1_gpa","edu1_gpa_max",
  "edu2_level","edu2_program_name","edu2_institution","edu2_qualification","edu2_issue_date",
  "edu2_expected","edu2_programme_length","edu2_status","edu2_medium","edu2_gpa","edu2_gpa_max",
  "native_language","foreign_language","english_proficiency_status","language_proficiency_level",
  "total_period_studies","applied_abroad_before",
];

function studentCode(userId: string): string {
  return "N92-" + userId.replace(/-/g, "").slice(0, 8).toUpperCase();
}

const OPTIONAL_KEYS = new Set(["middle_name", "emergency_contact", "language_proficiency_level"]);
function completionPercent(p: any, email: string | null): number {
  // Mirrors formCompletion in lib/profileForm.ts: the percent is
  // based on the REQUIRED questions only (46 of the 49 — Q1 email,
  // 44 required data fields, Q49 consent). The three optional
  // questions never hold a student below 100%.
  let filled = email && email.trim() ? 1 : 0;
  let total = 1; // Q1
  for (const k of DATA_KEYS) {
    if (OPTIONAL_KEYS.has(k)) continue;
    total += 1;
    const v = p[k];
    if (v !== null && v !== undefined && String(v).trim() !== "") filled += 1;
  }
  total += 1; // Q49
  if (p.consent_data_privacy && p.consent_accuracy) filled += 1;
  return total ? Math.round((filled / total) * 100) : 0;
}

function rowFor(tab: typeof TABS[number], p: any, email: string | null): string[] {
  return tab.columns.map((c) => {
    switch (c.key) {
      case "student_code": return studentCode(p.user_id);
      case "account_email": return email ?? "";
      case "completion_percent": return String(completionPercent(p, email));
      case "submitted_date": return p.form_submitted_at ?? "";
      case "updated_date": return p.updated_at ?? "";
      default: {
        const v = p[c.key];
        if (v === null || v === undefined) return "";
        if (typeof v === "boolean") return v ? "Yes" : "No";
        return String(v);
      }
    }
  });
}

/* ---------------- Supabase helpers (service role) ------------------- */
async function sb(path: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_ROLE,
      Authorization: `Bearer ${SERVICE_ROLE}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  return res.status === 204 ? null : res.json().catch(() => null);
}

async function writeStatus(userId: string, patch: Record<string, unknown>): Promise<void> {
  await sb(`student_profiles?user_id=eq.${encodeURIComponent(userId)}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(patch),
  }).catch((e) => {
    // Best-effort only — but never silent: if the status write itself
    // fails, the Edge Function logs are the only place it can surface.
    console.error(`[sheet-sync] Could not write sync status back to Supabase: ${e instanceof Error ? e.message : String(e)}`);
  });
}

/* ---------------- Google service-account auth ----------------------- */
let cachedToken: { token: string; exp: number } | null = null;

function b64url(data: ArrayBuffer | string): string {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function googleToken(): Promise<string> {
  if (cachedToken && cachedToken.exp > Date.now() + 60_000) return cachedToken.token;
  let sa: any;
  try {
    sa = JSON.parse(SA_JSON);
  } catch {
    // Never log the secret itself — only that it failed to parse.
    console.error("[sheet-sync] Google auth failed: the GOOGLE_SERVICE_ACCOUNT_JSON secret is not valid JSON.");
    throw new Error("Google auth failed: the service-account secret is not valid JSON.");
  }
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/spreadsheets",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const pem = (sa.private_key as string).replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key,
    new TextEncoder().encode(`${header}.${claim}`));
  const jwt = `${header}.${claim}.${b64url(sig)}`;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });
  if (!res.ok) {
    const errText = await res.text();
    // Status + Google's error body are safe to log (no token material
    // is ever present in an error response). The signed JWT assertion
    // and any returned access token are NEVER logged.
    console.error(`[sheet-sync] Google OAuth token request failed: HTTP ${res.status} — ${errText.slice(0, 300)}`);
    throw new Error(`Google token ${res.status}: ${errText}`);
  }
  const data = await res.json();
  cachedToken = { token: data.access_token, exp: Date.now() + (data.expires_in ?? 3600) * 1000 };
  return cachedToken.token;
}

/* ---------------- Sheets API (with small retry) --------------------- */
async function sheets(path: string, init: RequestInit = {}): Promise<any> {
  const token = await googleToken();
  let lastErr: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
    });
    if (res.ok) return res.json().catch(() => ({}));
    const text = await res.text();
    // Log the failing call (method + range path only — request BODIES
    // contain student data and are never logged) with Google's status
    // and error body, once per attempt, before any retry.
    console.error(`[sheet-sync] Sheets API ${init.method ?? "GET"} ${path.split("?")[0]} failed (attempt ${attempt + 1}/3): HTTP ${res.status} — ${text.slice(0, 300)}`);
    lastErr = new Error(`Sheets ${res.status}: ${text.slice(0, 300)}`);
    if (res.status !== 429 && res.status < 500) break;
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
  }
  throw lastErr ?? new Error("Sheets request failed");
}

function colLetter(n: number): string {
  let s = "";
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

async function ensureTabs(): Promise<Map<string, number>> {
  const meta = await sheets("");
  const existing = new Map<string, number>();
  for (const sh of meta.sheets ?? []) existing.set(sh.properties.title, sh.properties.sheetId);
  const toAdd = TABS.filter((t) => !existing.has(t.name));
  if (toAdd.length) {
    await sheets(":batchUpdate", {
      method: "POST",
      body: JSON.stringify({ requests: toAdd.map((t) => ({ addSheet: { properties: { title: t.name } } })) }),
    });
    const meta2 = await sheets("");
    for (const sh of meta2.sheets ?? []) existing.set(sh.properties.title, sh.properties.sheetId);
  }
  // Header row + freeze + filter + readable widths for every tab.
  for (const tab of TABS) {
    const sheetId = existing.get(tab.name)!;
    const lastCol = colLetter(tab.columns.length);
    await sheets(`/values/${encodeURIComponent(tab.name)}!A1:${lastCol}1?valueInputOption=RAW`, {
      method: "PUT",
      body: JSON.stringify({ values: [tab.columns.map((c) => c.header)] }),
    });
    const requests: any[] = [
      { updateSheetProperties: { properties: { sheetId, gridProperties: { frozenRowCount: 1 } }, fields: "gridProperties.frozenRowCount" } },
      { setBasicFilter: { filter: { range: { sheetId, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: tab.columns.length } } } },
      { repeatCell: { range: { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: tab.columns.length },
        cell: { userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.06, green: 0.25, blue: 0.21 } } },
        fields: "userEnteredFormat(textFormat,backgroundColor)" } },
      ...tab.columns.map((_, i) => ({
        updateDimensionProperties: {
          range: { sheetId, dimension: "COLUMNS", startIndex: i, endIndex: i + 1 },
          properties: { pixelSize: i === 1 ? 290 : i < 3 ? 150 : 185 },
          fields: "pixelSize",
        },
      })),
    ];
    await sheets(":batchUpdate", { method: "POST", body: JSON.stringify({ requests }) });
  }
  return existing;
}

async function upsertTab(tab: typeof TABS[number], p: any, email: string | null): Promise<number> {
  const lastCol = colLetter(tab.columns.length);
  const ids = await sheets(`/values/${encodeURIComponent(tab.name)}!B2:B`);
  const rows: string[][] = ids.values ?? [];
  const idx = rows.findIndex((r) => (r[0] ?? "") === p.user_id);
  const values = [rowFor(tab, p, email)];
  if (idx >= 0) {
    const rowNum = idx + 2;
    await sheets(`/values/${encodeURIComponent(tab.name)}!A${rowNum}:${lastCol}${rowNum}?valueInputOption=RAW`, {
      method: "PUT", body: JSON.stringify({ values }),
    });
    return rowNum;
  }
  const appended = await sheets(`/values/${encodeURIComponent(tab.name)}!A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
    method: "POST", body: JSON.stringify({ values }),
  });
  const m = /!A(\d+):/.exec(appended.updates?.updatedRange ?? "");
  return m ? parseInt(m[1], 10) : rows.length + 2;
}

/* ---------------- Main handler -------------------------------------- */
async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  if (!SHEET_ID || !SA_JSON) {
    return json({ ok: false, error: "Sheet sync is not configured yet (missing Google secrets)." }, 503);
  }

  // 1) Verify the caller.
  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  if (!token) return json({ ok: false, error: "Missing Authorization header." }, 401);
  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SERVICE_ROLE, Authorization: `Bearer ${token}` },
  });
  if (!userRes.ok) return json({ ok: false, error: "Invalid or expired session." }, 401);
  const caller = await userRes.json();

  const body = await req.json().catch(() => ({} as any));
  let targetId: string = caller.id;
  if (body.user_id && body.user_id !== caller.id) {
    const acc = await sb(`profiles?id=eq.${encodeURIComponent(caller.id)}&select=role`);
    if (!acc?.[0] || acc[0].role !== "owner") {
      return json({ ok: false, error: "Only the owner can sync another student's row." }, 403);
    }
    targetId = body.user_id;
  }

  // 2) Load the profile + account email (service role — read-only here).
  const profiles = await sb(`student_profiles?user_id=eq.${encodeURIComponent(targetId)}&select=*`);
  if (!profiles?.[0]) return json({ ok: false, error: "Profile row not found." }, 404);
  const profile = profiles[0];
  const accounts = await sb(`profiles?id=eq.${encodeURIComponent(targetId)}&select=email`);
  const email: string | null = accounts?.[0]?.email ?? null;

  // 3) Sync — Supabase already holds the truth; a failure here only
  //    marks the status so it can be retried.
  try {
    await ensureTabs();
    let allStudentsRow = 0;
    for (const tab of TABS) {
      const row = await upsertTab(tab, profile, email);
      if (tab.name === "All Students") allStudentsRow = row;
    }
    await writeStatus(targetId, {
      sheet_sync_status: "synced",
      sheet_synced_at: new Date().toISOString(),
      sheet_sync_error: null,
      sheet_row_number: allStudentsRow || null,
    });
    return json({ ok: true, status: "synced", row: allStudentsRow });
  } catch (e) {
    const err = e instanceof Error ? e : new Error(String(e));
    // The 502 response alone tells the Dashboard nothing — the full
    // message + stack go to the Edge Function logs. Only the error
    // text is logged: no credentials, tokens or profile data.
    console.error(`[sheet-sync] Sync failed: ${err.message}`);
    if (err.stack) console.error(err.stack);
    const msg = err.message.slice(0, 500);
    await writeStatus(targetId, { sheet_sync_status: "failed", sheet_sync_error: msg });
    return json({ ok: false, status: "failed", error: msg }, 502);
  }
}

Deno.serve(async (req: Request) => {
  try {
    return await handle(req);
  } catch (e) {
    // Last-resort guard: failures BEFORE the sync try/catch (session
    // verification, profile load) must also reach the logs instead of
    // surfacing as an unexplained platform 500.
    const err = e instanceof Error ? e : new Error(String(e));
    console.error(`[sheet-sync] Unhandled error: ${err.message}`);
    if (err.stack) console.error(err.stack);
    return json({ ok: false, error: "Internal error in sheet-sync." }, 500);
  }
});
