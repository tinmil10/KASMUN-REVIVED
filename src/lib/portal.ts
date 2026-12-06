import "server-only";
import { db } from "@/lib/supabase/server";
import { accountFor, hasBankDetails, money, payment } from "@/lib/settings";
import { questionsOf, type Role } from "@/lib/forms";
import type { AppStatus, PayStatus } from "@/lib/types";

/* What an accepted person is allowed to see about themselves.

   Deliberately not a `select *`: ai_verdict, ai_rationale and decision_note are
   the board's working notes. They are never projected here, so there is no
   route by which an applicant's own portal can leak the model's opinion of
   them, whatever the board later turns on in settings. */

export type PortalView = {
  id: string;
  role: Role;
  status: AppStatus;
  fullName: string;
  email: string;
  committee: { name: string; blurb: string } | null;
  submittedAt: string;
  decidedAt: string | null;
  answers: { q: string; a: string }[];
  payment: {
    status: PayStatus;
    amount: string;
    amountMinor: number;
    note: string;
    instructions: string;
    reference: string;
    bank: { bank: string; holder: string; account: string; iban: string; swift: string };
    ready: boolean;          // the board has filled the account in
    receiptName: string | null;
    receiptAt: string | null;
  } | null;
};

export async function loadPortal(applicationId: string): Promise<PortalView | null> {
  const { data: app } = await db()
    .from("applications")
    .select("id, role, status, full_name, email, answers, created_at, decided_at, committee_id")
    .eq("id", applicationId)
    .maybeSingle();
  if (!app) return null;

  const role = app.role as Role;

  const [{ data: com }, { data: pay }, settings] = await Promise.all([
    app.committee_id
      ? db().from("committees").select("name, blurb").eq("id", app.committee_id).maybeSingle()
      : Promise.resolve({ data: null }),
    db().from("payments").select("*").eq("application_id", applicationId).maybeSingle(),
    payment(),
  ]);

  // Their own answers, read back in the form's order and without the files.
  const stored = (app.answers ?? {}) as Record<string, string | string[]>;
  const answers = questionsOf(role)
    .filter((q) => q.type !== "file")
    .map((q) => {
      const v = stored[q.id];
      return { q: q.q, a: Array.isArray(v) ? v.join(", ") : String(v ?? "") };
    })
    .filter((x) => x.a.trim().length > 0);

  let paymentView: PortalView["payment"] = null;
  if (pay) {
    const account = accountFor(settings, role);
    const amountMinor = pay.amount_minor ?? 0;
    paymentView = {
      status: pay.status as PayStatus,
      amountMinor,
      amount: money(amountMinor, pay.currency || settings.currency),
      note: (settings.feeNotes?.[role] ?? "").replace("{fee}", money(amountMinor, pay.currency || settings.currency)),
      instructions: settings.instructions ?? "",
      reference: settings.reference ?? "",
      bank: account,
      ready: hasBankDetails(account),
      receiptName: pay.receipt_name ?? null,
      receiptAt: pay.receipt_at ?? null,
    };
  }

  return {
    id: app.id,
    role,
    status: app.status as AppStatus,
    fullName: app.full_name,
    email: app.email,
    committee: com ? { name: com.name, blurb: com.blurb } : null,
    submittedAt: app.created_at,
    decidedAt: app.decided_at,
    answers,
    payment: paymentView,
  };
}
