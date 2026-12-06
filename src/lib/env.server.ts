import "server-only";

/* Server-only secrets. Read through these helpers rather than process.env so a
   missing value fails loudly at the point of use with a message that says what
   to set, instead of surfacing as a confusing 401 from Supabase. */

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set — add it to .env.local (see .env.example)`);
  return v;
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

/* Optional: without a key the AI step is skipped and applications simply wait
   for the board, which is a working state, not an error. */
export const anthropicKey = () => process.env.ANTHROPIC_API_KEY ?? "";
export const aiModel = () => process.env.AI_MODEL || "claude-opus-5";
export const hasAI = () => Boolean(process.env.ANTHROPIC_API_KEY);
