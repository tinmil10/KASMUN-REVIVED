import "server-only";

/* Server-only secrets. Read through these helpers rather than process.env so a
   missing value fails loudly at the point of use with a message that says what
   to set, instead of surfacing as a confusing 401 from Supabase. */

/* Thrown when the deployment is missing a value, as opposed to the code being
   wrong. The two need different answers — one is a settings page, the other is
   a bug — so they are different types and the UI says which. */
export class ConfigError extends Error {
  constructor(public readonly varName: string) {
    super(`${varName} is not set`);
    this.name = "ConfigError";
  }
}

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new ConfigError(name);
  return v;
}

/* Every variable the app needs at runtime, and whether it is present. Values
   are never read here — only presence — so this is safe to report. */
export const REQUIRED_VARS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SESSION_SECRET",
] as const;

export const OPTIONAL_VARS = [
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  /* The sheet export. Without these the panel shows the three steps to set
     them up, and the copy and csv buttons work regardless. */
  "GOOGLE_SERVICE_ACCOUNT_EMAIL",
  "GOOGLE_PRIVATE_KEY",
  "GOOGLE_SHEET_ID",
] as const;

export function envPresence(): { missing: string[]; present: string[]; optionalMissing: string[] } {
  const present = REQUIRED_VARS.filter((n) => Boolean(process.env[n]));
  return {
    present,
    missing: REQUIRED_VARS.filter((n) => !process.env[n]),
    optionalMissing: OPTIONAL_VARS.filter((n) => !process.env[n]),
  };
}

export const serviceRoleKey = () => need("SUPABASE_SERVICE_ROLE_KEY");

/* True once the database is actually reachable. Read-only pages fall back to
   their defaults when it is not, so the site builds and renders before anyone
   has pasted a key in — a missing key must not turn the front page into a
   stack trace. Anything that writes still calls serviceRoleKey() and fails. */
export const hasDb = () =>
  Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL);
export const sessionSecret = () => need("SESSION_SECRET");
export const supabaseUrl = () => need("NEXT_PUBLIC_SUPABASE_URL");
