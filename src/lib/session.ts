import "server-only";
import { cookies } from "next/headers";
import { readToken, signToken } from "@/lib/crypto";
import { canMoney, canConference, canSeeRole, rolesFor } from "@/lib/access";
import type { Role } from "@/lib/forms";
import type { EbSession, PortalSession } from "@/lib/types";

/* Two separate cookies, deliberately. A board member reviewing applications
   and an applicant checking their own payment are different sessions with
   different lifetimes, and neither should be able to become the other by
   having a token of the wrong kind accepted. The `k` claim is checked. */

const EB_COOKIE = "kas_eb";
const PORTAL_COOKIE = "kas_portal";

const EB_TTL = 8 * 60 * 60;        // a working day at the desk
const PORTAL_TTL = 30 * 24 * 60 * 60; // a month: they come back to pay

const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
};

export async function setEbSession(s: EbSession) {
  const jar = await cookies();
  jar.set(EB_COOKIE, signToken({ k: "eb", ...s }, EB_TTL), { ...base, maxAge: EB_TTL });
}

export async function getEbSession(): Promise<EbSession | null> {
  const jar = await cookies();
  const t = readToken<EbSession & { k: string }>(jar.get(EB_COOKIE)?.value);
  if (!t || t.k !== "eb") return null;
  return { id: t.id, email: t.email, name: t.name, tier: t.tier };
}

export async function clearEbSession() {
  (await cookies()).delete(EB_COOKIE);
}

export async function setPortalSession(s: PortalSession) {
  const jar = await cookies();
  jar.set(PORTAL_COOKIE, signToken({ k: "portal", ...s }, PORTAL_TTL), { ...base, maxAge: PORTAL_TTL });
}

export async function getPortalSession(): Promise<PortalSession | null> {
  const jar = await cookies();
  const t = readToken<PortalSession & { k: string }>(jar.get(PORTAL_COOKIE)?.value);
  if (!t || t.k !== "portal") return null;
  return { applicationId: t.applicationId, role: t.role, hint: t.hint };
}

export async function clearPortalSession() {
  (await cookies()).delete(PORTAL_COOKIE);
}

/** For a route that must not run at all without a board session. */
export async function requireEb(): Promise<EbSession> {
  const s = await getEbSession();
  if (!s) throw new Response("not signed in", { status: 401 });
  return s;
}

export async function requireSuper(): Promise<EbSession> {
  const s = await requireEb();
  if (s.tier !== "super") throw new Response("not allowed", { status: 403 });
  return s;
}

/* The department guards. A hidden button is a courtesy; these are the thing
   that actually stops a department reaching another department's applicants,
   so every action that touches an application goes through one of them. */

/** Signed in, and allowed to act on this application role. */
export async function requireRole(role: Role): Promise<EbSession> {
  const s = await requireEb();
  if (!canSeeRole(s.tier, role)) throw new Response("not allowed", { status: 403 });
  return s;
}

/** Signed in, and allowed to touch fees or mark a payment paid. */
export async function requireMoney(): Promise<EbSession> {
  const s = await requireEb();
  if (!canMoney(s.tier)) throw new Response("not allowed", { status: 403 });
  return s;
}

/** Signed in, and allowed to change the conference itself. */
export async function requireConference(): Promise<EbSession> {
  const s = await requireEb();
  if (!canConference(s.tier)) throw new Response("not allowed", { status: 403 });
  return s;
}

/** The roles the signed-in member may see, or none if nobody is signed in. */
export async function myRoles(): Promise<readonly Role[]> {
  const s = await getEbSession();
  return s ? rolesFor(s.tier) : [];
}
