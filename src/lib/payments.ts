import "server-only";
import { db } from "@/lib/supabase/server";
import { payment } from "@/lib/settings";
import type { Role } from "@/lib/forms";

/* Opening a payment lived in two places and drifted apart, which is how the
   same mistake got made twice: a fee of 0 was read as "this role is free" and
   the row was marked waived. Every role pays, so 0 means the board has not
   priced it yet. One function now, used by both the automatic path and the
   board's own accept button. */
export async function openPayment(applicationId: string, role: Role) {
  const pay = await payment();
  const amount = pay.fees?.[role] ?? 0;

  await db().from("payments").upsert(
    {
      application_id: applicationId,
      role,
      // null, not 0: "not priced yet" rather than "nothing to pay".
      amount_minor: amount > 0 ? amount : null,
      currency: pay.currency || "SAR",
      // Always due. Waiving is a decision a person makes, in the panel.
      status: "due",
    },
    { onConflict: "application_id" },
  );
}
