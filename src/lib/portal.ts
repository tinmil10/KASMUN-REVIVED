import "server-only";
import { db } from "@/lib/supabase/server";
import { accountFor, feeNote, hasBankDetails, money, payment } from "@/lib/settings";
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

  const [{ data: com }, { data: pay }, settings, { data: allComs }] = await Promise.all([
    app.committee_id
      ? db().from("committees").select("name, blurb").eq("id", app.committee_id).maybeSingle()
      : Promise.resolve({ data: null }),
    db().from("payments").select("*").eq("application_id", applicationId).maybeSingle(),
    payment(),
    // Every committee, active or not: a preference for one the board has since
    // switched off should still read back as its name, not as a slug.
    db().from("committees").select("slug, name"),
  ]);

  /* Their own answers, read back in the form's order and without the files.
     The agreement tick is left out: "I agree to all the {link}… — yes" is not
     something a person wants read back to them, and the committees they picked
     are shown by name rather than by the slug that was stored. */
  const stored = (app.answers ?? {}) as Record<string, string | string[]>;
  const bySlug = new Map((allComs ?? []).map((c) => [c.slug as string, c.name as string]));
  const answers = questionsOf(role)
    .filter((q) => q.type !== "file" && q.type !== "checkbox")
    .map((q) => {
      const v = stored[q.id];
      if (q.type === "committees") {
        const picked = (Array.isArray(v) ? v : []).map((s) => bySlug.get(s) ?? s);
        return { q: q.q, a: picked.join(", ") };
      }
      return { q: q.q, a: Array.isArray(v) ? v.join(", ") : String(v ?? "") };
    })
    .filter((x) => x.a.trim().length > 0);

  let paymentView: PortalView["payment"] = null;
  /* A row from before payments were switched off is not shown either: the
     board turned charging off, so the portal stops asking. */
  if (pay && settings.enabled) {
    const account = accountFor(settings, role);
    const amountMinor = pay.amount_minor ?? 0;
    paymentView = {
      status: pay.status as PayStatus,
      amountMinor,
      amount: money(amountMinor, pay.currency || settings.currency),
      note: feeNote(settings.feeNotes?.[role], amountMinor, pay.currency || settings.currency),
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
