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
   for the board, which is a working state, not an error.

   Any provider that speaks the OpenAI /chat/completions shape works here, so
   the board can change provider without a code change. The default is Google's
   OpenAI-compatible endpoint, which has a free tier. Others, for reference:
     Groq        https://api.groq.com/openai/v1
     OpenRouter  https://openrouter.ai/api/v1
     DeepSeek    https://api.deepseek.com/v1
     Mistral     https://api.mistral.ai/v1
     OpenAI      https://api.openai.com/v1
   AI_BASE_URL takes the part before /chat/completions, with no trailing slash. */
export const aiKey = () => process.env.AI_API_KEY ?? "";
export const aiBaseUrl = () =>
  (process.env.AI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai")
    .replace(/\/+$/, "");
export const aiModel = () => process.env.AI_MODEL || "gemini-2.5-flash";
export const hasAI = () => Boolean(process.env.AI_API_KEY);
