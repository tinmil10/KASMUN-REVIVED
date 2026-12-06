import { CutHeadline } from "@/components/brand/CutHeadline";
import { StatusChip } from "@/components/brand/StatusChip";
import { Tag } from "@/components/brand/Tag";
import { getEbSession } from "@/lib/session";
import { ballotCount, voteOptions, voteResults, voteSettings, voteState } from "@/lib/vote";
import { clearBallots, promoteWinners, saveVote, saveVoteOptions } from "@/app/eb/actions";

export const instant = false;

export default async function VoteAdmin() {
  const [me, settings, options, results, cast] = await Promise.all([
    getEbSession(), voteSettings(), voteOptions(), voteResults(), ballotCount(),
  ]);
  const isSuper = me?.tier === "super";
  const state = voteState(settings);
  const text = options.map((o) => (o.name && o.name !== o.acronym ? `${o.acronym} — ${o.name}` : o.acronym)).join("\n");
  const top = Math.max(...results.map((r) => r.votes), 1);

  return (
    <>
      <CutHeadline lines={["THE VOTE"]} size="clamp(34px, 6vw, 58px)" />

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <StatusChip state={state} />
        <Tag tone="gold">{cast} {cast === 1 ? "ballot" : "ballots"}</Tag>
        {settings.promoted && <Tag tone="green">winners promoted</Tag>}
      </div>

      {/* ---------------------------------------------------- results -- */}
      <Section title="the count">
        {results.length === 0 ? (
          <p className="t-system text-sm text-white/55">nothing on the ballot yet.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {results.map((r, i) => (
              <li key={r.option_id} className="flex items-center gap-4 border-b border-lilac/10 pb-3">
                <span className="t-display w-10 shrink-0 text-white/25" style={{ fontSize: "22px" }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="t-system t-keepcase block text-sm">
                    <strong className="t-label mr-2 text-[12px] text-gold">{r.acronym}</strong>
                    {r.name !== r.acronym && <span className="text-white/60">{r.name}</span>}
                  </span>
                  <span className="meter mt-2 block" aria-hidden="true">
                    <i style={{ "--w": `${Math.round((r.votes / top) * 100)}%` } as React.CSSProperties} />
                  </span>
                </span>
                <span className="t-display shrink-0" style={{ fontSize: "22px" }}>{r.votes}</span>
              </li>
            ))}
          </ol>
        )}
      </Section>

      {/* ---------------------------------------------------- ballot --- */}
      <Section title="what is on the ballot">
        <form action={saveVoteOptions} className="flex flex-col gap-4">
          <p className="t-system text-sm text-white/65">
            one committee per line. a dash adds the full name:
            <br />
            <span className="t-keepcase text-white/45">UNSC — the security council</span>
          </p>
          <textarea
            name="options"
            rows={12}
            defaultValue={text}
            placeholder={"UNSC — the security council\nWHO — world health organization\nDISEC — disarmament and international security"}
            className="field t-keepcase font-mono"
          />
          <p className="t-system text-xs text-white/45">
            removing a line takes that committee off the ballot. votes already cast for it are kept, so
            putting it back restores its count.
          </p>
          <button className="btn btn-gold self-start">save the ballot</button>
        </form>
      </Section>

      {/* ---------------------------------------------------- settings - */}
      <Section title="how the vote runs">
        <form action={saveVote} className="flex flex-col gap-5">
          <label className="flex items-center gap-3">
            <input type="checkbox" name="enabled" defaultChecked={settings.enabled} className="size-5 accent-[#ffc646]" />
            <span className="t-system text-sm">voting is open</span>
          </label>

          <label className="flex flex-col gap-1">
            <span className="t-label text-[10px] text-white/45">the question</span>
            <input name="question" defaultValue={settings.question} className="field t-keepcase" />
          </label>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field name="opensAt" label="opens" type="datetime-local" defaultValue={toLocal(settings.opensAt)} />
            <Field name="closesAt" label="closes" type="datetime-local" defaultValue={toLocal(settings.closesAt)} />
            <Field name="maxPicks" label="picks per person" type="number" defaultValue={String(settings.maxPicks)} />
            <label className="flex flex-col gap-1">
              <span className="t-label text-[10px] text-white/45">who sees the count</span>
              <select name="results" defaultValue={settings.results} className="field t-keepcase">
                <option value="live">everyone, live</option>
                <option value="after">everyone, once it closes</option>
                <option value="never">the board only</option>
              </select>
            </label>
          </div>

          <p className="t-system text-xs text-white/45">
            one ballot per browser, and a voter may change their picks while the vote is open. this is a
            device check, not an identity check — someone determined can clear a cookie and vote again.
          </p>
          <button className="btn btn-gold self-start">save</button>
        </form>
      </Section>

      {/* ---------------------------------------------------- winners -- */}
      <Section title="promote the winners">
        {!isSuper ? (
          <p className="t-system text-sm text-white/55">super-admins only.</p>
        ) : (
          <>
            <p className="t-system text-sm text-white/65">
              copies the top of the ballot into the committee list, in order. it adds; it never removes a
              committee the board added by hand. safe to run twice.
            </p>
            <form action={promoteWinners} className="mt-4 flex flex-wrap items-end gap-4">
              <Field name="take" label="how many" type="number" defaultValue="6" />
              <button className="btn btn-gold">promote</button>
            </form>

            <div className="mt-8 border-t border-lilac/15 pt-6">
              <h3 className="t-label text-[11px] text-pink">start the count again</h3>
              <p className="t-system mt-1 text-xs text-white/45">
                deletes every ballot. the committees on the ballot stay. there is no undo.
              </p>
              <form action={clearBallots} className="mt-3">
                <button className="btn btn-ghost">clear all {cast} ballots</button>
              </form>
            </div>
          </>
        )}
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel mt-8 p-6">
      <h2 className="t-label mb-5 text-[12px] text-gold">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  name, label, defaultValue, type = "text",
}: { name: string; label: string; defaultValue?: string; type?: string }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="t-label text-[10px] text-white/45">{label}</span>
      <input name={name} type={type} defaultValue={defaultValue} className="field t-keepcase" />
    </label>
  );
}

function toLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
