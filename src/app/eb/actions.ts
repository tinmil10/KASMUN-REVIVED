"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase/server";
import { hashSecret, verifySecret } from "@/lib/crypto";
import { clearEbSession, getEbSession, requireEb, requireSuper, setEbSession } from "@/lib/session";
import { issueCode, revokeCode } from "@/lib/codes";
import { bumpCommittees } from "@/lib/data";
import { payment, putSettings } from "@/lib/settings";
import { log } from "@/lib/audit";
import { ROLES, type Role } from "@/lib/forms";
import type { AppStatus, EbTier } from "@/lib/types";

type Result = { error?: string; ok?: boolean; note?: string };

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/* ------------------------------------------------------------- sign in --
   A member with an empty password_hash has never signed in. Rather than mail
   out a temporary password, their first sign-in sets one. The email must
   already be on the roster, so this is not self-registration. */

export async function signIn(_: Result, form: FormData): Promise<Result> {
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");

  if (!email || !password) return { error: "email and password, please" };

  const { data: member } = await db()
    .from("eb_members")
    .select("id, name, email, tier, password_hash, active")
    .ilike("email", email)
    .maybeSingle();

  // Same message either way: this should not reveal who is on the board.
  const refuse = { error: "that email and password do not match" };
  if (!member || !member.active) {
    await log("anonymous", "eb.login_failed", { detail: { email } });
    return refuse;
  }

  if (!member.password_hash) {
    if (password.length < 10) return { error: "first time here — choose a password of at least 10 characters", note: "claim" };
    if (password !== confirm) return { error: "those two passwords do not match", note: "claim" };
    await db()
      .from("eb_members")
      .update({ password_hash: hashSecret(password), must_change: false, last_login_at: new Date().toISOString() })
      .eq("id", member.id);
    await log(member.email, "eb.password_set", { subjectType: "eb_member", subjectId: member.id });
  } else {
    if (!verifySecret(password, member.password_hash)) {
      await log("anonymous", "eb.login_failed", { detail: { email } });
      return refuse;
    }
    await db().from("eb_members").update({ last_login_at: new Date().toISOString() }).eq("id", member.id);
  }

  await setEbSession({ id: member.id, email: member.email, name: member.name, tier: member.tier as EbTier });
  await log(member.email, "eb.login", { subjectType: "eb_member", subjectId: member.id });
  redirect("/eb/queue");
}

/** Does this email still need to choose a password? Drives the extra field. */
export async function needsClaim(email: string): Promise<boolean> {
  if (!email.trim()) return false;
  const { data } = await db().from("eb_members").select("password_hash").ilike("email", email.trim()).maybeSingle();
  return Boolean(data) && !data!.password_hash;
}

export async function signOut() {
  const s = await getEbSession();
  if (s) await log(s.email, "eb.logout");
  await clearEbSession();
  redirect("/eb");
}

/* ------------------------------------------------------------ decisions -- */

export async function decide(form: FormData): Promise<void> {
  const me = await requireEb();
  const id = str(form, "id");
  const status = str(form, "status") as AppStatus;
  const note = str(form, "note");

  if (!["accepted", "rejected", "waitlisted", "under_review"].includes(status)) return;

  const { data: app } = await db().from("applications").select("id, role, status").eq("id", id).maybeSingle();
  if (!app) return;

  await db().from("applications").update({
    status,
    decided_by: me.email,
    decided_at: new Date().toISOString(),
    decision_note: note || null,
  }).eq("id", id);

  if (status === "accepted") {
    await issueCode(id, app.role as Role, me.email);
    const pay = await payment();
    const amount = pay.fees?.[app.role as Role] ?? 0;
    await db().from("payments").upsert(
      {
        application_id: id,
        role: app.role,
        amount_minor: amount,
        currency: pay.currency || "SAR",
        status: amount > 0 ? "due" : "waived",
      },
      { onConflict: "application_id" },
    );
  } else {
    // A revoked code stops working the moment the decision is reversed.
    await revokeCode(id);
  }

  await log(me.email, `application.${status}`, {
    subjectType: "application", subjectId: id, detail: { from: app.status, note },
  });
  revalidatePath("/eb/queue");
  revalidatePath("/eb/people");
}

export async function allocate(form: FormData): Promise<void> {
  const me = await requireEb();
  const id = str(form, "id");
  const committeeId = str(form, "committeeId");
  await db().from("applications").update({ committee_id: committeeId || null }).eq("id", id);
  await log(me.email, "application.allocated", {
    subjectType: "application", subjectId: id, detail: { committeeId: committeeId || null },
  });
  revalidatePath("/eb/people");
  revalidatePath("/eb/queue");
}

export async function markPaid(form: FormData): Promise<void> {
  const me = await requireEb();
  const id = str(form, "id");
  const status = str(form, "status");
  if (!["due", "submitted", "paid", "waived", "refunded"].includes(status)) return;
  await db().from("payments").update({
    status,
    marked_paid_by: status === "paid" ? me.email : null,
    marked_paid_at: status === "paid" ? new Date().toISOString() : null,
  }).eq("application_id", id);
  await log(me.email, "payment.status", { subjectType: "application", subjectId: id, detail: { status } });
  revalidatePath("/eb/people");
}

/* ----------------------------------------------------------- committees --
   The board pastes the winners of the comeback vote in here, one per line as
   "NAME — one line of description". Replacing the list is the common case, so
   the whole textarea is the source of truth. */

export async function saveCommittees(form: FormData): Promise<void> {
  const me = await requireEb();
  const text = String(form.get("committees") ?? "");

  const rows = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line, i) => {
      const [namePart, ...rest] = line.split(/\s+[—–-]\s+/);
      const name = (namePart ?? "").trim();
      return {
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || `committee-${i + 1}`,
        name,
        blurb: rest.join(" — ").trim(),
        sort: i,
        active: true,
      };
    })
    .filter((r) => r.name);

  const slugs = rows.map((r) => r.slug);

  // Upsert what is listed, hide what is not. Nothing is deleted: an
  // application already pointing at a committee keeps a valid reference.
  if (rows.length) await db().from("committees").upsert(rows, { onConflict: "slug" });
  if (slugs.length) await db().from("committees").update({ active: false }).not("slug", "in", `(${slugs.join(",")})`);
  else await db().from("committees").update({ active: false }).neq("slug", "");

  bumpCommittees();
  await log(me.email, "committees.saved", { detail: { count: rows.length } });
  revalidatePath("/eb/committees");
}

/* ------------------------------------------------------------- settings -- */

export async function saveConference(form: FormData): Promise<void> {
  const me = await requireEb();
  await putSettings("conference", {
    name: str(form, "name") || "KASMUN REVIVED",
    short: str(form, "short") || "KASMUN",
    tagline: str(form, "tagline"),
    edition: str(form, "edition"),
    dates: str(form, "dates"),
    venue: str(form, "venue"),
    city: str(form, "city"),
    contactEmail: str(form, "contactEmail"),
    instagram: str(form, "instagram"),
  }, me.email);
  await log(me.email, "settings.conference");
  revalidatePath("/", "layout");
}

export async function saveWindows(form: FormData): Promise<void> {
  const me = await requireEb();
  const value: Record<string, unknown> = {};
  for (const r of ROLES) {
    value[r] = {
      enabled: form.get(`${r}_enabled`) === "on",
      open: str(form, `${r}_open`) || null,
      close: str(form, `${r}_close`) || null,
    };
  }
  await putSettings("windows", value, me.email);
  await log(me.email, "settings.windows");
  revalidatePath("/", "layout");
}

/** Amounts are typed in whole currency and stored in minor units. */
function toMinor(v: string): number {
  const n = Number(v.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export async function savePayment(form: FormData): Promise<void> {
  const me = await requireSuper();
  const current = await payment();

  const fees: Record<string, number> = {};
  const feeNotes: Record<string, string> = {};
  for (const r of ROLES) {
    fees[r] = toMinor(str(form, `fee_${r}`));
    feeNotes[r] = str(form, `note_${r}`);
  }

  await putSettings("payment", {
    ...current,
    currency: str(form, "currency") || "SAR",
    bank: str(form, "bank"),
    holder: str(form, "holder"),
    account: str(form, "account"),
    iban: str(form, "iban").replace(/\s+/g, " "),
    swift: str(form, "swift"),
    reference: str(form, "reference"),
    instructions: str(form, "instructions"),
    accounts: {
      delegate: {
        bank: str(form, "d_bank"), holder: str(form, "d_holder"), account: str(form, "d_account"),
        iban: str(form, "d_iban").replace(/\s+/g, " "), swift: str(form, "d_swift"),
      },
    },
    fees,
    feeNotes,
  }, me.email);

  // Anyone who has not paid yet picks up a changed fee; a settled payment is
  // left exactly as it was.
  for (const r of ROLES) {
    await db().from("payments").update({ amount_minor: fees[r] }).eq("role", r).in("status", ["due", "submitted"]);
  }

  await log(me.email, "settings.payment", { detail: { fees } });
  revalidatePath("/eb/settings");
  revalidatePath("/portal/pay");
}

export async function saveAi(form: FormData): Promise<void> {
  const me = await requireSuper();
  const roles = ROLES.filter((r) => form.get(`auto_${r}`) === "on");
  const threshold = Math.max(0, Math.min(100, Number(str(form, "threshold")) || 80));
  await putSettings("ai", {
    enabled: form.get("enabled") === "on",
    model: str(form, "model") || "gemini-2.5-flash",
    threshold,
    autoAcceptRoles: roles,
    firstTimerFairness: form.get("fairness") === "on",
    weights: {
      motivation: Number(str(form, "w_motivation")) || 25,
      committeeReasoning: Number(str(form, "w_committee")) || 20,
      situational: Number(str(form, "w_situational")) || 25,
      skills: Number(str(form, "w_skills")) || 20,
      experience: Number(str(form, "w_experience")) || 10,
    },
    showRationaleToApplicant: false,
  }, me.email);
  await log(me.email, "settings.ai", { detail: { threshold, autoAcceptRoles: roles } });
  revalidatePath("/eb/settings");
}

/* --------------------------------------------------------------- roster -- */

export async function addMember(form: FormData): Promise<void> {
  const me = await requireSuper();
  const email = str(form, "email").toLowerCase();
  const name = str(form, "name");
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return;

  await db().from("eb_members").upsert(
    {
      name,
      email,
      department: str(form, "department") || null,
      tier: str(form, "tier") === "super" ? "super" : "secretariat",
      password_hash: "",     // they choose it at first sign-in
      must_change: true,
      active: true,
    },
    { onConflict: "email" },
  );
  await log(me.email, "eb.member_added", { detail: { email, tier: str(form, "tier") } });
  revalidatePath("/eb/roster");
}

export async function setMemberActive(form: FormData): Promise<void> {
  const me = await requireSuper();
  const id = str(form, "id");
  const active = str(form, "active") === "true";
  const { error } = await db().from("eb_members").update({ active }).eq("id", id);
  // The database refuses to strand the board without a super-admin.
  if (error) return;
  await log(me.email, active ? "eb.member_enabled" : "eb.member_disabled", { subjectType: "eb_member", subjectId: id });
  revalidatePath("/eb/roster");
}

export async function resetMemberPassword(form: FormData): Promise<void> {
  const me = await requireSuper();
  const id = str(form, "id");
  await db().from("eb_members").update({ password_hash: "", must_change: true }).eq("id", id);
  await log(me.email, "eb.password_reset", { subjectType: "eb_member", subjectId: id });
  revalidatePath("/eb/roster");
}
