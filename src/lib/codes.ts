import "server-only";
import { db } from "@/lib/supabase/server";
import { hashSecret, lookupHash, randomCodeBody, seal, unseal, verifySecret } from "@/lib/crypto";
import { CODE_PREFIX, type Role } from "@/lib/forms";

/* A reference code is a door pass, not a password. It is handed out once an
   application is accepted and gets its holder into their own record: their
   allocation, what they answered, what they owe.

   Three columns carry it:
     code_hash   scrypt, for the actual check
     code_enc    sealed, so the board can resend a code it cannot otherwise see
     code_hint   the last two characters, so support can say "the one ending LT"

   An index on a keyed lookup hash would be faster, but a conference has
   hundreds of codes, not millions, and one scrypt per sign-in attempt is also
   what stops someone grinding through the keyspace. */

export type IssuedCode = { code: string; prefix: string; hint: string };

function format(role: Role, body: string): string {
  return `${CODE_PREFIX[role]}-${body}`;
}

/** Issue a code for an accepted application. Returns the plain code once. */
export async function issueCode(applicationId: string, role: Role, by: string): Promise<IssuedCode> {
  // Collisions are vanishingly unlikely (31^5 per role) but a duplicate would
  // be a person unable to sign in, so take the cheap insurance.
  for (let attempt = 0; attempt < 6; attempt++) {
    const body = randomCodeBody(5);
    const code = format(role, body);
    const { data: clash } = await db()
      .from("access_codes")
      .select("id")
      .eq("code_lookup", lookupHash(code))
      .maybeSingle();
    if (clash) continue;

    const row = {
      application_id: applicationId,
      role,
      code_prefix: CODE_PREFIX[role],
      code_hint: body.slice(-2),
      code_hash: hashSecret(code),
      code_lookup: lookupHash(code),
      code_enc: seal(code),
      issued_by: by,
    };

    // Re-issuing replaces the old code rather than leaving two live.
    const { error } = await db().from("access_codes").upsert(row, { onConflict: "application_id" });
    if (error) throw new Error(`could not issue a code: ${error.message}`);
    return { code, prefix: CODE_PREFIX[role], hint: row.code_hint };
  }
  throw new Error("could not find an unused code after several tries");
}

/** Check a code typed in at sign-in. Returns the application id, or null. */
export async function redeemCode(input: string): Promise<{ applicationId: string; role: Role; hint: string } | null> {
  const code = normalise(input);
  if (!code) return null;

  const { data } = await db()
    .from("access_codes")
    .select("id, application_id, role, code_hash, code_hint, revoked_at, login_count")
    .eq("code_lookup", lookupHash(code))
    .maybeSingle();

  if (!data || data.revoked_at) return null;
  if (!verifySecret(code, data.code_hash)) return null;

  await db()
    .from("access_codes")
    .update({ last_login_at: new Date().toISOString(), login_count: (data.login_count ?? 0) + 1 })
    .eq("id", data.id);

  return { applicationId: data.application_id, role: data.role as Role, hint: data.code_hint };
}

/** The plain code, for the board to resend. Never sent to an applicant. */
export async function revealCode(applicationId: string): Promise<string | null> {
  const { data } = await db()
    .from("access_codes")
    .select("code_enc")
    .eq("application_id", applicationId)
    .maybeSingle();
  return data?.code_enc ? unseal(data.code_enc) : null;
}

export async function revokeCode(applicationId: string) {
  await db()
    .from("access_codes")
    .update({ revoked_at: new Date().toISOString() })
    .eq("application_id", applicationId);
}

/* People will type kas del 7f3k2, kasdel7f3k2, or paste it with a stray
   space from an email. All of those are the same code. */
export function normalise(input: string): string {
  const raw = (input || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (raw.length < 8) return "";
  // KAS + three-letter role + five-character body
  const m = raw.match(/^KAS([A-Z]{3})([A-Z0-9]{5})$/);
  if (!m) return "";
  return `KAS-${m[1]}-${m[2]}`;
}
