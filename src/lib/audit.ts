import "server-only";
import { db } from "@/lib/supabase/server";

/* Every decision that changes someone's standing gets a line here: who did it,
   to whom, and what changed. The AI writes to the same log under the actor
   "ai", so an auto-acceptance is as traceable as a human one. */

export type Actor = string; // an EB email, "ai", "applicant:XX", "system"

export async function log(
  actor: Actor,
  action: string,
  opts: { subjectType?: string; subjectId?: string; detail?: Record<string, unknown>; ip?: string } = {},
) {
  // Never let an audit write break the action it is recording.
  try {
    await db().from("audit_log").insert({
      actor,
      action,
      subject_type: opts.subjectType ?? null,
      subject_id: opts.subjectId ?? null,
      detail: opts.detail ?? {},
      ip: opts.ip ?? null,
    });
  } catch (e) {
    console.error("audit write failed", { actor, action, error: e });
  }
}

export function clientIp(req: Request): string | undefined {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd ? fwd.split(",")[0]!.trim() : undefined;
}
