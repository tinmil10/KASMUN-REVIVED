import "server-only";
import { db } from "@/lib/supabase/server";
import { isFree, payment } from "@/lib/settings";
import type { Role } from "@/lib/forms";

/* Opening a payment lived in two places and drifted apart, which is how the
   same mistake got made twice: a fee of 0 was read as "this role is free" and
   the row was marked waived. Every role pays, so 0 means the board has not
   priced it yet. One function now, used by both the automatic path and the
   board's own accept button. */
export async function openPayment(applicationId: string, role: Role) {
  const pay = await payment();

  /* Payments are switched off entirely: applications are taken and places are
     given out, and nobody is asked to transfer anything. No row is opened, so
     the portal has no payment to show and the board's ledger stays empty
     rather than filling with debts nobody is being asked to settle. */
  if (!pay.enabled) return;

  const amount = pay.fees?.[role] ?? 0;
  const free = isFree(pay, role);

  await db().from("payments").upsert(
    {
      application_id: applicationId,
      role,
      // 0 for a role the board has declared free; otherwise null rather than
      // 0, which reads as "not priced yet" rather than "nothing to pay".
      amount_minor: free ? 0 : amount > 0 ? amount : null,
      currency: pay.currency || "SAR",
      /* Due unless the board has said the role is free. Waiving an individual
         is still a decision a person makes in the panel — this only follows a
         decision the board already made about the whole role. */
      status: free ? "waived" : "due",
    },
    { onConflict: "application_id" },
  );
}
