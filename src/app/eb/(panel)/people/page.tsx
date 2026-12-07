import { CutHeadline } from "@/components/brand/CutHeadline";
import { Tag } from "@/components/brand/Tag";
import { db } from "@/lib/supabase/server";
import { hasDb } from "@/lib/env.server";
import { ROLE_INFO, type Role } from "@/lib/forms";
import { committees } from "@/lib/data";
import { money, payment } from "@/lib/settings";
import { revealCode } from "@/lib/codes";
import { myRoles } from "@/lib/session";
import { canMoney } from "@/lib/access";
import { getEbSession } from "@/lib/session";
import { allocate, markPaid } from "@/app/eb/actions";

type Row = {
  id: string; role: Role; full_name: string; email: string; committee_id: string | null; decided_by: string | null;
};

export default async function People() {
  const [coms, pay, mine, me] = await Promise.all([
    committees(), payment(), myRoles(), getEbSession(),
  ]);
  // Marking a payment is finance's, so the control is not drawn for anyone
  // whose press would be refused by the action anyway. Everyone still sees
  // where a payment stands; they just cannot change it.
  const canPay = me ? canMoney(me.tier) : false;

  let rows: Row[] = [];
  const pays: Record<string, { status: string; amount_minor: number | null; receipt_name: string | null }> = {};
  let codes: Record<string, string | null> = {};

  if (hasDb()) {
    const { data } = await db()
      .from("applications")
      .select("id, role, full_name, email, committee_id, decided_by")
      .eq("status", "accepted")
      .in("role", mine)
      .order("role")
      .order("full_name")
      .limit(500);
    rows = (data ?? []) as Row[];

    const ids = rows.map((r) => r.id);
    if (ids.length) {
      const { data: p } = await db()
        .from("payments")
        .select("application_id, status, amount_minor, receipt_name")
        .in("application_id", ids);
      for (const r of p ?? []) {
        pays[r.application_id] = { status: r.status, amount_minor: r.amount_minor, receipt_name: r.receipt_name };
      }
      // Codes are sealed in the database; unsealing here is what lets the
      // board resend one without ever storing it in the clear.
      codes = Object.fromEntries(await Promise.all(ids.map(async (id) => [id, await revealCode(id)])));
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <CutHeadline lines={["ACCEPTED"]} size="clamp(40px, 7vw, 64px)" />
        <p className="t-system text-sm text-white/55">{rows.length} in</p>
      </div>

      {hasDb() && rows.length === 0 && (
        <p className="panel mt-8 p-5 t-system text-sm text-white/60">nobody accepted yet.</p>
      )}

      <ul className="mt-8 flex flex-col gap-3">
        {rows.map((r) => {
          const p = pays[r.id];
          return (
            <li key={r.id} className="panel flex flex-col gap-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="t-system t-keepcase">{r.full_name}</span>
                  <span className="t-label text-[10px] text-lilac">{ROLE_INFO[r.role].label}</span>
                  {r.decided_by === "ai" && <Tag tone="gold">auto</Tag>}
                </div>
                <code className="t-keepcase select-all font-mono text-sm text-gold">{codes[r.id] ?? "—"}</code>
              </div>

              <p className="t-system t-keepcase text-xs text-white/45">{r.email}</p>

              <div className="flex flex-wrap items-end gap-4 border-t border-lilac/15 pt-4">
                <form action={allocate} className="flex items-end gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <label className="flex flex-col gap-1">
                    <span className="t-label text-[10px] text-white/45">committee</span>
                    <select name="committeeId" defaultValue={r.committee_id ?? ""} className="field t-keepcase min-w-[200px]">
                      <option value="">unallocated</option>
                      {coms.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </label>
                  <button className="btn btn-ghost">save</button>
                </form>

                {p && !canPay && (
                  <div className="flex flex-col gap-1">
                    <span className="t-label text-[10px] text-white/45">
                      payment · {money(p.amount_minor, pay.currency)}
                      {p.receipt_name ? " · receipt in" : ""}
                    </span>
                    <span className="t-system t-keepcase text-sm text-white/70">{p.status}</span>
                  </div>
                )}

                {p && canPay && (
                  <form action={markPaid} className="flex items-end gap-2">
                    <input type="hidden" name="id" value={r.id} />
                    <label className="flex flex-col gap-1">
                      <span className="t-label text-[10px] text-white/45">
                        payment · {money(p.amount_minor, pay.currency)}
                        {p.receipt_name ? " · receipt in" : ""}
                      </span>
                      <select name="status" defaultValue={p.status} className="field t-keepcase min-w-[160px]">
                        <option value="due">not paid</option>
                        <option value="submitted">receipt sent</option>
                        <option value="paid">paid</option>
                        <option value="waived">waived</option>
                        <option value="refunded">refunded</option>
                      </select>
                    </label>
                    <button className="btn btn-ghost">save</button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
