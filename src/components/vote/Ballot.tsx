"use client";

import { useMemo, useState, useTransition } from "react";
import { PixelIcon } from "@/components/brand/PixelIcon";
import type { VoteOption, VoteResult } from "@/lib/types";

type Props = {
  options: VoteOption[];
  maxPicks: number;
  already: string[] | null;
  results: VoteResult[] | null;
  closing: boolean;
};

export function Ballot({ options, maxPicks, already, results: initialResults, closing }: Props) {
  const [picked, setPicked] = useState<string[]>(already ?? []);
  /* What the server has, as far as this page knows. It starts as what was
     rendered and moves when a vote lands, so "change my vote" only appears
     once the selection differs from what was actually saved — not the moment
     the first vote succeeds, which read as though it had not. */
  const [saved, setSaved] = useState<string[] | null>(already);
  const [sent, setSent] = useState(Boolean(already));
  /* The counts come rendered from the server, and the vote that changes them
     is cast from here, so they are state: the API hands back the new tally and
     it replaces this. Otherwise a voter watches their own pick stay on zero. */
  const [results, setResults] = useState(initialResults);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const full = picked.length >= maxPicks;
  const dirty = useMemo(() => {
    const a = [...(saved ?? [])].sort().join(",");
    return a !== [...picked].sort().join(",");
  }, [saved, picked]);

  function toggle(id: string) {
    setError(null);
    setPicked((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      if (maxPicks === 1) return [id];          // a single choice just moves
      if (cur.length >= maxPicks) return cur;   // the counter already says why
      return [...cur, id];
    });
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch("/api/vote", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ picks: picked }),
        });
        const data = (await res.json()) as { error?: string; results?: VoteResult[] | null };
        if (!res.ok) { setError(data.error ?? "that did not save"); return; }
        setSent(true);
        setSaved(picked);
        if (data.results) setResults(data.results);
      } catch {
        setError("the network dropped. try again.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-8">
      {/* ------------------------------------------------- the counter -- */}
      <div className="sticky top-3 z-20">
        <div className="panel glass flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="t-label text-[11px] text-white/55">
              {maxPicks === 1 ? "pick one" : `pick up to ${maxPicks}`}
            </span>
            <span className="pips" aria-hidden="true">
              {Array.from({ length: maxPicks }, (_, i) => (
                <i key={i} data-on={i < picked.length} />
              ))}
            </span>
            <span className="sr-only" aria-live="polite">
              {picked.length} of {maxPicks} chosen
            </span>
          </div>

          <div className="flex items-center gap-4">
            {sent && !dirty && <span className="tag tag-green t-label">vote counted</span>}
            {closing && <span className="t-label text-[10px] text-gold">closing soon</span>}
            <button
              onClick={submit}
              disabled={pending || picked.length === 0 || (sent && !dirty)}
              className="btn btn-gold"
            >
              {pending ? "sending" : sent ? (dirty ? "change my vote" : "counted") : "cast my vote"}
            </button>
          </div>
        </div>
        {error && (
          <p className="t-system mt-2 rounded-lg bg-pink/15 px-4 py-2 text-sm text-pink" role="alert">
            {error}
          </p>
        )}
      </div>

      {/* --------------------------------------------------- the cards -- */}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {options.map((o, i) => {
          const on = picked.includes(o.id);
          const blocked = !on && full && maxPicks > 1;
          const tally = results?.find((r) => r.option_id === o.id);
          const top = results?.length ? Math.max(...results.map((r) => r.votes), 1) : 1;

          return (
            <li key={o.id} className="reveal" style={{ "--d": `${Math.min(i, 11) * 45}ms` } as React.CSSProperties}>
              <button
                type="button"
                onClick={() => toggle(o.id)}
                aria-pressed={on}
                disabled={blocked}
                className={`option ${on ? "is-on" : ""} ${blocked ? "is-blocked" : ""}`}
              >
                <span className="option-glow" aria-hidden="true" />
                <span className="flex items-start justify-between gap-3">
                  <PixelIcon name={o.icon} size={30} className="shrink-0" />
                  <span className="check" aria-hidden="true">{on ? "✓" : ""}</span>
                </span>

                <span className="t-display mt-4 block text-left" style={{ fontSize: "clamp(26px,4vw,34px)" }}>
                  {o.acronym}
                </span>
                {o.name !== o.acronym && (
                  <span className="t-system t-keepcase mt-1 block text-left text-sm text-white/75">{o.name}</span>
                )}
                {o.blurb && (
                  <span className="t-system t-keepcase mt-2 block text-left text-xs text-white/50">{o.blurb}</span>
                )}

                {tally && (
                  <span className="mt-4 block">
                    <span className="meter" aria-hidden="true">
                      <i style={{ "--w": `${Math.round((tally.votes / top) * 100)}%` } as React.CSSProperties} />
                    </span>
                    <span className="t-label mt-2 block text-left text-[10px] text-white/50">
                      {tally.votes} {tally.votes === 1 ? "vote" : "votes"}
                    </span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
