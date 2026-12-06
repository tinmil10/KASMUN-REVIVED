import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { db } from "@/lib/supabase/server";
import { hasDb } from "@/lib/env.server";
import type { Committee } from "@/lib/types";

export const COMMITTEES_TAG = "committees";

/* Seeded empty: the list is whatever won the comeback vote, and the board
   pastes it in from the panel. Every form that asks for a preference reads
   this, so adding the winners is a data change, not a deploy. */
export async function committees(): Promise<Committee[]> {
  "use cache";
  cacheTag(COMMITTEES_TAG);
  cacheLife({ stale: 120, revalidate: 60, expire: 3600 });
  if (!hasDb()) return [];
  const { data } = await db()
    .from("committees")
    .select("id, slug, name, blurb, seats, sort, active")
    .eq("active", true)
    .order("sort", { ascending: true })
    .order("name", { ascending: true });
  return (data ?? []) as Committee[];
}

export function bumpCommittees() {
  revalidateTag(COMMITTEES_TAG, "max");
}
