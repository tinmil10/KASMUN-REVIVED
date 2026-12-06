import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { ResponsiveLogo } from "@/components/brand/Logo";
import { SystemLine, Tag } from "@/components/brand/Tag";
import { StatusChip } from "@/components/brand/StatusChip";
import { DataRain, SignalRings } from "@/components/brand/Decor";
import { Ballot } from "@/components/vote/Ballot";
import { conference } from "@/lib/settings";
import { hasDb } from "@/lib/env.server";
import { ballotCount, myPicks, voteOptions, voteResults, voteSettings, voteState } from "@/lib/vote";

/* The ballot has to know whether voting is open and what this browser already
   picked before it can render anything useful, so the page is dynamic rather
   than a shell with a hole in it. */
export const instant = false;

export default async function VotePage() {
  // Whether the vote is open is a question about the clock, so this page is
  // rendered per request rather than prerendered with a stale answer.
  await connection();

  // The comeback vote runs on its own site. While that address is set, this
  // route is just a doorway to it, so old links and shared /vote URLs land in
  // the right place instead of on a second, emptier ballot.
  const { voteUrl } = await conference();
  if (voteUrl) redirect(voteUrl);

  const [conf, settings, options] = await Promise.all([conference(), voteSettings(), voteOptions()]);
  const state = voteState(settings);
  const open = state === "open" || state === "closing";

  const [already, cast] = await Promise.all([myPicks(), ballotCount()]);
  const showResults =
    settings.results === "live" ||
    (settings.results === "after" && state === "closed");
  const results = showResults ? await voteResults() : null;

  return (
    <main id="main" className="relative min-h-dvh overflow-hidden px-6 py-10 sm:px-10">
      <SignalRings className="-left-[16%] -top-[14%] w-[66vw] max-w-[700px]" />
      <DataRain className="right-6 top-[52vh] hidden lg:flex" seed={7} />

      <header className="relative z-10 flex flex-wrap items-center justify-between gap-6">
        <Link href="/" aria-label="home"><ResponsiveLogo priority /></Link>
        <nav className="flex flex-wrap items-center gap-3">
          <Link href="/apply" className="btn btn-ghost">apply</Link>
          <Link href="/portal" className="btn btn-ghost">my code</Link>
        </nav>
      </header>

      <section className="relative z-10 mx-auto mt-[9vh] max-w-5xl">
        <div className="viewfinder px-2 py-6 sm:px-6">
          <span className="vf-b" aria-hidden="true" />
          <CutHeadline
            lines={["THE", "VOTE"]}
            size="clamp(56px, 12vw, 136px)"
            hairlines
            label={conf.short || "KASMUN"}
            scan
            bleed="24px"
          />
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <StatusChip state={state} />
            {cast > 0 && <Tag tone="gold">{cast} {cast === 1 ? "ballot" : "ballots"} in</Tag>}
          </div>
          <SystemLine className="mt-6 max-w-2xl text-balance" cursor>
            {settings.question}
          </SystemLine>
        </div>
      </section>

      <section className="relative z-10 mx-auto mt-14 max-w-5xl pb-20">
        {!hasDb() ? (
          /* Without a database key every read falls back to its default, so an
             unconfigured deployment would otherwise claim the ballot is empty
             when it is merely unreachable. Those are different problems. */
          <Empty>
            this deployment is not finished — it has no database key, so nothing on this page is real yet.{" "}
            <a href="/api/health" className="text-gold link-sweep">/api/health</a> names what is missing.
          </Empty>
        ) : options.length === 0 ? (
          <Empty>
            the ballot is empty. the board adds the candidate committees before voting opens.
          </Empty>
        ) : !open && state === "soon" ? (
          <Empty>
            voting has not opened yet{settings.opensAt ? ` — it opens ${new Date(settings.opensAt).toLocaleString()}` : ""}.
            the committees below are the ones standing.
            <Preview options={options} />
          </Empty>
        ) : !open ? (
          <>
            <Empty>
              voting is closed{results ? " — here is how it finished" : ""}.
            </Empty>
            {results && <Final results={results} />}
          </>
        ) : (
          <Ballot
            options={options}
            maxPicks={settings.maxPicks}
            already={already}
            results={settings.results === "live" ? results : null}
            closing={state === "closing"}
          />
        )}
      </section>

      <footer className="relative z-10 mx-auto max-w-5xl border-t border-lilac/20 pt-6">
        <SystemLine className="text-xs text-white/45">
          one vote per device. you can change yours while voting is open.
        </SystemLine>
      </footer>
    </main>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="panel p-7 t-system text-sm text-white/70">{children}</div>;
}

function Preview({ options }: { options: { id: string; acronym: string; name: string }[] }) {
  return (
    <ul className="mt-6 flex flex-wrap gap-2">
      {options.map((o) => (
        <li key={o.id} className="chip t-label">
          <span className="t-keepcase">{o.acronym}</span>
          <span className="sr-only">{o.name}</span>
        </li>
      ))}
    </ul>
  );
}

function Final({ results }: { results: { option_id: string; acronym: string; name: string; votes: number }[] }) {
  const top = Math.max(...results.map((r) => r.votes), 1);
  return (
    <ol className="mt-8 flex flex-col gap-3">
      {results.map((r, i) => (
        <li
          key={r.option_id}
          className="panel reveal flex items-center gap-5 p-5"
          style={{ "--d": `${Math.min(i, 11) * 55}ms` } as React.CSSProperties}
        >
          <span className="t-display w-14 shrink-0 text-white/30" style={{ fontSize: "28px" }}>
            {String(i + 1).padStart(2, "0")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline gap-3">
              <span className="t-display" style={{ fontSize: "clamp(22px,3vw,30px)" }}>{r.acronym}</span>
              {r.name !== r.acronym && (
                <span className="t-system t-keepcase truncate text-sm text-white/60">{r.name}</span>
              )}
            </span>
            <span className="meter mt-3 block" aria-hidden="true">
              <i style={{ "--w": `${Math.round((r.votes / top) * 100)}%` } as React.CSSProperties} />
            </span>
          </span>
          <span className="t-display shrink-0" style={{ fontSize: "26px" }}>{r.votes}</span>
        </li>
      ))}
    </ol>
  );
}
