import Link from "next/link";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { ROLE_INFO, ROLES } from "@/lib/forms";
import { insights } from "@/lib/insights";
import { money, payment } from "@/lib/settings";
import { myRoles } from "@/lib/session";

export const instant = false;

const STATUS_TONE: Record<string, string> = {
  accepted: "text-green", waitlisted: "text-gold", rejected: "text-pink",
  submitted: "text-lilac", under_review: "text-lilac", withdrawn: "text-white/40",
};

export default async function Insights() {
  const mine = await myRoles();
  const [data, pay] = await Promise.all([insights(mine), payment()]);

  if (!data) {
    return (
      <>
        <CutHeadline lines={["INSIGHTS"]} size="clamp(34px, 6vw, 58px)" />
        <p className="panel mt-8 p-6 t-system text-sm text-white/70">
          no database key in this deployment, so there is nothing to count.{" "}
          <a href="/api/health" className="text-gold link-sweep">/api/health</a> says what is missing.
        </p>
      </>
    );
  }

  const peak = Math.max(...data.daily.map((d) => d.n), 1);
  // The tallest bar is the tallest of the bars actually drawn, so a
  // department's own chart is scaled to itself and not to a role it cannot see.
  const topRole = Math.max(...ROLES.filter((r) => mine.includes(r)).map((r) => data.byRole[r]), 1);

  return (
    <>
      <CutHeadline lines={["INSIGHTS"]} size="clamp(34px, 6vw, 58px)" />
      <p className="t-system mt-5 text-sm text-white/55">
        everything below is counted from one read, so the totals and the breakdowns always agree.
      </p>

      {/* ------------------------------------------------ the headline -- */}
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="applications" value={data.total} />
        <Stat
          label="waiting on the board"
          value={data.awaitingReview}
          tone={data.awaitingReview > 0 ? "gold" : undefined}
          href={data.awaitingReview > 0 ? "/eb/queue" : undefined}
        />
        <Stat label="accepted" value={data.accepted} />
        <Stat
          label="accept rate"
          value={data.acceptRate === null ? "—" : `${data.acceptRate}%`}
          note={data.decided ? `of ${data.decided} decided` : "nothing decided yet"}
        />
      </ul>

      {/* ------------------------------------------------ applications -- */}
      <Panel title="the last thirty days">
        {data.total === 0 ? (
          <Quiet>no applications yet.</Quiet>
        ) : (
          <>
            <div className="flex h-32 items-end gap-[3px]" role="img"
                 aria-label={`applications per day over thirty days, ${data.total} in total`}>
              {data.daily.map((d) => (
                <span
                  key={d.day}
                  title={`${d.day}: ${d.n}`}
                  className="flex-1 rounded-t-[2px] bg-lilac/35 transition-colors hover:bg-gold"
                  style={{ height: `${Math.max((d.n / peak) * 100, d.n ? 6 : 1.5)}%` }}
                />
              ))}
            </div>
            <div className="mt-2 flex justify-between">
              <span className="t-system text-[10px] text-white/35">{data.daily[0]!.day}</span>
              <span className="t-system text-[10px] text-white/35">today</span>
            </div>
          </>
        )}
      </Panel>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* ------------------------------------------------- by role -- */}
        <Panel title="by role">
          <ul className="flex flex-col gap-3">
            {ROLES.filter((r) => mine.includes(r)).map((r) => (
              <li key={r} className="grid items-center gap-3 sm:grid-cols-[130px_1fr_40px]">
                <span className="t-system text-sm">{ROLE_INFO[r].label}</span>
                <span className="meter" aria-hidden="true">
                  <i style={{ "--w": `${(data.byRole[r] / topRole) * 100}%` } as React.CSSProperties} />
                </span>
                <span className="t-display text-right" style={{ fontSize: "18px" }}>{data.byRole[r]}</span>
              </li>
            ))}
          </ul>
        </Panel>

        {/* ----------------------------------------------- by status -- */}
        <Panel title="by status">
          <ul className="flex flex-col gap-2">
            {Object.entries(data.byStatus).map(([s, n]) => (
              <li key={s} className="flex items-center justify-between border-b border-lilac/10 py-2">
                <span className={`t-label text-[11px] ${STATUS_TONE[s] ?? "text-white/60"}`}>
                  {s.replace("_", " ")}
                </span>
                <span className="t-display" style={{ fontSize: "18px" }}>{n}</span>
              </li>
            ))}
          </ul>
        </Panel>

        {/* -------------------------------------------- the checker -- */}
        <Panel title="automatic checking">
          <dl className="flex flex-col gap-3">
            <Row term="checked by the model" value={String(data.checked)} />
            <Row term="accepted by the model" value={String(data.byAi)} />
            <Row term="sent to you by the model" value={String(data.sentToBoardByChecker)} />
            <Row term="decided by a person" value={String(data.byBoard)} />
          </dl>
          <p className="t-system mt-4 text-xs text-white/45">
            there is no score. the checker either accepts a delegate outright or sends the application to
            you — every rejection on this site was made by a person.
          </p>
        </Panel>

        {/* ----------------------------------------------- the money -- */}
        <Panel title="money">
          {data.money.unpriced > 0 && (
            <p className="t-system mb-4 text-xs text-gold">
              {data.money.unpriced} {data.money.unpriced === 1 ? "person has" : "people have"} no amount set —
              their fee shows as “to be confirmed” until you set one in{" "}
              <Link href="/eb/settings" className="link-sweep">settings</Link>.
            </p>
          )}
          <dl className="flex flex-col gap-3">
            <Row term="collected" value={money(data.money.collectedMinor, pay.currency || data.money.currency)} />
            <Row term="expected in total" value={money(data.money.expectedMinor, pay.currency || data.money.currency)} />
            <Row term="receipts to check" value={String(data.money.submitted)} />
            <Row term="not yet paid" value={String(data.money.due)} />
            <Row term="waived or refunded" value={String(data.money.waived)} />
          </dl>
        </Panel>

        {/* ----------------------------------------------- schools ---- */}
        <Panel title="where they come from">
          {data.topSchools.length === 0 ? (
            <Quiet>no schools recorded yet.</Quiet>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.topSchools.map((s) => (
                <li key={s.school} className="flex items-center justify-between gap-4 border-b border-lilac/10 py-2">
                  <span className="t-system t-keepcase truncate text-sm text-white/75">{s.school}</span>
                  <span className="t-display shrink-0" style={{ fontSize: "16px" }}>{s.n}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* ------------------------------------------------- codes ---- */}
        <Panel title="reference codes">
          <dl className="flex flex-col gap-3">
            <Row term="issued" value={String(data.codes.issued)} />
            <Row term="used at least once" value={String(data.codes.used)} />
            <Row term="never signed in" value={String(data.codes.issued - data.codes.used)} />
          </dl>
          {data.committeeDemand.length > 0 && (
            <>
              <h3 className="t-label mt-6 text-[11px] text-lilac">committees asked for</h3>
              <dl className="mt-3 flex flex-col gap-3">
                {data.committeeDemand.slice(0, 20).map((c) => (
                  <Row key={c.name} term={c.name} value={String(c.n)} />
                ))}
              </dl>
            </>
          )}
        </Panel>
      </div>
    </>
  );
}

/* ------------------------------------------------------------- pieces -- */

function Stat({
  label, value, note, tone, href,
}: { label: string; value: string | number; note?: string; tone?: "gold"; href?: string }) {
  const inner = (
    <>
      <span className="t-label block text-[10px] text-white/45">{label}</span>
      <span className={`t-display mt-3 block ${tone === "gold" ? "text-gold" : ""}`} style={{ fontSize: "clamp(30px,5vw,44px)" }}>
        {value}
      </span>
      {note && <span className="t-system mt-1 block text-xs text-white/40">{note}</span>}
    </>
  );
  const className = `panel panel-lift block p-5 ${tone === "gold" ? "border-gold/50" : ""}`;
  return <li>{href ? <Link href={href} className={className}>{inner}</Link> : <div className={className}>{inner}</div>}</li>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel mt-8 p-6 lg:mt-0">
      <h2 className="t-label mb-5 text-[12px] text-gold">{title}</h2>
      {children}
    </section>
  );
}

function Row({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-lilac/10 pb-2">
      <dt className="t-system text-sm text-white/60">{term}</dt>
      <dd className="t-system t-keepcase text-sm">{value}</dd>
    </div>
  );
}

function Quiet({ children }: { children: React.ReactNode }) {
  return <p className="t-system text-sm text-white/50">{children}</p>;
}
