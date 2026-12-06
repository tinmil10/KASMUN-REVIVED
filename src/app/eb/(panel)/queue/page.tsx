import { CutHeadline } from "@/components/brand/CutHeadline";
import { Tag } from "@/components/brand/Tag";
import { db } from "@/lib/supabase/server";
import { hasDb } from "@/lib/env.server";
import { ROLES, ROLE_INFO, questionsOf, type Role } from "@/lib/forms";
import { decide } from "@/app/eb/actions";
import { ai } from "@/lib/settings";

type Row = {
  id: string; role: Role; status: string; full_name: string; email: string; school: string | null;
  created_at: string; answers: Record<string, string | string[]>;
  ai_score: number | null; ai_rationale: string | null; ai_verdict: string | null;
  ai_breakdown: Record<string, number> | null;
};

export default async function Queue({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role: filter } = await searchParams;
  const cfg = await ai();

  let rows: Row[] = [];
  if (hasDb()) {
    let q = db()
      .from("applications")
      .select("id, role, status, full_name, email, school, created_at, answers, ai_score, ai_rationale, ai_verdict, ai_breakdown")
      .in("status", ["submitted", "under_review"])
      .order("ai_score", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: true })
      .limit(200);
    if (filter && ROLES.includes(filter as Role)) q = q.eq("role", filter);
    const { data } = await q;
    rows = (data ?? []) as Row[];
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <CutHeadline lines={["QUEUE"]} size="clamp(44px, 8vw, 72px)" />
        <p className="t-system text-sm text-white/55">
          {rows.length} waiting
          {cfg.enabled ? ` · auto-accept at ${cfg.threshold}` : " · scoring off"}
        </p>
      </div>

      <nav className="mt-6 flex flex-wrap gap-2">
        <FilterChip label="all" href="/eb/queue" on={!filter} />
        {ROLES.map((r) => (
          <FilterChip key={r} label={ROLE_INFO[r].label} href={`/eb/queue?role=${r}`} on={filter === r} />
        ))}
      </nav>

      {!hasDb() && (
        <p className="panel mt-8 p-5 t-system text-sm text-pink">
          the database key is not set, so nothing can be loaded.
        </p>
      )}

      {hasDb() && rows.length === 0 && (
        <p className="panel mt-8 p-5 t-system text-sm text-white/60">nothing waiting. good.</p>
      )}

      <ul className="mt-8 flex flex-col gap-4">
        {rows.map((r) => (
          <li key={r.id} className="panel p-5">
            <details>
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3">
                <span className="flex flex-wrap items-center gap-3">
                  <span className="t-system t-keepcase text-base">{r.full_name}</span>
                  <span className="t-label text-[10px] text-lilac">{ROLE_INFO[r.role].label}</span>
                  {r.school && <span className="t-system t-keepcase text-xs text-white/45">{r.school}</span>}
                </span>
                <span className="flex items-center gap-3">
                  {r.status === "under_review" && <Tag tone="gold">review</Tag>}
                  {typeof r.ai_score === "number" && <Score n={r.ai_score} pass={cfg.threshold} />}
                </span>
              </summary>

              <div className="mt-5 flex flex-col gap-5 border-t border-lilac/15 pt-5">
                {r.ai_rationale && (
                  <div>
                    <h3 className="t-label text-[11px] text-gold">scoring note</h3>
                    <p className="t-system mt-1 text-sm text-white/75">{r.ai_rationale}</p>
                    {r.ai_breakdown && (
                      <ul className="mt-2 flex flex-wrap gap-3">
                        {Object.entries(r.ai_breakdown).map(([k, v]) => (
                          <li key={k} className="t-system text-xs text-white/45">
                            {k}: <span className="text-white/80">{v}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="t-system mt-2 text-xs text-white/35">
                      board-only. the applicant never sees this.
                    </p>
                  </div>
                )}

                <div>
                  <h3 className="t-label text-[11px] text-lilac">answers</h3>
                  <dl className="mt-2 flex flex-col gap-3">
                    {questionsOf(r.role)
                      .filter((q) => q.type !== "file")
                      .map((q) => {
                        const v = r.answers?.[q.id];
                        const a = Array.isArray(v) ? v.join(", ") : String(v ?? "");
                        if (!a.trim()) return null;
                        return (
                          <div key={q.id}>
                            <dt className="t-system text-xs text-white/40">{q.q}</dt>
                            <dd className="t-system t-keepcase mt-0.5 whitespace-pre-wrap text-sm text-white/85">{a}</dd>
                          </div>
                        );
                      })}
                  </dl>
                  <p className="t-system mt-3 text-xs text-white/35">
                    {r.email} · applied {new Date(r.created_at).toLocaleDateString()}
                  </p>
                </div>

                <form action={decide} className="flex flex-wrap items-end gap-3 border-t border-lilac/15 pt-4">
                  <input type="hidden" name="id" value={r.id} />
                  <label className="flex min-w-[220px] flex-1 flex-col gap-1">
                    <span className="t-label text-[10px] text-white/45">note (kept on the record)</span>
                    <input name="note" className="field t-keepcase" />
                  </label>
                  <button name="status" value="accepted" className="btn btn-gold">accept</button>
                  <button name="status" value="waitlisted" className="btn btn-ghost">waitlist</button>
                  <button name="status" value="rejected" className="btn btn-ghost">reject</button>
                </form>
                <p className="t-system text-xs text-white/35">
                  accepting issues a reference code and opens their payment.
                </p>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}

function FilterChip({ label, href, on }: { label: string; href: string; on: boolean }) {
  return (
    <a href={href} className={`t-label rounded-full border px-4 py-2 text-[11px] ${on ? "border-gold bg-gold text-midnight" : "border-lilac/40 text-white/80"}`}>
      {label}
    </a>
  );
}

function Score({ n, pass }: { n: number; pass: number }) {
  return (
    <span className={`t-display ${n >= pass ? "text-green" : "text-white/70"}`} style={{ fontSize: 28 }}>
      {n}
    </span>
  );
}
