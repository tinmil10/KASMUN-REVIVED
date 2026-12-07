import "server-only";
import { createSign } from "node:crypto";
import { exportSheets, sheetValues } from "@/lib/exports";
import type { Role } from "@/lib/forms";

/* Pushing the applications into a Google Sheet.
 *
 * No SDK and no OAuth dance: a service account signs its own JWT, trades it
 * for an access token, and writes. Nobody has to be signed in, which matters
 * because this runs from a button in the panel and from nowhere else.
 *
 * Three values turn it on, all of them in Vercel's settings and none of them
 * in the repository:
 *
 *   GOOGLE_SERVICE_ACCOUNT_EMAIL   …@….iam.gserviceaccount.com
 *   GOOGLE_PRIVATE_KEY             the key from the service account's json
 *   GOOGLE_SHEET_ID                the long id in the sheet's own url
 *
 * The sheet itself has to be shared with that service account address as an
 * editor — it is an account like any other, and Google will not let it write
 * to a document nobody gave it. Until all three are set the button is not
 * shown and the panel says what is missing instead. */

const SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API = "https://sheets.googleapis.com/v4/spreadsheets";

export function sheetsConfig() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? "";
  // Vercel stores the key as one line with literal \n in it, which is not a
  // pem. Turning those back into real newlines is the whole fix, and getting
  // it wrong looks like an unhelpful "invalid key" from Google.
  const key = (process.env.GOOGLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n");
  const sheetId = process.env.GOOGLE_SHEET_ID ?? "";
  return { email, key, sheetId, ready: Boolean(email && key && sheetId) };
}

export function sheetUrl(sheetId: string) {
  return `https://docs.google.com/spreadsheets/d/${sheetId}/edit`;
}

const b64url = (s: string | Buffer) =>
  Buffer.from(s).toString("base64").replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");

async function accessToken(email: string, key: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const unsigned =
    `${b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.` +
    b64url(JSON.stringify({ iss: email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 }));

  const sig = createSign("RSA-SHA256").update(unsigned).sign(key);
  const assertion = `${unsigned}.${b64url(sig)}`;

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  const body = (await res.json().catch(() => ({}))) as { access_token?: string; error_description?: string; error?: string };
  if (!res.ok || !body.access_token) {
    throw new Error(body.error_description || body.error || `google refused the sign-in (${res.status})`);
  }
  return body.access_token;
}

async function call(token: string, path: string, init?: RequestInit) {
  const res = await fetch(`${API}/${path}`, {
    ...init,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    const why = body.error?.message || `${res.status}`;
    // The one failure worth naming, because it is the one step people forget.
    if (res.status === 403 || res.status === 404) {
      throw new Error(`${why} — check the sheet is shared with the service account as an editor`);
    }
    throw new Error(why);
  }
  return res.json();
}

export type PushResult = { tabs: { title: string; rows: number }[]; url: string };

/** Replaces one tab per role with the applications as they stand right now.
    Only the roles passed in: a department pressing this writes its own tab and
    leaves the others as they were, rather than publishing the whole board's
    applicants into a sheet on its behalf. */
export async function pushToSheet(roles: readonly Role[]): Promise<PushResult> {
  const cfg = sheetsConfig();
  if (!cfg.ready) throw new Error("google sheets is not connected yet");
  if (!roles.length) throw new Error("there is nothing you can export");

  const token = await accessToken(cfg.email, cfg.key);
  const sheets = await exportSheets(roles);

  const meta = (await call(token, cfg.sheetId)) as {
    sheets?: { properties?: { title?: string; sheetId?: number } }[];
  };
  const existing = new Set((meta.sheets ?? []).map((s) => s.properties?.title ?? ""));

  // Add any tab that is not there yet, in one request rather than six.
  const missing = sheets.filter((s) => !existing.has(s.title));
  if (missing.length) {
    await call(token, `${cfg.sheetId}:batchUpdate`, {
      method: "POST",
      body: JSON.stringify({
        requests: missing.map((s) => ({ addSheet: { properties: { title: s.title } } })),
      }),
    });
  }

  /* Clear before writing. Without this, a run that returns fewer rows than the
     last one leaves the tail of the previous export sitting underneath it,
     which reads as applications that no longer exist. */
  await call(token, `${cfg.sheetId}/values:batchClear`, {
    method: "POST",
    body: JSON.stringify({ ranges: sheets.map((s) => `${s.title}!A1:ZZ50000`) }),
  });

  const data = sheets
    .map((s) => ({ range: `${s.title}!A1`, values: sheetValues(s) }))
    .filter((d) => d.values.length > 0);

  if (data.length) {
    await call(token, `${cfg.sheetId}/values:batchUpdate`, {
      method: "POST",
      body: JSON.stringify({ valueInputOption: "RAW", data }),
    });
  }

  return {
    tabs: sheets.map((s) => ({ title: s.title, rows: s.rows.length })),
    url: sheetUrl(cfg.sheetId),
  };
}
