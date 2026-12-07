"use client";

import { useActionState, useState } from "react";
import { pushApplications } from "@/app/eb/actions";
import { ROLE_INFO, type Role } from "@/lib/forms";

type Result = { error?: string; ok?: boolean; note?: string };

/* Getting the applications out of here and into a spreadsheet.
 *
 * Three ways, because they fail in different places. The sheet button needs a
 * service account and a shared sheet; copying needs neither and works on a
 * laptop in a committee room; the download needs nothing at all and still
 * works when Google is having a day. */

export function PushToSheet({ sheetUrl }: { sheetUrl: string }) {
  const [state, action, pending] = useActionState<Result, FormData>(pushApplications, {});

  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-gold" disabled={pending}>
          {pending ? "writing…" : "send to google sheets"}
        </button>
        <a href={sheetUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
          open the sheet
        </a>
      </div>
      {state.error && <p className="t-system text-sm text-pink" role="alert">{state.error}</p>}
      {state.note && <p className="t-system text-sm text-green" role="status">{state.note}</p>}
    </form>
  );
}

export function RoleExport({ roles }: { roles: { role: Role; count: number }[] }) {
  const [copied, setCopied] = useState<Role | null>(null);
  const [failed, setFailed] = useState("");

  async function copy(role: Role) {
    setFailed("");
    try {
      const res = await fetch(`/api/eb/export?role=${role}&format=tsv`);
      if (!res.ok) throw new Error("the export was refused — sign in again");
      const text = await res.text();
      await navigator.clipboard.writeText(text);
      setCopied(role);
      window.setTimeout(() => setCopied((c) => (c === role ? null : c)), 4000);
    } catch (e) {
      // Clipboard access is refused outright on an insecure origin and in some
      // locked-down browsers, and a button that silently does nothing is worse
      // than one that says to use the download instead.
      setFailed(e instanceof Error ? e.message : "could not copy — use the download instead");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {roles.map(({ role, count }) => (
          <li
            key={role}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-lilac/15 pb-2 last:border-0"
          >
            <span className="t-system text-sm text-white/80">
              {ROLE_INFO[role].label}
              <span className="ml-2 text-white/40">{count}</span>
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copy(role)}
                disabled={count === 0}
                className="t-label rounded-full border border-lilac/45 px-4 py-2 text-[10px] text-white disabled:opacity-40"
              >
                {copied === role ? "copied ✓" : "copy for sheets"}
              </button>
              <a
                href={`/api/eb/export?role=${role}`}
                className={`t-label rounded-full border border-lilac/45 px-4 py-2 text-[10px] text-white ${
                  count === 0 ? "pointer-events-none opacity-40" : ""
                }`}
              >
                csv
              </a>
            </span>
          </li>
        ))}
      </ul>
      {failed && <p className="t-system text-sm text-pink" role="alert">{failed}</p>}
      {copied && (
        <p className="t-system text-xs text-white/50">
          open a sheet and press ctrl+v (⌘v on a mac) in the top-left cell.
        </p>
      )}
    </div>
  );
}
