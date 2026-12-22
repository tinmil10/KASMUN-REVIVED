import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { Logo } from "@/components/brand/Logo";
import { StatusChip } from "@/components/brand/StatusChip";
import { SystemLine } from "@/components/brand/Tag";
import { ApplyForm } from "@/components/apply/ApplyForm";
import { FORMS, ROLES, ROLE_INFO, type Role } from "@/lib/forms";
import { committees } from "@/lib/data";
import {
  conference, feeNote, isAcceptingApplications, isFree, money, payment, windowState, windows,
} from "@/lib/settings";

export async function generateStaticParams() {
  return ROLES.map((role) => ({ role }));
}

/* This page must know whether the window is open before it renders anything:
   streaming a form in and then redirecting away from it would flash a form at
   someone who cannot use it. So it blocks on the read rather than deferring. */
export const instant = false;

export default async function ApplyRole({ params }: { params: Promise<{ role: string }> }) {
  const { role: raw } = await params;
  if (!ROLES.includes(raw as Role)) notFound();
  const role = raw as Role;
  const info = ROLE_INFO[role];

  // The window is a clock comparison, so this page is per request.
  await connection();
  const [conf, win, coms, pay] = await Promise.all([conference(), windows(), committees(), payment()]);

  if (!isAcceptingApplications(win[role])) redirect("/apply");

  /* The fee shows only once the board has set one. An unpriced role still says
     nothing here rather than "fee to be confirmed" over an empty form — that
     told an applicant nothing, and the real answer comes on their own payment
     screen after a decision either way. */
  const fee = pay.fees?.[role] ?? 0;
  const free = isFree(pay, role);
  const note = feeNote(pay.feeNotes?.[role], fee, pay.currency);

  return (
    <main id="main" className="relative min-h-dvh px-5 py-8 sm:px-10 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" aria-label={`${conf.name} home`}>
          <Logo width={200} />
        </Link>
        <Link href="/apply" className="btn btn-ghost">all roles</Link>
      </header>

      <div className="mx-auto mt-[5vh] max-w-3xl pb-24">
        <div className="flex flex-wrap items-center gap-4">
          <CutHeadline lines={[info.label.toUpperCase()]} size="clamp(48px, 10vw, 86px)" />
          <StatusChip state={windowState(win[role])} />
        </div>

        <SystemLine className="mt-5 max-w-xl">{info.blurb.toLowerCase()}</SystemLine>

        {pay.enabled && (free || fee > 0) && (
          <div className="panel mt-7 flex flex-wrap items-baseline gap-x-4 gap-y-1 p-4 sm:p-5">
            <span className="t-label text-[11px] text-lilac">
              {free ? "taking part costs" : "application fee"}
            </span>
            <span className="t-display text-gold" style={{ fontSize: "clamp(22px,5vw,28px)" }}>
              {free ? "free" : money(fee, pay.currency)}
            </span>
            <span className="t-system w-full text-xs text-white/50">
              {free
                ? note || "there is nothing to pay for this role."
                : note || "payable after you are accepted, from your own portal. nothing is due to apply."}
            </span>
          </div>
        )}

        <ApplyForm role={role} items={FORMS[role]} committees={coms} bilingual={Boolean(info.bilingual)} />
      </div>
    </main>
  );
}
