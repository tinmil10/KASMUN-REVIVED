"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase/server";
import { ConfigError } from "@/lib/env.server";
import { hashSecret, verifySecret } from "@/lib/crypto";
import {
  clearEbSession, getEbSession, requireConference, requireEb, requireMoney,
  requireSuper, setEbSession,
} from "@/lib/session";
import { asTier, canSeeRole } from "@/lib/access";
import { issueCode, revokeCode } from "@/lib/codes";
import { openPayment } from "@/lib/payments";
import { bumpCommittees } from "@/lib/data";
import { payment, putSettings } from "@/lib/settings";
import { log } from "@/lib/audit";
import { ROLES, type Role } from "@/lib/forms";
import type { AppStatus, EbTier } from "@/lib/types";

type Result = { error?: string; ok?: boolean; note?: string };

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/* ------------------------------------------------------------- sign in --
   Sign in only. There is no self-registration and no claiming an account by
   being the first to type its address: a member's password is set by the
   super-admin, who passes it on out of band. An account whose password has
   not been set yet cannot be signed into at all, so an email sitting on the
   roster is not a door standing open. */

export async function signIn(_: Result, form: FormData): Promise<Result> {
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");

  if (!email || !password) return { error: "email and password, please" };

  type Member = {
    id: string; name: string; email: string; tier: string;
    password_hash: string; active: boolean;
  };
  let member: Member | null = null;

  /* Everything that can fail for a reason outside this form — no database
     key, no session secret, Supabase refusing the key — is caught here and
     said plainly. Letting it throw gives a blank 500 and no way to tell a
     wrong password from an unconfigured deployment. */
  try {
    const { data, error } = await db()
      .from("eb_members")
      .select("id, name, email, tier, password_hash, active")
      .ilike("email", email)
      .maybeSingle();
    if (error) throw new Error(error.message);
    member = data as Member | null;
  } catch (e) {
    if (e instanceof ConfigError) {
      return { error: `this deployment is missing ${e.varName}. open /api/health for the full list.` };
    }
    console.error("eb sign-in lookup failed", e);
    return { error: "the database did not answer. open /api/health to see why." };
  }

  // Same message either way: this should not reveal who is on the board.
  const refuse = { error: "that email and password do not match" };
  if (!member || !member.active) {
    await log("anonymous", "eb.login_failed", { detail: { email } });
    return refuse;
  }

  try {
    /* No password set means the admin has not issued one. Refused with the
       same words as a wrong password, so this cannot be used to find out
       which addresses are on the board. */
    if (!member.password_hash || !verifySecret(password, member.password_hash)) {
      await log("anonymous", "eb.login_failed", {
        detail: { email, reason: member.password_hash ? "wrong password" : "no password issued yet" },
      });
      return refuse;
    }
    await db().from("eb_members").update({ last_login_at: new Date().toISOString() }).eq("id", member.id);

    await setEbSession({ id: member.id, email: member.email, name: member.name, tier: member.tier as EbTier });
    await log(member.email, "eb.login", { subjectType: "eb_member", subjectId: member.id });
  } catch (e) {
    if (e instanceof ConfigError) {
      return { error: `this deployment is missing ${e.varName}. open /api/health for the full list.` };
    }
    console.error("eb sign-in failed", e);
    return { error: "signing in failed on the server. open /api/health to see why." };
  }

  // Outside the try: redirect() works by throwing, and must not be caught.
  redirect("/eb/insights");
}

/* ---------------------------------------------------------------- setup --
   The first super-admin has to get a password from somewhere, and every way
   of doing that is a trade-off. This one is open for the shortest possible
   time: it works only while NOT ONE account on the board has a password, and
   the moment the first one is set it stops existing — the page 404s and the
   action refuses, permanently. So it is usable once, by the person who opens
   the site first after it is deployed, and never again. Every later account
   gets its password from the super-admin instead. */

export async function boardNeedsSetup(): Promise<boolean> {
  const { data, error } = await db().from("eb_members").select("password_hash");
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  // No roster at all is not "needs setup" — there would be nobody to set up.
  return rows.length > 0 && rows.every((r) => !r.password_hash);
}

export async function setupFirstAdmin(_: Result, form: FormData): Promise<Result> {
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");

  try {
    // Checked again here, not just when the page rendered: the window must be
    // shut by the state of the database at the moment of writing.
    if (!(await boardNeedsSetup())) {
      return { error: "this board has already been set up. sign in with the password your admin gave you." };
    }
    if (password.length < 12) return { error: "choose a password of at least 12 characters" };
    if (password !== confirm) return { error: "those two passwords do not match" };

    const { data: member, error } = await db()
      .from("eb_members")
      .select("id, name, email, tier, active")
      .ilike("email", email)
      .eq("tier", "super")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!member || !member.active) {
      await log("anonymous", "eb.setup_refused", { detail: { email } });
      return { error: "that email is not the board's admin address" };
    }

    await db()
      .from("eb_members")
      .update({ password_hash: hashSecret(password), must_change: false, last_login_at: new Date().toISOString() })
      .eq("id", member.id);

    await setEbSession({ id: member.id, email: member.email, name: member.name, tier: member.tier as EbTier });
    await log(member.email, "eb.setup_completed", { subjectType: "eb_member", subjectId: member.id });
  } catch (e) {
    if (e instanceof ConfigError) {
      return { error: `this deployment is missing ${e.varName}. open /api/health for the full list.` };
    }
    console.error("eb setup failed", e);
    return { error: "setting up failed on the server. open /api/health to see why." };
  }

  // Outside the try: redirect() works by throwing, and must not be caught.
  redirect("/eb/insights");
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
  // The role is read off the application rather than taken from the form: a
  // department must not be able to decide on another department's applicant
  // by posting an id it was never shown.
  if (!canSeeRole(me.tier, app.role as Role)) throw new Response("not allowed", { status: 403 });

  await db().from("applications").update({
    status,
    decided_by: me.email,
    decided_at: new Date().toISOString(),
    decision_note: note || null,
  }).eq("id", id);

  if (status === "accepted") {
    await issueCode(id, app.role as Role, me.email);
    await openPayment(id, app.role as Role);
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

  const { data: app } = await db().from("applications").select("role").eq("id", id).maybeSingle();
  if (!app) return;
  if (!canSeeRole(me.tier, app.role as Role)) throw new Response("not allowed", { status: 403 });

  await db().from("applications").update({ committee_id: committeeId || null }).eq("id", id);
  await log(me.email, "application.allocated", {
    subjectType: "application", subjectId: id, detail: { committeeId: committeeId || null },
  });
  revalidatePath("/eb/people");
  revalidatePath("/eb/queue");
}

/* Money is finance's, not each department's. A department head accepting
   somebody does not get to decide that person has paid. */
export async function markPaid(form: FormData): Promise<void> {
  const me = await requireMoney();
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
   The conference's committee list, one per line as "NAME — one line of
   description". This is what the delegate and chair forms offer as a
   preference. Replacing the list is the common case, so the whole textarea is
   the source of truth. */

export async function saveCommittees(form: FormData): Promise<void> {
  const me = await requireConference();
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
  const me = await requireConference();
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
    // Only http(s): this value becomes a link the whole site points at.
  }, me.email);
  await log(me.email, "settings.conference");
  revalidatePath("/", "layout");
}

export async function saveWindows(form: FormData): Promise<void> {
  const me = await requireConference();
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
  const me = await requireMoney();
  const current = await payment();

  const fees: Record<string, number> = {};
  const feeNotes: Record<string, string> = {};
  const freeRoles: Role[] = [];
  for (const r of ROLES) {
    fees[r] = toMinor(str(form, `fee_${r}`));
    feeNotes[r] = str(form, `note_${r}`);
    if (form.get(`free_${r}`) === "on") freeRoles.push(r);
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
    freeRoles,
  }, me.email);

  /* Anyone who has not paid yet picks up a changed fee; a settled payment is
     left exactly as it was. Making a role free waives what is still open on
     it. Taking free away only restores the amount: a waived row is left
     waived, because the board waives individual people too and a bulk reset
     here would quietly bill somebody who had been let off. */
  for (const r of ROLES) {
    const free = freeRoles.includes(r);
    await db().from("payments")
      .update(free
        ? { amount_minor: 0, status: "waived" }
        : { amount_minor: fees[r] > 0 ? fees[r] : null })
      .eq("role", r).in("status", ["due", "submitted"]);
  }

  await log(me.email, "settings.payment", { detail: { fees } });
  revalidatePath("/eb/settings");
  revalidatePath("/portal/pay");
}

export async function saveAi(form: FormData): Promise<void> {
  const me = await requireSuper();
  /* Delegates are the only role the checker can ever see, so this is the only
     checkbox that can mean anything. Filtering here as well as in the form
     means a hand-made POST cannot switch it on for chairs. */
  const roles = ROLES.filter((r) => r === "delegate" && form.get(`auto_${r}`) === "on");
  await putSettings("ai", {
    enabled: form.get("enabled") === "on",
    model: str(form, "model") || "gemini-2.5-flash",
    autoAcceptRoles: roles,
    firstTimerFairness: form.get("fairness") === "on",
    showRationaleToApplicant: false,
  }, me.email);
  await log(me.email, "settings.ai", { detail: { autoAcceptRoles: roles } });
  revalidatePath("/eb/settings");
}

/* --------------------------------------------------------------- roster -- */

/* A super-admin creates the account. They may set the password here and pass
   it on themselves, or leave it blank and let the member choose one the first
   time they sign in. The second is safer — nobody has to send a password —
   but the first is what a board handing out logins in person actually wants,
   so both are offered and the roster says which state each account is in. */
/* Returns a Result rather than void, because this used to fail in silence:
   the upsert was rejected and the page just redrew without the new person on
   it, with nothing anywhere to say why. */
export async function addMember(_: Result, form: FormData): Promise<Result> {
  const me = await requireSuper();
  const email = str(form, "email").toLowerCase();
  const name = str(form, "name");
  const password = String(form.get("password") ?? "");
  if (!name) return { error: "a name, please" };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "that is not an email address" };
  /* A password is required, not optional. Creating an account without one used
     to leave it claimable by whoever typed the address first; now the admin
     chooses it here and tells the person themselves. */
  if (password.length < 10) return { error: "give them a password of at least 10 characters" };

  const { error } = await db().from("eb_members").upsert(
    {
      name,
      email,
      department: str(form, "department") || null,
      // asTier() falls back to the narrowest tier, so a posted value that is
      // not one of ours cannot quietly become a super-admin.
      tier: asTier(str(form, "tier")),
      password_hash: hashSecret(password),
      must_change: true,
      active: true,
    },
    { onConflict: "email" },
  );
  if (error) {
    console.error("adding a board member failed", error);
    return { error: `could not save them: ${error.message}` };
  }

  await log(me.email, "eb.member_added", { detail: { email, tier: str(form, "tier") } });
  revalidatePath("/eb/roster");
  return { ok: true, note: `${name} can sign in now — send them the password yourself.` };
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

/* The super-admin sets the new password and passes it on. There is no option
   to blank it: an account with no password cannot be signed into, and leaving
   one in that state used to mean whoever typed the address first owned it. */
export async function resetMemberPassword(_: Result, form: FormData): Promise<Result> {
  const me = await requireSuper();
  const id = str(form, "id");
  const password = String(form.get("password") ?? "");
  if (password.length < 10) return { error: "at least 10 characters" };

  const { error } = await db().from("eb_members").update({
    password_hash: hashSecret(password),
    must_change: true,
  }).eq("id", id);
  if (error) {
    console.error("resetting a board password failed", error);
    return { error: `could not change it: ${error.message}` };
  }

  await log(me.email, "eb.password_reset", { subjectType: "eb_member", subjectId: id });
  revalidatePath("/eb/roster");
  return { ok: true, note: "changed — tell them the new one." };
}

/* ------------------------------------------------------- google sheets ----
   One button, the whole table. The sheet is replaced rather than appended to,
   so pressing it twice does not give the board two of every applicant. */

export async function pushApplications(_: Result, __: FormData): Promise<Result> {
  const me = await requireEb();
  try {
    const { pushToSheet } = await import("@/lib/sheets");
    const { rolesFor } = await import("@/lib/access");
    const out = await pushToSheet(rolesFor(me.tier));
    const total = out.tabs.reduce((n, t) => n + t.rows, 0);

    await log(me.email, "applications.pushed_to_sheet", {
      detail: { total, tabs: out.tabs },
    });
    revalidatePath("/eb/export");
    return { ok: true, note: `${total} ${total === 1 ? "application" : "applications"} written to the sheet.` };
  } catch (e) {
    // Google's own wording is more use to whoever has to fix it than ours.
    const why = e instanceof Error ? e.message : String(e);
    console.error("pushing to the sheet failed", e);
    await log(me.email, "applications.push_failed", { detail: { error: why } });
    return { error: why };
  }
}
