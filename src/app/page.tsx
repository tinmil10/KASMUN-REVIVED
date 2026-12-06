import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { ResponsiveLogo } from "@/components/brand/Logo";
import { StatusChip } from "@/components/brand/StatusChip";
import { SystemLine, Tag } from "@/components/brand/Tag";
import { DataRain, SignalRings } from "@/components/brand/Decor";
import { Intro } from "@/components/brand/Intro";
import { ROLES, ROLE_INFO } from "@/lib/forms";
import { conference, windowState, windows } from "@/lib/settings";

/* The shell prerenders. Only the role grid depends on the clock, so only it is
   deferred — the page paints its identity immediately and the chips land a
   moment later rather than the whole page waiting on a round trip. */
async function RoleGrid() {
  await connection();
  const win = await windows();

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {ROLES.map((role, i) => {
        const state = windowState(win[role]);
        const live = state === "open" || state === "closing";
        const info = ROLE_INFO[role];
        return (
          <li
            key={role}
            className="panel panel-lift reveal flex flex-col gap-3 p-5"
            style={{ "--d": `${Math.min(i, 5) * 60}ms` } as React.CSSProperties}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="t-label text-[13px]">{info.label}</h3>
              <StatusChip state={state} />
            </div>
            <p className="t-system text-sm text-white/70">{info.blurb}</p>
            <div className="mt-auto flex items-center justify-between gap-3 pt-2">
              <span className="t-system text-xs text-white/45">
                fee applies
                {info.bilingual ? " · عربي / english" : ""}
              </span>
              {live ? (
                <Link href={`/apply/${role}`} className="t-label link-sweep text-[11px] text-gold">
                  open form
                </Link>
              ) : (
                <span className="t-label text-[11px] text-white/35">unavailable</span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* One button, two destinations: the comeback vote's own site once the board
   has given its address, and the ballot built in here until then. An external
   one opens in a new tab and says so to a screen reader. */
function VoteLink({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  if (!href) return <Link href="/vote" className={className}>{children}</Link>;
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> (opens the vote site in a new tab)</span>
    </a>
  );
}

function RoleGridSkeleton() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {ROLES.map((r) => (
        <li key={r} className="skeleton h-[148px] rounded-[14px]" />
      ))}
    </ul>
  );
}

export default async function Home() {
  const conf = await conference();

  return (
    <>
      <Intro />
    <main id="main" className="relative min-h-dvh overflow-hidden px-6 py-10 sm:px-10">
      <SignalRings className="-right-[18%] -top-[12%] w-[70vw] max-w-[760px]" />
      <DataRain className="right-6 top-[46vh] hidden lg:flex" seed={19} />

      <header className="relative z-10 flex flex-wrap items-center justify-between gap-6">
        <ResponsiveLogo priority />
        <nav className="flex flex-wrap items-center gap-3">
          <VoteLink href={conf.voteUrl} className="btn btn-ghost">the vote</VoteLink>
          <Link href="/portal" className="btn btn-ghost">my code</Link>
          <Link href="/eb" className="btn btn-ghost">executive board</Link>
        </nav>
      </header>

      <section className="relative z-10 mx-auto mt-[12vh] max-w-5xl">
        <div className="viewfinder px-2 py-6 sm:px-6">
          <span className="vf-b" aria-hidden="true" />
          <CutHeadline
            lines={["REVIVED"]}
            mobileSize="clamp(52px, 19vw, 104px)"
            size="clamp(64px, 14vw, 168px)"
            hairlines
            label={conf.short || "KASMUN"}
            scan
            bleed="24px"
          />
          <SystemLine className="mt-8 max-w-xl text-balance" cursor>
            {conf.tagline || "the committees come back"}
            {conf.dates ? ` — ${conf.dates}` : ""}
            {conf.venue ? `, ${conf.venue}` : ""}
          </SystemLine>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/apply" className="btn btn-gold">apply now</Link>
            <VoteLink href={conf.voteUrl} className="btn btn-ghost">vote on the committees</VoteLink>
            {conf.edition && <Tag tone="pink">{conf.edition}</Tag>}
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto mt-16 max-w-5xl pb-16">
        <h2 className="t-label mb-5 text-lilac">ways to take part</h2>
        <Suspense fallback={<RoleGridSkeleton />}>
          <RoleGrid />
        </Suspense>
      </section>

      <footer className="relative z-10 mx-auto max-w-5xl border-t border-lilac/20 pt-6">
        <SystemLine className="text-xs text-white/45">
          {conf.name}
          {conf.contactEmail ? ` · ${conf.contactEmail}` : ""}
        </SystemLine>
      </footer>
    </main>
    </>
  );
}
