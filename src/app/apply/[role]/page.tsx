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
import { conference, isAcceptingApplications, windowState, windows } from "@/lib/settings";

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
  const [conf, win, coms] = await Promise.all([conference(), windows(), committees()]);

  if (!isAcceptingApplications(win[role])) redirect("/apply");

  /* No fee panel here. What someone owes is a question for after they are
     accepted, and it is answered on their own payment screen; printing "fee to
     be confirmed" above an empty form told an applicant nothing. */

  return (
    <main id="main" className="relative min-h-dvh px-6 py-10 sm:px-10">
      <header className="flex items-center justify-between gap-6">
        <Link href="/" aria-label={`${conf.name} home`}>
          <Logo width={200} />
        </Link>
        <Link href="/apply" className="btn btn-ghost">all roles</Link>
      </header>

      <div className="mx-auto mt-[6vh] max-w-3xl pb-24">
        <div className="flex flex-wrap items-center gap-4">
          <CutHeadline lines={[info.label.toUpperCase()]} size="clamp(48px, 10vw, 86px)" />
          <StatusChip state={windowState(win[role])} />
        </div>

        <SystemLine className="mt-5 max-w-xl">{info.blurb.toLowerCase()}</SystemLine>

        <ApplyForm role={role} items={FORMS[role]} committees={coms} bilingual={Boolean(info.bilingual)} />
      </div>
    </main>
  );
}
