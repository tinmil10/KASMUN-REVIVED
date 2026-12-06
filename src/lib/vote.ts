import "server-only";
import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/supabase/server";
import { hasDb } from "@/lib/env.server";
import { lookupHash } from "@/lib/crypto";
import { raw, settingsTag } from "@/lib/settings";
import type { VoteOption, VoteResult, VoteSettings, WindowState } from "@/lib/types";

export const VOTE_TAG = "vote";

const DEFAULTS: VoteSettings = {
  enabled: false, opensAt: null, closesAt: null, maxPicks: 3,
  results: "live", question: "Which committees should come back?", promoted: false,
};

export async function voteSettings(): Promise<VoteSettings> {
  const v = await raw("vote");
  const merged = { ...DEFAULTS, ...(v as Partial<VoteSettings>) };
  // A stored value the board could not have meant should not break the ballot.
  merged.maxPicks = Math.max(1, Math.min(12, Math.round(Number(merged.maxPicks) || 1)));
  if (!["live", "after", "never"].includes(merged.results)) merged.results = "live";
  return merged;
}

/** Open, closed, or not yet — the same four states the application forms use. */
export function voteState(v: VoteSettings, now = Date.now()): WindowState {
  if (!v.enabled) return "closed";
  const open = v.opensAt ? Date.parse(v.opensAt) : null;
  const close = v.closesAt ? Date.parse(v.closesAt) : null;
  if (open && now < open) return "soon";
  if (close && now > close) return "closed";
  if (close && close - now < 48 * 60 * 60 * 1000) return "closing";
  return "open";
}

/* Not cached, deliberately. The ballot is small, the pages that read it are
   already dynamic, and a cache here can only be invalidated from inside the
   app — so a committee added straight in the database would appear to be
   missing for up to an hour, which is indistinguishable from a bug. */
export async function voteOptions(): Promise<VoteOption[]> {
  if (!hasDb()) return [];
  const { data } = await db()
    .from("vote_options")
    .select("id, acronym, name, blurb, icon, sort, active")
    .eq("active", true)
    .order("sort", { ascending: true })
    .order("acronym", { ascending: true });
  return (data ?? []) as VoteOption[];
}

/* Tallies are deliberately NOT cached: a live count that lags is worse than
   one extra query, and the page showing it is already dynamic. */
export async function voteResults(): Promise<VoteResult[]> {
  if (!hasDb()) return [];
  const { data, error } = await db().rpc("vote_results");
  if (error) return [];
  return ((data ?? []) as VoteResult[]).map((r) => ({ ...r, votes: Number(r.votes) }));
}

export async function ballotCount(): Promise<number> {
  if (!hasDb()) return 0;
  const { count } = await db().from("ballots").select("id", { count: "exact", head: true });
  return count ?? 0;
}

export function bumpVote() {
  revalidateTag(VOTE_TAG, "max");
  revalidateTag(settingsTag("vote"), "max");
}

/* ------------------------------------------------------------- the voter --
   No account: a random id in an http-only cookie identifies the browser, and
   only a keyed digest of it is stored. The database therefore holds no value
   that can be replayed as a voter, and one browser votes once.

   This is honest about what it is — a device check, not an identity check.
   Someone determined can clear a cookie. The board sees the ballot count and
   can flag or clear the round, which is the same trade the comeback vote made. */

const VOTER_COOKIE = "kas_voter";
const VOTER_TTL = 365 * 24 * 60 * 60;

/** Reads the voter id without creating one — safe during a render. */
export async function currentVoterHash(): Promise<string | null> {
  const id = (await cookies()).get(VOTER_COOKIE)?.value;
  return id ? lookupHash(`voter:${id}`) : null;
}

/** Reads or mints the voter id. Only valid where a cookie can be set. */
export async function ensureVoterHash(): Promise<string> {
  const jar = await cookies();
  let id = jar.get(VOTER_COOKIE)?.value;
  if (!id) {
    id = randomBytes(18).toString("base64url");
    jar.set(VOTER_COOKIE, id, {
      httpOnly: true, sameSite: "lax", path: "/",
      secure: process.env.NODE_ENV === "production", maxAge: VOTER_TTL,
    });
  }
  return lookupHash(`voter:${id}`);
}

/** What this browser already picked, or null if it has not voted. */
export async function myPicks(): Promise<string[] | null> {
  if (!hasDb()) return null;
  const hash = await currentVoterHash();
  if (!hash) return null;
  const { data: ballot } = await db().from("ballots").select("id").eq("voter_hash", hash).maybeSingle();
  if (!ballot) return null;
  const { data } = await db().from("ballot_picks").select("option_id").eq("ballot_id", ballot.id);
  return (data ?? []).map((r) => r.option_id as string);
}
