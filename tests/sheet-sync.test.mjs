/**
 * Behavioural tests for supabase/functions/sheet-sync/index.ts — the
 * REAL Edge Function source, transpiled on the fly and run against
 * scripted Supabase + Google Sheets fakes. Covers the three cases the
 * owner asked for:
 *   (1) successful sync  — one new row per tab, status written back
 *       as "synced" with the row number;
 *   (2) updating the same student again — the SAME row is updated in
 *       every tab, no duplicate row is ever appended;
 *   (3) failed sync (Google Sheets 403) — status written back as
 *       "failed" with the error, HTTP 502 returned, profile data in
 *       Supabase untouched by the function.
 * Plus: an unauthenticated call is rejected with 401.
 *
 * The service-account key used here is a throwaway RSA key generated
 * inside the test — no real credential is involved.
 */
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const require = createRequire(new URL("../package.json", import.meta.url));
const ts = require("typescript");

const SB = "https://sb.test";
const STUDENT_ID = "11111111-2222-3333-4444-555555555555";
const TAB_NAMES = [
  "All Students", "Personal Information", "Academic Information",
  "Family Information", "Contact Information", "Other Profile Information",
];

/* ------------------------- fake state ------------------------------ */
const sheetRows = new Map(TAB_NAMES.map((t) => [t, []])); // data rows only
let appends = 0;
let rowUpdates = 0;
let statusWrites = [];
let sheetsFailWith = 0; // 0 = healthy; otherwise the HTTP status to return

let profile = {
  user_id: STUDENT_ID,
  first_name: "Test",
  last_name: "Student",
  preferred_level_of_study: "Master's Degree",
  citizenship: "India",
  phone: "+91 9000000000",
  email_id: "student@test.local",
  current_city: "Venice",
  consent_data_privacy: true,
  consent_accuracy: true,
  consent_parent_guardian: false,
  form_submitted_at: "2026-12-05T10:00:00.000Z",
  updated_at: "2026-12-05T10:00:00.000Z",
};

const jsonRes = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function sheetsRouter(url, opts) {
  const u = new URL(url);
  const method = (opts.method ?? "GET").toUpperCase();
  const rest = decodeURIComponent(u.pathname.replace("/v4/spreadsheets/TEST_SHEET_ID", ""));
  if (sheetsFailWith) return jsonRes({ error: { message: "fake sheets failure" } }, sheetsFailWith);
  if (rest === "" && method === "GET") {
    return jsonRes({ sheets: TAB_NAMES.map((t, i) => ({ properties: { title: t, sheetId: i } })) });
  }
  if (rest === ":batchUpdate") return jsonRes({});
  if (rest.startsWith("/values/")) {
    const range = rest.slice("/values/".length); // e.g. "All Students!A2:R2"
    const tab = range.slice(0, range.indexOf("!"));
    const body = opts.body ? JSON.parse(opts.body) : {};
    if (method === "GET") {
      // Column B (Supabase User ID) read used by the upsert lookup.
      return jsonRes({ values: (sheetRows.get(tab) ?? []).map((r) => [r[1] ?? ""]) });
    }
    if (method === "PUT") {
      const m = /!A(\d+):/.exec(range);
      const rowNum = m ? parseInt(m[1], 10) : 0;
      if (rowNum >= 2) {
        rowUpdates += 1;
        sheetRows.get(tab)[rowNum - 2] = body.values[0];
      }
      return jsonRes({});
    }
    if (method === "POST" && range.endsWith("!A1:append")) {
      appends += 1;
      const rows = sheetRows.get(tab);
      rows.push(body.values[0]);
      return jsonRes({ updates: { updatedRange: `'${tab}'!A${rows.length + 1}:Z${rows.length + 1}` } });
    }
  }
  return jsonRes({ error: "unrouted sheets path " + rest }, 500);
}

globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (u === "https://oauth2.googleapis.com/token") {
    return jsonRes({ access_token: "fake-google-token", expires_in: 3600 });
  }
  if (u.startsWith("https://sheets.googleapis.com/")) return sheetsRouter(u, opts);
  if (u === `${SB}/auth/v1/user`) {
    return opts.headers?.Authorization === "Bearer good-token"
      ? jsonRes({ id: STUDENT_ID, email: "student@test.local" })
      : jsonRes({ message: "unauthorized" }, 401);
  }
  if (u.startsWith(`${SB}/rest/v1/student_profiles`)) {
    if (opts.method === "PATCH") {
      statusWrites.push(JSON.parse(opts.body));
      return jsonRes([], 200);
    }
    return jsonRes([profile]);
  }
  if (u.startsWith(`${SB}/rest/v1/profiles`)) {
    return jsonRes([{ email: "student@test.local", role: "student" }]);
  }
  throw new Error("unrouted fetch: " + u);
};

/* ------------------------- module under test ----------------------- */
let handler;
before(async () => {
  const pair = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true, ["sign", "verify"],
  );
  const pkcs8 = Buffer.from(await crypto.subtle.exportKey("pkcs8", pair.privateKey)).toString("base64");
  const pem = "-----BEGIN PRIVATE KEY-----\n" + (pkcs8.match(/.{1,64}/g) ?? []).join("\n") + "\n-----END PRIVATE KEY-----\n";
  const env = {
    SUPABASE_URL: SB,
    SUPABASE_SERVICE_ROLE_KEY: "service-role-test",
    GOOGLE_SHEET_ID: "TEST_SHEET_ID",
    GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify({ client_email: "sync@test.iam.gserviceaccount.com", private_key: pem }),
  };
  globalThis.Deno = {
    env: { get: (k) => env[k] },
    serve: (fn) => { handler = fn; },
  };
  const src = readFileSync(new URL("../supabase/functions/sheet-sync/index.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const dir = mkdtempSync(join(tmpdir(), "n92-sheet-sync-"));
  const file = join(dir, "sheet-sync.mjs");
  writeFileSync(file, outputText);
  await import("file://" + file);
  assert.equal(typeof handler, "function", "function must register a Deno.serve handler");
});

const post = (withAuth = true) =>
  handler(new Request(`${SB}/functions/v1/sheet-sync`, {
    method: "POST",
    headers: withAuth ? { Authorization: "Bearer good-token", "Content-Type": "application/json" } : {},
    body: "{}",
  }));

/* ------------------------- the tests ------------------------------- */
test("successful sync: one new row per tab, status written back as synced", async () => {
  const res = await post();
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body, { ok: true, status: "synced", row: 2 });
  assert.equal(appends, 6, "exactly one append per tab");
  for (const tab of TAB_NAMES) {
    const rows = sheetRows.get(tab);
    assert.equal(rows.length, 1, `${tab} must hold exactly one data row`);
    assert.equal(rows[0][1], STUDENT_ID, `${tab} row is keyed by the Supabase User ID`);
  }
  const all = sheetRows.get("All Students")[0];
  assert.ok(all.includes("Test"), "All Students row carries the profile data");
  const last = statusWrites[statusWrites.length - 1];
  assert.equal(last.sheet_sync_status, "synced");
  assert.equal(last.sheet_row_number, 2);
  assert.equal(last.sheet_sync_error, null);
  assert.ok(last.sheet_synced_at, "synced timestamp written");
});

test("update: syncing the same student again updates the same row, never duplicates", async () => {
  profile = { ...profile, first_name: "Updated", current_city: "Padova", updated_at: "2026-12-05T11:00:00.000Z" };
  const appendsBefore = appends;
  const updatesBefore = rowUpdates;
  const res = await post();
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.row, 2, "still row 2");
  assert.equal(appends, appendsBefore, "no new appends on update");
  assert.equal(rowUpdates, updatesBefore + 6, "one in-place update per tab");
  for (const tab of TAB_NAMES) {
    assert.equal(sheetRows.get(tab).length, 1, `${tab} still holds exactly one row — no duplicate`);
  }
  assert.ok(sheetRows.get("All Students")[0].includes("Updated"), "row shows the updated value");
  assert.ok(sheetRows.get("Contact Information")[0].includes("Padova"), "updated city synced");
});

test("failed sync: Sheets 403 marks the profile failed with the error, returns 502", async () => {
  sheetsFailWith = 403;
  try {
    const res = await post();
    assert.equal(res.status, 502);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.status, "failed");
    const last = statusWrites[statusWrites.length - 1];
    assert.equal(last.sheet_sync_status, "failed");
    assert.match(last.sheet_sync_error, /403/);
  } finally {
    sheetsFailWith = 0;
  }
});

test("unauthenticated call is rejected with 401 and writes nothing", async () => {
  const writesBefore = statusWrites.length;
  const res = await post(false);
  assert.equal(res.status, 401);
  assert.equal(statusWrites.length, writesBefore, "no status write for a rejected call");
});
