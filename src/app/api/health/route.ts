import { NextResponse } from "next/server";
import { envPresence } from "@/lib/env.server";
import { db } from "@/lib/supabase/server";

/* Says what is wrong with a deployment without anyone reading a log.
   It reports the NAMES of missing variables and whether the database answers.
   It never reads or returns a value, so there is nothing here worth stealing —
   only the shape of the configuration, which the 500 already implied. */

type Check = { ok: boolean; detail: string };

export async function GET() {
  const env = envPresence();
  const checks: Record<string, Check> = {};

  checks.environment = env.missing.length
    ? { ok: false, detail: `not set in this deployment: ${env.missing.join(", ")}` }
    : { ok: true, detail: `all ${env.present.length} required variables are set` };

  if (env.optionalMissing.length) {
    checks.optional = {
      ok: true,
      detail: `not set (features degrade, nothing breaks): ${env.optionalMissing.join(", ")}`,
    };
  }

  if (env.missing.length === 0) {
    for (const [name, probe] of [
      ["database", async () => {
        const { error, count } = await db().from("settings").select("key", { count: "exact", head: true });
        if (error) throw new Error(error.message);
        return `settings table answered, ${count ?? 0} rows`;
      }],
      ["board", async () => {
        const { data, error } = await db().from("eb_members").select("email, active, password_hash").eq("active", true);
        if (error) throw new Error(error.message);
        const rows = data ?? [];
        const unclaimed = rows.filter((r) => !r.password_hash).length;
        if (rows.length === 0) throw new Error("no active board member — nobody can sign in");
        return `${rows.length} active, ${unclaimed} yet to choose a password`;
      }],
      ["committees", async () => {
        /* Active rows only. The table keeps committees the board has switched
           off so nobody already allocated loses their reference, and counting
           those would report a longer list than the form actually offers — a
           health check that disagrees with the page is worse than none. */
        const { error, count } = await db()
          .from("committees")
          .select("id", { count: "exact", head: true })
          .eq("active", true);
        if (error) throw new Error(error.message);
        const n = count ?? 0;
        if (n === 0) throw new Error("no committees are active — the delegate form has nothing to offer");
        return `${n} committees on the delegate form`;
      }],
      ["scoring", async () => {
        const { probeScoring } = await import("@/lib/ai");
        return await probeScoring();
      }],
      ["sessions", async () => {
        const { signToken, readToken } = await import("@/lib/crypto");
        const t = signToken({ probe: true }, 30);
        if (!readToken<{ probe: boolean }>(t)?.probe) throw new Error("a token did not verify against itself");
        return "signing and verifying correctly";
      }],
    ] as const) {
      try {
        checks[name] = { ok: true, detail: await probe() };
      } catch (e) {
        checks[name] = { ok: false, detail: e instanceof Error ? e.message : String(e) };
      }
    }
  }

  /* Scoring is the one check that is allowed to fail without the deployment
     being broken: without it delegates simply wait for the board, which is a
     working state the app is designed around. It is reported either way so
     nobody has to guess, but it does not turn the page red. */
  const ok = Object.entries(checks).every(([name, c]) => name === "scoring" || c.ok);
  return NextResponse.json(
    {
      ok,
      checks,
      hint: !ok
        ? "fix whatever reads ok:false, then reload this page"
        : checks.scoring?.ok === false
          ? "the site works; delegate auto-acceptance is off until the scoring provider answers"
          : undefined,
    },
    { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } },
  );
}
