import { redirect } from "next/navigation";
import { canSite } from "@/lib/access";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { db } from "@/lib/supabase/server";
import { hasDb } from "@/lib/env.server";
import { getEbSession } from "@/lib/session";

type Entry = {
  id: number; at: string; actor: string; action: string;
  subject_type: string | null; subject_id: string | null; detail: Record<string, unknown>;
};

export default async function Log() {
  const me = await getEbSession();
  if (!me || !canSite(me.tier)) redirect("/eb/queue");

  let rows: Entry[] = [];
  if (hasDb()) {
    const { data } = await db()
      .from("audit_log")
      .select("id, at, actor, action, subject_type, subject_id, detail")
      .order("at", { ascending: false })
      .limit(300);
    rows = (data ?? []) as Entry[];
  }

  return (
    <>
      <CutHeadline lines={["LOG"]} size="clamp(40px, 7vw, 64px)" />
      <p className="t-system mt-5 text-sm text-white/55">
        every decision, who made it, and when. the scoring model writes here as <span className="text-gold">ai</span>.
      </p>

      <ul className="mt-8 flex flex-col">
        {rows.map((r) => (
          <li key={r.id} className="grid gap-2 border-b border-lilac/10 py-3 sm:grid-cols-[150px_120px_1fr]">
            <span className="t-system text-xs text-white/40">
              {new Date(r.at).toLocaleString()}
            </span>
            <span className={`t-label text-[10px] ${r.actor === "ai" ? "text-gold" : "text-lilac"}`}>
              {r.actor}
            </span>
            <span className="t-system t-keepcase text-sm text-white/80">
              {r.action}
              {Object.keys(r.detail ?? {}).length > 0 && (
                <span className="ml-2 font-mono text-xs text-white/40">{JSON.stringify(r.detail)}</span>
              )}
            </span>
          </li>
        ))}
      </ul>

      {rows.length === 0 && <p className="panel mt-6 p-5 t-system text-sm text-white/60">nothing logged yet.</p>}
    </>
  );
}
