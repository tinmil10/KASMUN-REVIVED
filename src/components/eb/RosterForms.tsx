"use client";

import { useActionState } from "react";
import { addMember, resetMemberPassword } from "@/app/eb/actions";
import { EB_TIERS, TIER_INFO } from "@/lib/access";

type Result = { error?: string; ok?: boolean; note?: string };

/* Both of these write to the database, and both used to say nothing at all
   when the write was refused. They report now. */

function Note({ state }: { state: Result }) {
  if (state.error) return <p className="t-system text-sm text-pink" role="alert">{state.error}</p>;
  if (state.note) return <p className="t-system text-sm text-green" role="status">{state.note}</p>;
  return null;
}

export function AddMember() {
  const [state, action, pending] = useActionState<Result, FormData>(addMember, {});

  return (
    <>
      <form action={action} className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <label className="flex flex-col gap-1">
          <span className="t-label text-[10px] text-white/45">name</span>
          <input name="name" required className="field t-keepcase" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="t-label text-[10px] text-white/45">email</span>
          <input name="email" type="email" required className="field t-keepcase" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="t-label text-[10px] text-white/45">department</span>
          <input name="department" className="field t-keepcase" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="t-label text-[10px] text-white/45">access</span>
          <select name="tier" defaultValue="administration" className="field t-keepcase">
            {EB_TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {TIER_INFO[tier].label} — {TIER_INFO[tier].blurb}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="t-label text-[10px] text-white/45">password</span>
          <input name="password" type="password" autoComplete="new-password" minLength={10} required className="field t-keepcase" />
        </label>
        <button className="btn btn-gold" disabled={pending}>{pending ? "adding…" : "add"}</button>
      </form>
      <div className="mt-3"><Note state={state} /></div>
    </>
  );
}

export function ResetPassword({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useActionState<Result, FormData>(resetMemberPassword, {});

  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <input type="hidden" name="id" value={id} />
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          placeholder="new password"
          aria-label={`new password for ${name}`}
          className="field t-keepcase !min-h-9 w-40 !py-1 text-xs"
        />
        <button className="t-label text-[10px] text-white/60 hover:text-white" disabled={pending}>
          {pending ? "…" : "set"}
        </button>
      </div>
      <Note state={state} />
    </form>
  );
}
