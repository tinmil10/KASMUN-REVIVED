"use client";

import { useActionState } from "react";
import { signIn } from "@/app/eb/actions";

type Result = { error?: string; ok?: boolean; note?: string };

export function EbSignIn() {
  const [state, action, pending] = useActionState<Result, FormData>(signIn, {});
  const claiming = state.note === "claim";

  return (
    <form action={action} className="mt-8 flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="t-system text-sm">email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field t-keepcase" />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="t-system text-sm">
          {claiming ? "choose a password" : "password"}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={claiming ? "new-password" : "current-password"}
          required
          className="field t-keepcase"
        />
      </div>

      {claiming && (
        <div className="flex flex-col gap-2">
          <label htmlFor="confirm" className="t-system text-sm">and again</label>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" className="field t-keepcase" />
          <p className="t-system text-xs text-white/45">
            your account has no password yet. what you type now becomes it.
          </p>
        </div>
      )}

      {state.error && (
        <p className="t-system text-sm text-pink" role="alert">{state.error}</p>
      )}

      <button type="submit" className="btn btn-gold mt-2 self-start" disabled={pending}>
        {pending ? "checking…" : claiming ? "set password and sign in" : "sign in"}
      </button>

      <p className="t-system text-xs text-white/40">
        first time? sign in with your email and the password you want. the board roster has to know you already.
      </p>
    </form>
  );
}
