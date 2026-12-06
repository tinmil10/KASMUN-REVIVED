import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { Logo } from "@/components/brand/Logo";
import { StatusChip } from "@/components/brand/StatusChip";
import { SystemLine } from "@/components/brand/Tag";
import { SignalRings } from "@/components/brand/Decor";
import { ROLES, ROLE_INFO } from "@/lib/forms";
import { conference, money, payment, windowState, windows } from "@/lib/settings";

export const metadata = { title: "Apply — KASMUN REVIVED" };

async function Choices() {
  await connection();
  const [win, pay] = await Promise.all([windows(), payment()]);

  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {ROLES.map((role) => {
        const state = windowState(win[role]);
        const live = state === "open" || state === "closing";
        const info = ROLE_INFO[role];
        const fee = pay.fees?.[role] ?? 0;

        const card = (
          <div className="panel flex h-full flex-col gap-3 p-6 transition-colors group-hover:border-gold/60">
            <div className="flex items-start justify-between gap-3">
              <h2 className="t-label text-[13px]">{info.label}</h2>
              <StatusChip state={state} />
            </div>
            <p className="t-system text-sm text-white/70">{info.blurb}</p>
            {info.bilingual && (
              <p className="t-system text-xs text-lilac" dir="auto">
                english / عربي
              </p>
            )}
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-lilac/15 pt-3">
              <span className="t-label text-[11px] text-white/55">{money(fee, pay.currency)}</span>
              <span className={`t-label text-[11px] ${live ? "text-gold" : "text-white/35"}`}>
                {live ? "start →" : state === "soon" ? "not open yet" : "closed"}
              </span>
            </div>
          </div>
        );

        return (
          <li key={role}>
            {live ? (
              <Link href={`/apply/${role}`} className="group block h-full">
                {card}
              </Link>
            ) : (
              <div className="h-full opacity-60">{card}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default async function ApplyIndex() {
  const conf = await conference();
  return (
    <main id="main" className="relative min-h-dvh overflow-hidden px-6 py-10 sm:px-10">
      <SignalRings className="-left-[22%] top-[40%] w-[60vw] max-w-[620px]" />

      <header className="relative z-10 flex items-center justify-between gap-6">
        <Link href="/" aria-label={`${conf.name} home`}>
          <Logo width={240} />
        </Link>
        <Link href="/portal" className="btn btn-ghost">my code</Link>
      </header>

      <div className="relative z-10 mx-auto mt-[8vh] max-w-3xl pb-20">
        <CutHeadline lines={["APPLY"]} size="clamp(56px, 14vw, 120px)" hairlines label="step 01" bleed="12px" />
        <SystemLine className="mt-6 max-w-xl">
          pick how you want to take part. one form each, and you can only apply once per role with the same email.
        </SystemLine>

        <div className="mt-10">
          <Suspense
            fallback={
              <ul className="grid gap-4 md:grid-cols-2" aria-hidden="true">
                {ROLES.map((r) => (
                  <li key={r} className="skeleton h-[186px] rounded-[14px]" />
                ))}
              </ul>
            }
          >
            <Choices />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
