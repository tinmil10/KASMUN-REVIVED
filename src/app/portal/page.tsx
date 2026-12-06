import Link from "next/link";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { Logo } from "@/components/brand/Logo";
import { SystemLine, Tag } from "@/components/brand/Tag";
import { SignalRings } from "@/components/brand/Decor";
import { CodeSignIn } from "@/components/portal/CodeSignIn";
import { ROLE_INFO } from "@/lib/forms";
import { getPortalSession } from "@/lib/session";
import { loadPortal } from "@/lib/portal";
import { conference } from "@/lib/settings";

export const instant = false;
export const metadata = { title: "Your code — KASMUN REVIVED" };

export default async function Portal({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const [{ welcome }, conf, session] = await Promise.all([searchParams, conference(), getPortalSession()]);
  const view = session ? await loadPortal(session.applicationId) : null;

  return (
    <main id="main" className="relative min-h-dvh overflow-hidden px-6 py-10 sm:px-10">
      <SignalRings className="-right-[20%] top-[8%] w-[62vw] max-w-[700px]" />

      <header className="relative z-10 flex items-center justify-between gap-6">
        <Link href="/" aria-label={`${conf.name} home`}>
          <Logo width={200} />
        </Link>
        {view && (
          <form action="/api/portal/logout" method="post">
            <button className="btn btn-ghost" type="submit">sign out</button>
          </form>
        )}
      </header>

      <div className="relative z-10 mx-auto mt-[8vh] max-w-3xl pb-24">
        {!view ? (
          <>
            <CutHeadline lines={["YOUR", "CODE"]} size="clamp(48px, 12vw, 104px)" hairlines label="sign in" bleed="12px" />
            <SystemLine className="mt-6 max-w-lg">
              accepted? the board sent you a reference code. it gets you to your allocation, what you owe, and
              the answers you gave us.
            </SystemLine>
            <div className="panel mt-8 p-6">
              <CodeSignIn />
            </div>
            <SystemLine className="mt-6 text-xs text-white/45">
              no code yet? applications are reviewed in order — you will hear from the board by email.
            </SystemLine>
          </>
        ) : (
          <>
            {welcome && <Tag tone="green">accepted</Tag>}
            <CutHeadline
              lines={[ROLE_INFO[view.role].label.toUpperCase()]}
              size="clamp(44px, 10vw, 88px)"
              className={welcome ? "mt-6" : ""}
            />
            <SystemLine className="mt-5 t-keepcase text-white/80">{view.fullName}</SystemLine>

            <section className="panel mt-8 flex flex-col gap-4 p-6">
              <h2 className="t-label text-[12px] text-lilac">allocation</h2>
              {view.committee ? (
                <>
                  <p className="t-system text-lg">{view.committee.name}</p>
                  {view.committee.blurb && <p className="t-system text-sm text-white/65">{view.committee.blurb}</p>}
                </>
              ) : (
                <p className="t-system text-sm text-white/60">
                  not allocated yet. the board assigns committees once the cohort is settled — this page will
                  show yours when it does.
                </p>
              )}
            </section>

            {view.payment && (
              <section className="panel mt-6 flex flex-col gap-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="t-label text-[12px] text-lilac">payment</h2>
                  <PayBadge status={view.payment.status} />
                </div>

                {view.payment.status === "waived" || view.payment.amountMinor === 0 ? (
                  <p className="t-system text-sm text-white/70">nothing to pay for this role.</p>
                ) : view.payment.status === "paid" ? (
                  <p className="t-system text-sm text-white/70">
                    confirmed by the board. nothing more to do.
                  </p>
                ) : (
                  <>
                    <p className="t-display text-gold" style={{ fontSize: 48 }}>{view.payment.amount}</p>
                    {view.payment.note && <p className="t-system text-sm text-white/65">{view.payment.note}</p>}
                    <Link href="/portal/pay" className="btn btn-gold mt-2 self-start">
                      {view.payment.status === "submitted" ? "view transfer details" : "pay now"}
                    </Link>
                  </>
                )}
              </section>
            )}

            <section className="panel mt-6 p-6">
              <h2 className="t-label text-[12px] text-lilac">what you told us</h2>
              <dl className="mt-4 flex flex-col gap-4">
                {view.answers.map((a, i) => (
                  <div key={i}>
                    <dt className="t-system text-xs text-white/45">{a.q}</dt>
                    <dd className="t-system t-keepcase mt-1 whitespace-pre-wrap text-sm text-white/85">{a.a}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function PayBadge({ status }: { status: string }) {
  const tone = status === "paid" ? "green" : status === "submitted" ? "gold" : "pink";
  const label = status === "due" ? "not paid" : status === "submitted" ? "checking" : status;
  return <Tag tone={tone as "gold" | "pink" | "green"}>{label}</Tag>;
}
