import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { db } from "@/lib/supabase/server";
import { hasDb } from "@/lib/env.server";
import type { Committee } from "@/lib/types";

export const COMMITTEES_TAG = "committees";

/* The conference's committees. The delegate and chair forms read this for
   their preference question, and the board edits the list from the panel, so
   adding or renaming a committee is a data change, not a deploy. */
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
