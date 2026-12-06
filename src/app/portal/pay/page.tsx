import Link from "next/link";
import { redirect } from "next/navigation";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { Logo } from "@/components/brand/Logo";
import { SystemLine, Tag } from "@/components/brand/Tag";
import { ReceiptUpload } from "@/components/portal/ReceiptUpload";
import { getPortalSession } from "@/lib/session";
import { loadPortal } from "@/lib/portal";
import { conference } from "@/lib/settings";

export const instant = false;
export const metadata = { title: "Payment — KASMUN REVIVED" };

export default async function Pay() {
  const session = await getPortalSession();
  if (!session) redirect("/portal");
  const [view, conf] = await Promise.all([loadPortal(session.applicationId), conference()]);
  if (!view || !view.payment) redirect("/portal");

  const p = view.payment;
  const lines: { label: string; value: string }[] = [
    { label: "bank", value: p.bank.bank },
    { label: "account holder", value: p.bank.holder },
    { label: "account number", value: p.bank.account },
    { label: "iban", value: p.bank.iban },
    { label: "swift / bic", value: p.bank.swift },
  ].filter((l) => l.value.trim().length > 0);

  return (
    <main id="main" className="relative min-h-dvh px-6 py-10 sm:px-10">
      <header className="flex items-center justify-between gap-6">
        <Link href="/" aria-label={`${conf.name} home`}>
          <Logo width={200} />
        </Link>
        <Link href="/portal" className="btn btn-ghost">back</Link>
      </header>

      <div className="mx-auto mt-[6vh] max-w-2xl pb-24">
        <CutHeadline lines={["PAY"]} size="clamp(48px, 12vw, 104px)" hairlines label="step 02" bleed="12px" />

        <div className="panel mt-8 flex flex-col gap-2 p-6">
          <span className="t-label text-[11px] text-lilac">amount due</span>
          <p className="t-display text-gold" style={{ fontSize: 56 }}>{p.amount}</p>
          {p.note && <p className="t-system text-sm text-white/65">{p.note}</p>}
        </div>

        <section className="panel mt-6 flex flex-col gap-4 p-6">
          <h2 className="t-label text-[12px] text-lilac">transfer to</h2>

          {p.ready ? (
            <>
              <dl className="flex flex-col gap-3">
                {lines.map((l) => (
                  <div key={l.label} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-lilac/15 pb-2 last:border-0">
                    <dt className="t-label text-[11px] text-white/50">{l.label}</dt>
                    <dd className="t-system t-keepcase select-all font-mono text-sm text-white">{l.value}</dd>
                  </div>
                ))}
              </dl>
              {p.reference && (
                <p className="t-system text-sm text-white/70">
                  put <span className="t-keepcase select-all font-mono text-gold">{p.reference}</span> in the
                  transfer reference so the board can match it to you.
                </p>
              )}
              {p.instructions && <p className="t-system text-sm text-white/65">{p.instructions}</p>}
            </>
          ) : (
            /* The account is deliberately blank until the board fills it in.
               Saying so plainly beats showing five empty rows that look broken. */
            <div className="flex flex-col gap-3">
              <Tag tone="gold">coming shortly</Tag>
              <p className="t-system text-sm text-white/70">
                the transfer details are not published yet. your place is held — come back to this page, or
                watch the inbox you applied with, and the account will be here.
              </p>
              <p className="t-system text-xs text-white/45">nothing is owed until then.</p>
            </div>
          )}
        </section>

        <section className="panel mt-6 flex flex-col gap-4 p-6">
          <h2 className="t-label text-[12px] text-lilac">your receipt</h2>
          {p.receiptName ? (
            <p className="t-system text-sm text-white/70">
              we have <span className="t-keepcase text-white">{p.receiptName}</span>. the board confirms
              transfers by hand, so this page will say paid once they have.
            </p>
          ) : (
            <p className="t-system text-sm text-white/65">
              once you have transferred, upload the receipt here — a screenshot or the bank&apos;s PDF.
            </p>
          )}
          <ReceiptUpload disabled={!p.ready} replacing={Boolean(p.receiptName)} />
        </section>

        <SystemLine className="mt-8 text-xs text-white/45">
          {conf.contactEmail ? `problems with a transfer: ${conf.contactEmail}` : "problems with a transfer: ask the board."}
        </SystemLine>
      </div>
    </main>
  );
}
