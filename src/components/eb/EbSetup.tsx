"use client";

import { useActionState } from "react";
import { setupFirstAdmin } from "@/app/eb/actions";

type Result = { error?: string; ok?: boolean };

export function EbSetup() {
  const [state, action, pending] = useActionState<Result, FormData>(setupFirstAdmin, {});

  return (
    <form action={action} className="mt-8 flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="t-system text-sm">the admin email on the roster</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field t-keepcase" />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="t-system text-sm">choose a password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required className="field t-keepcase" />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="confirm" className="t-system text-sm">and again</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="field t-keepcase" />
      </div>

      {state.error && <p className="t-system text-sm text-pink" role="alert">{state.error}</p>}

      <button type="submit" className="btn btn-gold mt-2 self-start" disabled={pending}>
        {pending ? "setting up…" : "set it and sign in"}
      </button>
    </form>
  );
}
