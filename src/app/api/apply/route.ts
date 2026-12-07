import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/supabase/server";
import { MAX_COMMITTEE_PICKS, ROLES, questionsOf, type Role } from "@/lib/forms";
import { ai, capacity, isAcceptingApplications, windows } from "@/lib/settings";
import { judgeApplication } from "@/lib/ai";
import { issueCode } from "@/lib/codes";
import { openPayment } from "@/lib/payments";
import { setPortalSession } from "@/lib/session";
import { clientIp, log } from "@/lib/audit";
import { ConfigError } from "@/lib/env.server";

const FileRef = z.object({
  qid: z.string().max(64),
  path: z.string().max(500),
  name: z.string().max(300),
  type: z.string().max(200).default(""),
  size: z.number().int().nonnegative().default(0),
});

const Body = z.object({
  role: z.enum(ROLES),
  answers: z.record(z.string().max(64), z.union([z.string().max(8000), z.array(z.string().max(200)).max(40)])),
  files: z.array(FileRef).max(40).default([]),
});

export async function POST(req: Request) {
  try {
    return await handle(req);
  } catch (e) {
    // A half-configured deployment is not the applicant's fault and must not
    // look like a crash. Anything else is logged and reported honestly.
    if (e instanceof ConfigError) {
      console.error("application refused: missing", e.varName);
      return NextResponse.json(
        { error: "this site is not finished being set up, so applications cannot be saved yet. please try again later." },
        { status: 503 },
      );
    }
    console.error("application failed", e);
    return NextResponse.json(
      { error: "something went wrong saving your application. nothing was lost — please try again." },
      { status: 500 },
    );
  }
}

async function handle(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const role = body.role as Role;
  const ip = clientIp(req);

  const [win, caps] = await Promise.all([windows(), capacity()]);
  if (!isAcceptingApplications(win[role])) {
    return NextResponse.json({ error: "applications for this role are closed" }, { status: 403 });
  }

  // Keep only answers this form actually asks for: a crafted request must not
  // be able to stuff arbitrary keys into the stored record.
  const known = new Set(questionsOf(role).map((q) => q.id));
  const answers: Record<string, string | string[]> = {};
  for (const [k, v] of Object.entries(body.answers)) if (known.has(k)) answers[k] = v;

  const files = body.files.filter((f) => known.has(f.qid) && f.path.startsWith(`${role}/`));

  const str = (k: string) => (typeof answers[k] === "string" ? (answers[k] as string).trim() : "");
  const fullName = str("name");
  const email = str("email").toLowerCase();
  if (!fullName || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: "a name and a valid email are required" }, { status: 400 });
  }

  /* The agreement is a condition of applying, not a field the form happens to
     show, so it is checked here as well as in the browser. A request that
     skips it is refused rather than stored with a missing tick. */
  for (const q of questionsOf(role)) {
    if (q.type === "checkbox" && q.req && answers[q.id] !== "yes") {
      return NextResponse.json(
        { error: "you have to agree to the terms and conditions to apply" },
        { status: 400 },
      );
    }
  }

  /* Committee preferences: only slugs that are actually on offer, and never
     more than the form allows. The picker enforces the same limit, so this is
     here for a request that did not come from it. */
  const prefQ = questionsOf(role).find((q) => q.type === "committees");
  let prefs: string[] = [];
  if (prefQ) {
    const asked = Array.isArray(answers[prefQ.id]) ? (answers[prefQ.id] as string[]) : [];
    const { data: live } = await db().from("committees").select("slug").eq("active", true);
    const allowed = new Set((live ?? []).map((c) => c.slug as string));
    prefs = [...new Set(asked)].filter((s) => allowed.has(s)).slice(0, prefQ.max ?? MAX_COMMITTEE_PICKS);
    answers[prefQ.id] = prefs;
  }

  // Re-applying while the window is open updates the same row rather than
  // creating a second one. A decision that has already been made is not
  // reopened by someone submitting again.
  const { data: existing } = await db()
    .from("applications")
    .select("id, status")
    .eq("role", role)
    .ilike("email", email)
    .maybeSingle();

  if (existing && existing.status !== "submitted" && existing.status !== "under_review") {
    return NextResponse.json(
      { error: "you already have a decision on this role — sign in with your reference code" },
      { status: 409 },
    );
  }

  const row = {
    role,
    status: "submitted" as const,
    full_name: fullName,
    email,
    phone: str("phone") || null,
    school: str("school") || str("brand") || null,
    answers,
    files,
    committee_prefs: prefs,
    locale: role === "booth" ? "en-ar" : "en",
  };

  const { data: saved, error } = existing
    ? await db().from("applications").update(row).eq("id", existing.id).select("id").single()
    : await db().from("applications").insert(row).select("id").single();

  if (error || !saved) {
    console.error("application save failed", error);
    return NextResponse.json({ error: "could not save your application" }, { status: 500 });
  }

  await log(`applicant:${email}`, existing ? "application.updated" : "application.submitted", {
    subjectType: "application", subjectId: saved.id, detail: { role }, ip,
  });

  /* ---------------------------------------------------------------- AI ---
     Only roles the board has opted in auto-accept, and only upward: anything
     the checker does not accept outright moves into the review queue, it never
     rejects. If the checker fails for any reason the application simply waits
     — an outage must not cost somebody their place. */
  const aiCfg = await ai();
  let accepted = false;
  let code: string | null = null;

  /* Delegates only. Chairs, admins, volunteers, media and booths are a
     judgement about a person's role in running the conference, not something a
     model should answer, so they are never checked — they are recorded and
     wait for the board. This is enforced here rather than left to a setting,
     so a stray checkbox cannot start judging someone it should not. */
  const CHECKED_ROLES: Role[] = ["delegate"];

  if (!CHECKED_ROLES.includes(role)) {
    await log("system", "application.queued", {
      subjectType: "application", subjectId: saved.id,
      detail: { role, reason: "this role is reviewed by the board, never checked by the model" },
    });
  } else if (aiCfg.enabled && aiCfg.autoAcceptRoles.includes(role)) {
    try {
      const judged = await judgeApplication(role, answers, aiCfg);
      if (judged) {
        const seatsLeft = await roomFor(role, caps[role]);
        const take = judged.verdict === "accept" && seatsLeft;

        await db().from("applications").update({
          ai_verdict: judged.verdict,
          ai_rationale: judged.rationale,
          ai_model: judged.model,
          ai_at: new Date().toISOString(),
          status: take ? "accepted" : "under_review",
          ...(take ? { decided_by: "ai", decided_at: new Date().toISOString() } : {}),
        }).eq("id", saved.id);

        await log("ai", take ? "application.accepted" : "application.flagged", {
          subjectType: "application", subjectId: saved.id,
          detail: { role, verdict: judged.verdict, rationale: judged.rationale,
                    flags: judged.flags, seatsLeft },
        });

        if (take) {
          accepted = true;
          code = (await issueCode(saved.id, role, "ai")).code;
          await openPayment(saved.id, role);
          await setPortalSession({ applicationId: saved.id, role, hint: code.slice(-2) });
        }
      }
    } catch (e) {
      console.error("checking failed", e);
      await db().from("applications").update({ status: "under_review" }).eq("id", saved.id);
      await log("system", "application.check_failed", {
        subjectType: "application", subjectId: saved.id,
        detail: { role, error: e instanceof Error ? e.message : String(e) },
      });
    }
  }

  return NextResponse.json({ ok: true, accepted, code, id: saved.id });
}

/** false once a role's cap is full, so the AI cannot oversell the room. */
async function roomFor(role: Role, cap: number | null): Promise<boolean> {
  if (cap == null) return true;
  const { count } = await db()
    .from("applications")
    .select("id", { count: "exact", head: true })
    .eq("role", role)
    .eq("status", "accepted");
  return (count ?? 0) < cap;
}
